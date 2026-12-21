# LEER TECH frontend

This folder contains the static website and client/admin pages. Serve it with VS Code Live Server; its default URL is `http://127.0.0.1:5500`.

The standalone API is in the sibling `HTML2026-backend` folder. Start it separately with `npm run dev` from that folder; it listens on `http://localhost:3000`. The frontend calls `http://localhost:3000/api`, and the backend allows the default Live Server origins on port 5500.

See the backend README for database, email, and admin setup.
