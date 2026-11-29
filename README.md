<div align="center">

<img src="frontend/public/neko-logo.png" alt="Neko logo" width="72">

# Neko

**An animal shelter system for Tanza, Cavite: rescue strays, nurse them back to health,
and match them with verified adopters.**

[**Live site → neko-ecru-alpha.vercel.app**](https://neko-ecru-alpha.vercel.app)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE) [![CI](https://github.com/Tobikun11-Arch/neko/actions/workflows/ci.yml/badge.svg)](https://github.com/Tobikun11-Arch/neko/actions) [![Status](https://img.shields.io/badge/status-in%20development-orange.svg)](#project-overview)

<a href="docs/media/preview.webm">
  <img src="docs/media/preview.gif" alt="Preview: the Neko landing page, scrolling through the animals ready for adoption, the rescue stories, the donation campaign and the shelter visit section, then opening an animal's profile and the sign-in page" width="800">
</a>

<sub>Click the preview for the full-quality video.</sub>

</div>

---

## Project Overview

Neko is a full-stack web app for a dog and cat shelter in Bagtas, Tanza. The public site
shows every animal the shelter is caring for, their rescue story, and an open donation
campaign. Behind it, shelter staff log rescues, record vet care, verify adopters and walk
each adoption application from first visit to going home.

It is a **monorepo** with an **Express.js** API in `backend/` and a **Next.js** app in `frontend/`.

## What's inside

### 🐾 Public site
- **Animals board** with live counts of who is ready to meet you, plus a profile page for each animal.
- **Rescue stories** timeline and a **visit** section with the shelter's map.
- **Donations** to the current campaign through **Xendit** (GCash, Maya or card), with a thank-you page that tracks the payment.

### 🏠 Pet Guardians (adopters)
- Sign up with email + OTP verification, or **Sign in with Google**.
- Fill out a guardian profile and upload ID and proof-of-income documents for verification.
- Apply to adopt, follow each application's steps, or withdraw it.
- See your own donation history.

### 🩺 Shelter staff
Staff work inside one dashboard, scoped by **department**:

| Department | What they do |
|---|---|
| **Rescue / Intake** | Log new animals with photos and pin the rescue spot on a map |
| **Veterinary** | Add medical records (vaccines, treatments, follow-ups) and clear animals for adoption |
| **Adoption** | Verify guardians, review applications, record each step and the final decision |
| **Donations** | Run campaigns and track donations |

- **Activity** feed backed by an audit log of every staff action.
- **Reports** for adoptions and vaccinations, exported as XML with XSD schemas.

### 🛡️ Admins
- **Super Admin** creates Admin and Staff accounts (with temporary passwords changed on first login) and sees the shelter-wide overview.
- **Admins** work across every department, while Staff see only the one they are assigned to.

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, TailwindCSS v4, shadcn/ui, TanStack Query v5, Axios |
| **UI extras** | Three.js (the yarn ball), GSAP, Lottie, Leaflet maps, Sonner toasts |
| **Backend** | Express.js, TypeScript, Mongoose (MongoDB), Zod, Pino |
| **Auth** | JWT access + rotating refresh tokens in HTTP-only cookies, CSRF tokens, bcrypt, Google OAuth |
| **Services** | Xendit (donations), Cloudinary (photos), Nodemailer (email), GraphQL endpoint for public reads |
| **Testing** | Jest + Supertest |

## Project Structure

```
/
├── backend/                # Express.js API
│   ├── api/
│   │   ├── controllers/    # Route handlers (auth, animals, shelter, guardian, donations, staff)
│   │   ├── dtos/           # Zod request schemas
│   │   ├── graphql/        # Public GraphQL schema
│   │   ├── middleware/     # Auth, CSRF, department checks, rate limit, sanitize
│   │   ├── models/         # Animal, MedicalRecord, AdoptionApplication, Donation, Campaign, AuditLog, ...
│   │   ├── repositories/   # Data access layer
│   │   ├── routes/         # /auth, /shelter, /guardian, /donations, /staff, /super-admin
│   │   ├── services/       # Business logic
│   │   └── templates/      # Email templates
│   ├── scripts/seed-admin.ts
│   └── tests/
├── frontend/               # Next.js app
│   ├── app/
│   │   ├── (public)/       # Landing page, animal profiles, donate, docs
│   │   ├── (auth)/         # Sign in / up, verify email, forgot / reset password
│   │   ├── (user)/         # Pet Guardian dashboard
│   │   └── (admin)/        # Staff and admin dashboard
│   ├── components/         # neko/, admin/, ui/
│   └── lib/                # API client, hooks, providers
├── docs/                   # Diagrams (ERD, DFD, architecture), setup guides, media
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
└── SECURITY.md
```

Diagrams live in [`docs/diagrams/`](docs/diagrams): [ERD](docs/diagrams/Neko-ERD.jpg), [System Architecture](docs/diagrams/Neko-System-Architecture.jpg), [DFD Level 0](docs/diagrams/Neko-DFD-Level0.jpg) and [Level 1](docs/diagrams/Neko-DFD-Level1.jpg).

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- A MongoDB database (local or Atlas)
- SMTP credentials for verification emails
- Optional: Xendit keys (donations), Cloudinary (photos), a Google OAuth client ID (Google sign-in)

[`docs/CREDENTIALS.md`](docs/CREDENTIALS.md) walks through getting each one.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Tobikun11-Arch/neko.git
cd neko
```

### 2. Set up the backend

```bash
cd backend
cp .env.example .env     # fill in your values
npm install
npm run seed:admin       # creates the Super Admin from SEED_ADMIN_* in .env
npm run dev
```

Backend runs on `http://localhost:5000`.

### 3. Set up the frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`.

Leave `XENDIT_SECRET_KEY` or `GOOGLE_CLIENT_ID` empty and the app hides online donations or the Google button. Never commit your real `.env` files.

## Available Scripts

| Folder | Command | Description |
|---|---|---|
| `backend` | `npm run dev` | Start the API with hot reload |
| `backend` | `npm run build` / `npm start` | Compile and run for production |
| `backend` | `npm run seed:admin` | Create the Super Admin account |
| `backend` | `npm test` | Run the Jest test suite |
| `frontend` | `npm run dev` | Start the Next.js dev server |
| `frontend` | `npm run build` / `npm start` | Build and run for production |
| both | `npm run lint` | Run ESLint |

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) first.

## Security

Please do not open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md) for how to report them privately.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Joenel Sevellejo.
