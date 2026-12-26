# Cyber Shield Student

Cyber Shield – Student Security App:"

Features :

Password strength checker

Phishing detector

Security tips

Data breach alert

Quiz system

## Getting Started

Use Node.js 24, run `npm ci`, then `npm run dev`. Visit http://localhost:3000.
Run `npm test` for offline regression tests and `npm run build` for production.

Password strength scoring runs locally in the browser. The password breach
form uses the range API from a secure browser context. It sends a five-character
hash prefix to Pwned Passwords. Email checks send the address to Have I Been
Pwned through the server and require HIBP_API_KEY.

Configure MONGODB_URI and JWT_SECRET in .env.local for account features.
Without a database the quiz uses the bundled practice set. Anonymous answers
are graded without storing a shared attempt. Authenticated API clients can
send a bearer token to save attempts for database-backed questions.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4

