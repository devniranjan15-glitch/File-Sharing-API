# File Sharing API

A backend file-sharing service built with Node.js, Express and MongoDB. It supports user registration/login, JWT authentication, validated file uploads, streaming downloads, expiring/password-protected share links, per-user storage quotas, rate limiting, scheduled cleanup, Swagger documentation and Docker Compose.

## Requirements
- Node.js 18+ (Node.js 22 recommended)
- MongoDB local or MongoDB Atlas

## Setup (Windows PowerShell)
```powershell
cd File-Sharing-API
npm install
Copy-Item .env.example .env
notepad .env
npm run dev
```
Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random secret. For Atlas, allow your current IP in Network Access and verify the database username/password. Do not commit `.env`.

## URLs
- Health: `GET http://localhost:5000/health`
- Swagger: `http://localhost:5000/api/docs`

## API endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Login and receive JWT |
| GET | `/api/auth/me` | Yes | Current profile |
| POST | `/api/files/upload` | Yes | Upload multipart field `file` |
| GET | `/api/files` | Yes | List own files |
| GET | `/api/files/:id/download` | Yes | Stream own file |
| DELETE | `/api/files/:id` | Yes | Delete own file |
| GET | `/api/files/usage` | Yes | Storage usage |
| POST | `/api/shares` | Yes | Create expiring share link |
| GET | `/api/shares/:token` | No | Download shared file; send optional password as `?password=` or `x-share-password` header |
| DELETE | `/api/shares/:id` | Yes | Revoke share link |

For protected routes add header: `Authorization: Bearer YOUR_TOKEN`.

## Postman quick test
1. Register: `POST /api/auth/register` JSON `{ "name":"Demo User", "email":"demo@example.com", "password":"demo12345" }`.
2. Copy token from response and set Bearer Token authorization.
3. Upload: `POST /api/files/upload`, Body > form-data, key `file` (type File).
4. List files: `GET /api/files`.
5. Create share: `POST /api/shares` JSON `{ "fileId":"FILE_ID_FROM_LIST", "expiresInMinutes":30 }`.
6. Open returned URL to download. For protected links include `password` when creating and pass it in query or header while downloading.
7. Check quota: `GET /api/files/usage`.

## Tests
`npm test` runs Jest/Supertest integration checks using an in-memory MongoDB. The first run may download the MongoDB test binary; network access may be required. Run tests before claiming test status.

## Docker
`docker compose up --build` starts the API and MongoDB. The compose configuration uses a local MongoDB container. For Atlas, run the API normally with your Atlas URI in `.env`.

## Storage design
The database stores file metadata; the storage layer stores file bytes on local disk. The storage service is isolated so an S3-compatible adapter can replace local disk in a future deployment. This project defaults to local disk and does not claim an S3 bucket is configured.

## Security notes
Passwords are hashed with bcrypt. JWTs protect private endpoints. Upload size and MIME type are restricted. Share tokens are random and stored as SHA-256 hashes; links can expire or require a password. Configure a strong JWT secret and HTTPS before public deployment.
