// OPCIONAL · Solo para PROBAR el interceptor 401.
// json-server NO valida tokens. Este mini proxy (sin dependencias) escucha en :3000,
// exige "Authorization: Bearer <jwt>" con exp vigente y reenvía a json-server en :3001.
//
//   Terminal 1:  npx json-server --watch db.json --port 3001
//   Terminal 2:  node auth-proxy.js
const http = require('http');

const PUERTO = 3000;
const DESTINO = 3001;

function tokenValido(cabecera) {
  const m = /^Bearer (.+)$/.exec(cabecera || '');
  if (!m) return false;
  const partes = m[1].split('.');
  if (partes.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type'
};

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors);
    return res.end();
  }
  if (!tokenValido(req.headers.authorization)) {
    res.writeHead(401, { ...cors, 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Unauthorized: token ausente o caducado' }));
  }
  const proxyReq = http.request(
    { host: '127.0.0.1', port: DESTINO, path: req.url, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${DESTINO}` } },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode, { ...proxyRes.headers, ...cors });
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', () => {
    res.writeHead(502, { ...cors, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'json-server no responde en el puerto ' + DESTINO }));
  });
  req.pipe(proxyReq);
}).listen(PUERTO, () => console.log(`Proxy con JWT en http://localhost:${PUERTO} → json-server :${DESTINO}`));
