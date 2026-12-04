# Gestor de Incidencias · Proyecto Final DWEC (2º DAW)

## Arranque
1. `npx json-server --watch db.json --port 3000`
2. Abrir `login.html` con Live Server (usuario `alumno`, contraseña `daw2026`).

Funciona con json-server 0.17 y 1.x. Axios se carga como módulo ES desde jsDelivr (necesita Internet).

## Probar el 401 (opcional)
json-server no valida tokens, así que se incluye un proxy sin dependencias:
1. `npx json-server --watch db.json --port 3001`
2. `node auth-proxy.js`  (escucha en el 3000 y exige un JWT vigente)
3. En `login.html` marca "Simular token caducado" → al cargar el listado el interceptor recibe 401, borra el token y vuelve a `login.html`.

## Estructura
```
index.html · login.html · db.json · auth-proxy.js (opcional)
src/
├── main.js                       # Orquestador (eventos + servicios + vista)
├── services/                     # Red y lógica, CERO DOM
│   ├── api.js                    # Instancia Axios + interceptores JWT / 401
│   ├── session.js                # Token (sessionStorage / localStorage)
│   ├── incidenciasService.js     # GET, POST, PATCH, DELETE, métricas (allSettled)
│   └── exportService.js          # Genera el texto del CSV / JSON
└── ui/                           # Solo DOM, CERO red
    ├── renderIncidencias.js      # Loading, Success, Empty, Error, métricas, avisos
    ├── descargas.js              # Blob + createObjectURL + revokeObjectURL
    └── loginView.js              # Vista de login.html
```
