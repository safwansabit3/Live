# Relay Live Room

A Next.js App Router application for a single host to share camera, microphone, or screen video with multiple viewers. Native WebRTC carries media peer-to-peer; Firebase Authentication, Firestore-backed signaling, chat, reactions, and presence power room state.

## Local development

1. Install Node.js 20+ and npm.
2. Copy `.env.example` to `.env.local`. Set the public Firebase web app values from Firebase Console; keep server service-account credentials out of the repository. For local work, set the Firebase Auth and Firestore emulator hosts as shown.
3. Start the Firebase Auth + Firestore emulators with `npm run emulators`, or start the included emulator container with `docker compose up firebase-emulators`.
4. Start the Next.js app with `npm run dev`, then open `http://localhost:3000`.

The browser signs in anonymously on first visit. Account creation and login use Firebase Authentication, while all room data is accessed through the authenticated Next.js API and Firestore. The local Auth and Firestore emulators provide a no-cloud development environment.

## Firebase setup

- Configure Firebase Authentication with Anonymous and Email/Password providers.
- Create a Firebase project and register a web app. Browser configuration is maintained in `lib/firebase/client.ts`; server-side password sign-in uses `FIREBASE_API_KEY`.
- Local server-side Firebase Admin access uses the emulators in `NODE_ENV=development`. Hosted environments require `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, and `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_CLIENT_EMAIL` plus `FIREBASE_PRIVATE_KEY`). Do not add emulator host variables to hosted environments.
- Firestore rules deny direct browser access. Application data is read and written only through authenticated API handlers.
- Firestore document collections: `rooms/{code}`, `rooms/{code}/participants/{uid}`, `rooms/{code}/messages/{messageId}`, `rooms/{code}/reactions/{reactionId}`, and `rooms/{code}/signals/{signalId}`. There are no relational migrations or seed scripts; schema changes are additive document evolution. Do not seed production data.

## Commands

- `npm run dev` — local web server (binds `0.0.0.0` for VS Code preview embedding).
- `npm run build` — production Next.js build.
- `npm run typecheck` — strict TypeScript check.
- `npm test` — Vitest unit tests.
- `npm run emulators` — Firebase Auth + Firestore emulator suite.

## WebRTC deployment note

The initial implementation uses a public STUN server for peer discovery. Production environments with restrictive NAT/firewalls should configure an authenticated TURN service. ICE signaling is authenticated and scoped to room participants; use TLS for application and API traffic.
