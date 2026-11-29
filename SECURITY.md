# Security Policy

Neko stores adopter accounts, uploaded ID and proof-of-income documents,
animal medical records, and donation payments, so we take security reports
seriously.

## Supported Versions

| Branch | Supported |
| ------ | --------- |
| `main` (latest commit) | Yes |
| Other branches | No |

## Reporting a Vulnerability

**Please do not open a public issue for security vulnerabilities.**

Report privately using either option:

1. **GitHub private vulnerability reporting** - go to the repository's
   **Security** tab and choose **Report a vulnerability**.
2. **Email** - **joenelsevellejo831@gmail.com**, with the subject line
   `[SECURITY] Neko - <short description>`.

Please include:

- A description of the issue and its potential impact
- Steps to reproduce (URLs, requests, payloads, screenshots)
- The affected area (`backend/` API, `frontend/` app, or deployment config)
- Which role is needed to trigger it (guest, Pet Guardian, Staff, Admin, Super Admin)
- Any suggested fix, if you have one

## What to Expect

- Acknowledgement of your report within **5 business days**
- An assessment and a plan for a fix or a reason it is out of scope
- Credit in the release notes if you want it, once the issue is fixed

Please give us reasonable time to fix the issue before any public disclosure.
Do not access, change, or delete data that is not yours beyond what is needed
to show the issue.

## Scope

In scope:

- Authentication and sessions (JWT cookies, refresh token rotation, CSRF, Google sign-in)
- Role and department access (Pet Guardian, Staff by department, Admin, Super Admin)
- Access to guardian documents and personal data
- Adoption applications, medical records and audit logs
- Donations and the Xendit webhook
- Email verification and password reset flows
- Exposed secrets

Out of scope: social engineering, denial-of-service through volume, issues
that need physical access to a device, and issues in third-party services we
do not control (Xendit, Cloudinary, Google, MongoDB Atlas). Report those
upstream.

## Security Measures

The project already has these controls in place:

- Passwords hashed with **bcrypt**; staff get temporary passwords they must change on first login
- **JWT** access + refresh tokens in **HTTP-only, SameSite cookies**, with refresh token rotation and reuse detection
- **CSRF** tokens on state-changing requests
- **Helmet** headers, **CORS** limited to `CORS_ORIGINS`, **rate limiting** on auth and API routes
- Request bodies validated with **Zod**, and `$`-prefixed keys stripped to block NoSQL injection
- Role and department checks enforced on the backend
- Xendit webhooks verified with the callback token
- Staff actions written to an audit log
- Pino logging that never logs secrets, tokens, or passwords

## For Contributors

- Never commit `.env` files, API keys, database URLs, or other secrets.
  Use `.env.example` with placeholder values only.
- Never commit real adopter documents or personal data, including in tests or seed data.
- Enforce role and department checks on the **backend**, never only in the frontend.
- If you accidentally commit a secret, tell a maintainer right away so it can
  be rotated. Deleting the commit is not enough.
