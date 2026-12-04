// Instancia centralizada de Axios + interceptores de seguridad (JWT).
// Capa de red: cero referencias al DOM.
import axios from 'https://cdn.jsdelivr.net/npm/axios@1.7.9/+esm';
import { getToken, clearToken } from './session.js';

export const api = axios.create({
  baseURL: 'http://localhost:3000',
  timeout: 5000
});

// Interceptor de petición: inyecta Authorization: Bearer <token> en TODAS las llamadas
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Interceptor de respuesta: ante un 401 se limpia la sesión y se va a login.html
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    if (error.response?.status === 401) {
      clearToken();
      window.location.replace('login.html');
    }
    return Promise.reject(error);
  }
);

// ¿La petición fue cancelada a propósito con AbortController?
export const esCancelacion = (error) =>
  axios.isCancel(error) || error?.code === 'ERR_CANCELED';

// Traduce un error de Axios a un mensaje entendible por el usuario
export function describirError(error) {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'El servidor tardó más de 5 segundos en responder.';
  }
  if (!error?.response) {
    return 'No se pudo conectar con el servidor. ¿Está json-server arrancado en el puerto 3000?';
  }
  return `Error HTTP ${error.response.status} al comunicarse con el servidor.`;
}
