// QCN SCRIPT server — no dependencies. Run: node server.js
// Optional env vars: PORT, ADMIN_USER, ADMIN_PASS
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'QCNOWNERONLY';
const ADMIN_PASS = process.env.ADMIN_PASS || 'QCNOWNER';
const DATA_FILE = path.join(process.env.DATA_DIR || __dirname, 'data.json');
const DEFAULTS = {
  sections: [
    { id: 'blox-fruits', name: 'Blox Fruits', description: 'Scripts for Blox Fruits.' },
    { id: 'fisch', name: 'Fisch', description: 'Scripts for Fisch.' }
  ],
  scripts: []
};
const PAGES = { '/': 'index.html', '/index.html': 'index.html', '/admin': 'admin.html', '/admin.html': 'admin.html' };
const tokens = new Map(); // token -> expiry
const TOKEN_TTL = 12 * 60 * 60 * 1000;

function readData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return structuredClone(DEFAULTS); }
}
function writeData(d) {
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
function safeEq(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', c => { s += c; if (s.length > 5e6) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}
function authed(req) {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  const exp = tokens.get(t);
  if (!exp || exp < Date.now()) { tokens.delete(t); return false; }
  return true;
}
function clean(d) {
  const str = v => String(v ?? '');
  if (!d || !Array.isArray(d.sections) || !Array.isArray(d.scripts)) return null;
  return {
    sections: d.sections.map(s => ({ id: str(s.id), name: str(s.name), description: str(s.description) })),
    scripts: d.scripts.map(s => ({ id: str(s.id), name: str(s.name), sectionId: str(s.sectionId), description: str(s.description), code: str(s.code) }))
  };
}

let failed = 0, lockUntil = 0;

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    if (req.method === 'GET' && url === '/api/data') return send(res, 200, readData());

    if (req.method === 'POST' && url === '/api/login') {
      if (Date.now() < lockUntil) return send(res, 429, { error: 'Too many attempts. Try again shortly.' });
      const b = await body(req);
      if (safeEq(b.username, ADMIN_USER) && safeEq(b.password, ADMIN_PASS)) {
        failed = 0;
        const t = crypto.randomBytes(24).toString('hex');
        tokens.set(t, Date.now() + TOKEN_TTL);
        return send(res, 200, { token: t });
      }
      if (++failed >= 5) { lockUntil = Date.now() + 30000; failed = 0; }
      return send(res, 401, { error: 'Incorrect username or password.' });
    }

    if (req.method === 'PUT' && url === '/api/data') {
      if (!authed(req)) return send(res, 401, { error: 'Not signed in.' });
      const d = clean(await body(req));
      if (!d) return send(res, 400, { error: 'Bad data.' });
      writeData(d);
      return send(res, 200, { ok: true });
    }

    if (req.method === 'GET' && PAGES[url]) {
      return send(res, 200, fs.readFileSync(path.join(__dirname, PAGES[url]), 'utf8'), 'text/html');
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, 400, { error: 'Bad request' });
  }
}).listen(PORT, () => console.log(`QCN SCRIPT running → http://localhost:${PORT}  (admin: /admin)`));
