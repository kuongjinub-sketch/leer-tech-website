# LEER TECH service portal

## Setup

1. This backend is a standalone sibling of the `HTML2026` frontend. From this directory, install dependencies with `npm install`.
2. Set `MONGO_URI` in `.env` to a working MongoDB connection string. Replace any password placeholder with the credentials of a MongoDB database user.
3. Set `JWT_SECRET` to a unique, long random value.
4. `CORS_ORIGINS` defaults to the two common VS Code Live Server origins on port 5500. If Live Server uses another port, set `CORS_ORIGINS` in `.env` to its exact origin.
5. To send request confirmations and admin alerts, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, and `ADMIN_NOTIFICATION_EMAIL`. Email is reported as unavailable until these settings are complete; requests are still saved.
6. Run `npm run dev` here to start the API at `http://localhost:3000`. Separately open the `HTML2026` folder in VS Code, start Live Server, and browse to `http://127.0.0.1:5500/portal.html`.
7. To create a first admin with a one-time generated password, run `npm run create-default-admin -- admin@example.com`. The command prints the temporary password once; sign in at `http://127.0.0.1:5500/admin.html` and change it before dashboard access.
8. Alternatively, register the intended admin account first, then run `npm run promote-admin -- admin@example.com` and type `PROMOTE` to confirm.

The admin command requires a working MongoDB connection. Public registration always creates a client account; it cannot grant administrator access. The temporary admin account password is stored only as a hash.

## Request and file handling

- Clients can view their own requests and attachment downloads. Admin APIs require an administrator account.
- Status, estimated cost, and invoice/estimate status can be updated by an admin. Payment processing is not included.
- Updates appear when the client refreshes or revisits the portal; this is not a live push connection.
- Attachments are limited to five files of up to 10 MB each. PDF, PNG, JPG/JPEG, TXT, DOC, and DOCX are accepted and stored in this backend's `uploads` folder, which is not served as a public static directory.
- Local uploads require persistent disk storage and backups. For a multi-instance or production deployment, use private object storage and malware scanning.

## API

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/projects`, `GET /api/projects/mine`
- `GET /api/projects/admin`, `PATCH /api/projects/admin/:id`, `DELETE /api/projects/admin/:id`
- `GET /api/projects/:id/attachments/:attachmentId`

Authenticated API calls use `Authorization: Bearer <token>`.

The frontend API base URL is `http://localhost:3000/api` in `admin.js` and `portal.js`. Keep it in sync if you change the API port.
