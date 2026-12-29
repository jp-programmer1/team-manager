# Team Manager con el estilo Patio

Rediseño de toda la interfaz con el kit Patio UI 1.1.0 (`src/patio-ui/`, copiado sin cambios). El ingreso con GitLab y el servidor son los mismos.

## Probarlo

1. Copiá tu `.env` de siempre (`VITE_API_URL`, `VITE_GITLAB_CLIENT_ID`, `VITE_GITLAB_CLIENT_SECRET`, `VITE_REDIRECT_URI`).
2. `npm install` y `npm run dev`.

`npm run build`, el `Dockerfile` y `vercel.json` siguen igual.

## Qué suma, además del estilo

- Pide confirmación antes de cerrar una sala, y "Vaciar todo" se puede deshacer.
- Avisa cuando falla la conexión o GitLab, y cuando el peso se guardó.
- En celular, el diff se ve en una sola columna y también permite pasar cambios de un lado al otro.
- Modo oscuro opcional, en el menú de la cuenta.

## Para tener en cuenta (ya estaba así)

- `VITE_GITLAB_CLIENT_SECRET` queda dentro del código que baja el navegador: cualquiera que abra la página puede leerlo. Se resuelve canjeando el código en el servidor.
- Al volver de GitLab, el código de ingreso se canjea más de una vez. GitLab acepta el primero y rechaza el resto; el ingreso funciona igual.

## Dependencias

Tailwind 3 pasó a Tailwind 4. Salieron Radix, sonner, class-variance-authority, clsx y tailwind-merge, que reemplaza el kit.
