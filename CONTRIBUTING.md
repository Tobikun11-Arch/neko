# Contributing to Neko

Thanks for your interest in contributing! Please read this guide and our
[Code of Conduct](CODE_OF_CONDUCT.md) before you start.

## Project Layout

```
/
├── backend/    # Express.js API
├── frontend/   # Next.js application
└── docs/       # Diagrams, setup guides, media
```

## Getting Set Up

**Requirements:** Node.js 18+, npm, Git, a MongoDB database, and SMTP
credentials. See [docs/CREDENTIALS.md](docs/CREDENTIALS.md).

```bash
git clone https://github.com/Tobikun11-Arch/neko.git
cd neko

# Backend (http://localhost:5000)
cd backend
cp .env.example .env
npm install
npm run seed:admin
npm run dev

# Frontend (http://localhost:3000), in a second terminal
cd frontend
cp .env.example .env
npm install
npm run dev
```

Never commit real `.env` files or secrets.

## Branching

`main` is the stable branch. **Do not commit directly to `main`.** Create a
branch from it:

| Type    | Pattern                       | Example                       |
| ------- | ----------------------------- | ----------------------------- |
| Feature | `feature/<short-description>` | `feature/foster-applications` |
| Bug fix | `fix/<short-description>`     | `fix/donation-webhook`        |
| Chore   | `chore/<short-description>`   | `chore/update-dependencies`   |
| Docs    | `docs/<short-description>`    | `docs/api-routes`             |

```bash
git checkout main
git pull origin main
git checkout -b feature/foster-applications
```

## Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/). The full
rules are in [.github/COMMIT_CONVENTION.md](.github/COMMIT_CONVENTION.md).

```
feat:     New feature
fix:      Bug fix
chore:    Maintenance, deps, config
refactor: Code restructure, no behavior change
docs:     Documentation updates
```

Example: `feat: add vaccination follow-up reminders`

## Coding Standards

### Backend (`backend/`)

- Validate every request body with a Zod DTO in `api/dtos/`.
- Keep controllers thin. Business logic goes in `api/services/`, database access in `api/repositories/`.
- Throw `ApiError` for errors so responses keep the `{ success, code, message }` shape.
- Read config from `api/config/env.ts`, not `process.env`.
- Enforce roles and departments on the backend with `requireRole` / `requireDepartment`, never only in the UI.
- Log staff actions that change data through the audit service.

### Frontend (`frontend/`)

- Call the API through the clients in `lib/api/`, never raw `fetch` to the backend.
- Show errors with `getFriendlyErrorMessage()`, never raw backend messages.
- Reuse components from `components/ui/`, `components/neko/` and `components/admin/`.

See [backend/AGENTS.md](backend/AGENTS.md) and [frontend/AGENTS.md](frontend/AGENTS.md) for more detail.

## Pull Requests

1. Branch off `main` and keep the change focused.
2. Run the checks in the folder you changed:
   - `npm run lint` in `backend/` and/or `frontend/`
   - `npm test` in `backend/`
   - `npm run build` in `frontend/`
3. Open a pull request into `main` with a clear description of what changed
   and why. Add screenshots for UI changes and link related issues (for example
   `Closes #12`).
4. CI must pass and a maintainer must approve before merging.

## Reporting Bugs and Requesting Features

- Search existing issues first to avoid duplicates.
- For bugs, include steps to reproduce, expected vs. actual behavior, which
  role you were signed in as (guest, Pet Guardian, Staff and department, Admin,
  Super Admin), and your environment (OS, Node version, browser).
- For features, describe the problem you want solved, not only the solution.
- Never paste real adopter data, uploaded documents, or `.env` values into an issue.
- **Security vulnerabilities:** do not open a public issue. See
  [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contributions will be licensed under the
[MIT License](LICENSE).
