# Garage Job Card System

A web application that lets a garage record customers and vehicles, create digital job cards, and follow each repair from reception to payment.

**Course:** CEF 345 Software Development Tools
**Lecturer:** Karl Djotchuang Tamo, MEng
**Repository:** https://github.com/chesylvester00-cmyk/garage-job-card-system

## Current status

| Feature | Status |
|---|---|
| Login, roles and password hashing | Done |
| Customers and vehicles | Done |
| Job cards, technician assignment, status workflow | Done (first version; statuses to be revised) |
| Estimates, approval, invoices, payments | Planned |
| Daily report | Planned |

## Technologies

Node.js, Express, SQLite (built into Node), JSON Web Tokens, ESLint, Prettier, Jest, Supertest, GitHub Actions.

## Requirements

- Node.js 24 or newer (SQLite is built in, so no database server is needed)
- Git

## Installation

```powershell
git clone https://github.com/chesylvester00-cmyk/garage-job-card-system.git
cd garage-job-card-system\backend
npm install
```

Create the file `backend/.env` (it is ignored by Git) with a port and a secret used to sign login tokens:

```powershell
$secret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
Set-Content .env "PORT=5000" -Encoding ascii
Add-Content .env "JWT_SECRET=$secret"
```

Create the database and the first administrator (choose your own email and password):

```powershell
npm run db:init
npm run seed:admin -- you@example.com YourPassword123 Your Name
```

Start the server:

```powershell
npm run dev
```

Open http://localhost:5000/api/health. It should show `{"status":"ok"}`.

## Using the API

Log in to get a token, then send it in the `Authorization` header:

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/login -ContentType 'application/json' -Body '{"email":"you@example.com","password":"YourPassword123"}'
$h = @{ Authorization = "Bearer $($r.token)" }
Invoke-RestMethod http://localhost:5000/api/customers -Headers $h
```

| Method and path | Who may call it |
|---|---|
| POST /api/auth/login | Anyone |
| POST, GET /api/users | Administrator |
| POST /api/customers, POST /api/vehicles | Administrator, advisor |
| GET /api/customers, /api/customers/:id, /api/customers/:id/vehicles, /api/vehicles | Any logged-in user |

## Tests and code quality

Run these from the `backend` folder:

```powershell
npm test
npm run lint
npm run format
```

`npm test` runs the Jest and Supertest suites with a coverage report. The same checks run on every pull request through GitHub Actions.

## Project structure

```
garage-job-card-system/
  .github/workflows/ci.yml    CI pipeline
  backend/
    db/                       schema, init and seed scripts
    src/
      config/                 database connection
      middleware/             authentication, roles, errors
      routes/                 URL paths
      controllers/            request and response handling
      services/               business rules and validation
      repositories/           SQL queries only
    tests/                    Jest and Supertest tests
```

## Workflow

Nobody commits directly to `main`. Each task has its own branch, a pull request, a review, and a green CI run before merging.
