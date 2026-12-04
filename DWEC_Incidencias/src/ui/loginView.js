// Vista de login.html (pantalla de login simulada)
import { iniciarSesion } from '../services/session.js';

const form = document.querySelector('#formLogin');
const mensaje = document.querySelector('#mensaje');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const datos = new FormData(form);
  try {
    iniciarSesion(datos.get('usuario').trim(), datos.get('password'), {
      caducado: datos.get('caducado') === 'on',
      recordar: datos.get('recordar') === 'on'
    });
    window.location.replace('index.html');
  } catch (err) {
    mensaje.textContent = err.message;
  }
});
