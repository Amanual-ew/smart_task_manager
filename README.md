<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# TradeEthiopia Smart Task Manager

A full-stack task management application with authentication, categories, task scheduling, dashboard analytics, OTP verification, password recovery, timezone support, and automated email reminders.

## Technology Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend:** Express, TypeScript, MongoDB/Mongoose
- **Authentication:** JWT cookies, OTP verification, password reset
- **Email:** Nodemailer
- **Scheduling:** node-cron
- **Validation:** Zod

## Project Structure

```text
backend/              Express REST API
frontend/             Next.js application
public/               Static assets
src/                  Legacy frontend entry files
index.html            Legacy frontend HTML entry point
.env.example          Example root environment configuration
.gitignore            Git ignore rules
```

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally or a MongoDB connection string
- An SMTP account for verification and reminder emails

## Backend Setup

1. Open the backend directory:

   ```powershell
   cd backend
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create the local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Update `backend/.env` with a secure JWT secret and valid MongoDB/SMTP settings.

5. Start MongoDB, then run the API:

   ```powershell
   npm run dev
   ```

The API runs at `http://localhost:5000` by default.

## Frontend Setup

1. Open the frontend directory:

   ```powershell
   cd frontend
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create the local environment file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

4. Start the application:

   ```powershell
   npm run dev
   ```

The frontend runs at `http://localhost:3000` by default.

## Environment Variables

### Backend

| Variable | Purpose |
|---|---|
| `PORT` | API server port |
| `NODE_ENV` | Runtime environment |
| `CORS_ORIGIN` | Allowed frontend origin |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `JWT_EXPIRES_IN` | JWT lifetime |
| `COOKIE_NAME` | Authentication cookie name |
| `APP_TIMEZONE` | Application timezone |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_SECURE` | Whether to use implicit TLS |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password or app password |
| `EMAIL_FROM` | Sender name and address |
| `REMINDER_CRON_SCHEDULE` | Reminder job cron expression |

### Frontend

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_APP_TIMEZONE` | Frontend application timezone |

## Available Commands

### Backend

```powershell
npm run dev    # Start with hot reload
npm run build  # Compile TypeScript
npm start      # Run the compiled server
npm run lint   # Type-check the project
```

### Frontend

```powershell
npm run dev    # Start the Next.js development server
npm run build  # Create an optimized production build
npm start      # Run the production build
npm run lint   # Type-check the project
```

## Security

Never commit real passwords, SMTP credentials, JWT secrets, or MongoDB credentials. Use `.env` or `.env.local` for local secrets; `.env.example` files should contain placeholders only.
