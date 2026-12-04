// Gestión de la sesión (token JWT simulado). Sin DOM: solo Web Storage.
const CLAVE = 'incidencias_token';
const USUARIO_DEMO = 'alumno';
const PASSWORD_DEMO = 'daw2026';

const aBase64Url = (obj) =>
  btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const deBase64Url = (txt) => {
  const b64 = txt.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
};

export function getToken() {
  try {
    return sessionStorage.getItem(CLAVE) ?? localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

export function clearToken() {
  try {
    sessionStorage.removeItem(CLAVE);
    localStorage.removeItem(CLAVE);
  } catch {
    /* almacenamiento no disponible: nada que limpiar */
  }
}

export function setToken(token, recordar = false) {
  clearToken();
  try {
    (recordar ? localStorage : sessionStorage).setItem(CLAVE, token);
  } catch {
    throw new Error('El navegador no permite guardar la sesión.');
  }
}

// Crea un JWT de mentira (la firma no es real; es solo una simulación para la práctica)
function crearTokenSimulado(usuario, caducado) {
  const ahora = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = { sub: usuario, iat: ahora, exp: caducado ? ahora - 60 : ahora + 3600 };
  return `${aBase64Url(header)}.${aBase64Url(payload)}.firma-simulada`;
}

export function iniciarSesion(usuario, password, { caducado = false, recordar = false } = {}) {
  if (usuario !== USUARIO_DEMO || password !== PASSWORD_DEMO) {
    throw new Error('Usuario o contraseña incorrectos.');
  }
  const token = crearTokenSimulado(usuario, caducado);
  setToken(token, recordar);
  return token;
}

export function getUsuario() {
  const token = getToken();
  if (!token) return null;
  try {
    return deBase64Url(token.split('.')[1]).sub ?? null;
  } catch {
    return null;
  }
}
