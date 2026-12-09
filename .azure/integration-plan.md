# Integration Hand-off

## Services
- Backend + frontend: repository root (Next.js App Router; no separate Functions service).
- Run: `npm run dev` (Next server on port 3000, binds `0.0.0.0`). Build: `npm run build`; type check: `npm run typecheck`.
- Health: `GET /api/health`; OpenAPI: `GET /api/openapi` (`openapi.json`).
- Essential data service: Firebase Authentication + Firestore. No Enhancement services.

## Integration Results
- **Firebase project configured:** `synoviolive` in `.env.local` and `.env.example`.
- **Database migrations:** N/A — Firestore is document storage; no SQL migration directory or seed data is applicable.
- **Live client:** `lib/api/client.ts` implements `ApiClient`; `lib/api/index.ts` exports the live client.
- **Mock cleanup:** Removed `lib/api/mock-client.ts`, `lib/mocks/data.ts`, `lib/api/preview-state.ts`, and `components/preview-state-switcher.tsx`; no live imports remain.
- **Build gates:** `npm run typecheck`, `npm run build`, and `npm test` pass.
- **Firebase emulators:** Auth and Firestore started successfully on ports `9099` and `8080`.
- **Smoke test:** `GET /api/health` returned `200`; `GET /api/openapi` returned `200`; protected `POST /api/rooms` returned structured `401` without a token.
- **End-to-end:** Browser created a Firebase emulator account, created room `RELAY-GYFXKR`, loaded `/room/RELAY-GYFXKR`, and sent live chat message `Integration live message`.

## Services
- Backend + frontend: repository root (Next.js App Router; no separate Functions service).
- Run: `npm run dev` (Next server on port 3000, binds `0.0.0.0`). Build: `npm run build`; type check: `npm run typecheck`.
- Health: `GET /api/health`; OpenAPI: `GET /api/openapi` (`openapi.json`).
- Essential data service: Firebase Authentication + Firestore. No Enhancement services.

## Frontend live-data wiring
- App folder: repository root; build/dev commands above.
- Stable seam to replace: `lib/api/index.ts`; implement `ApiClient` in `lib/api/types.ts` method-for-method and export it from the seam.
- All pages already call the `api` seam. Keep contracts centralized in `lib/contracts/types.ts` and `lib/contracts/schemas.ts` (shared by Next server and browser); do not introduce a second copy of the same contracts.
- Firebase client bootstrap exists at `lib/firebase/client.ts`. Auto-sign in anonymously on first visit, support email/password create-account and login, use `signInWithCustomToken` for tokens returned by the auth API, and attach the current Firebase ID token as `Authorization: Bearer …` to every protected API request.

## API route inventory
- `GET /api/health`
- `GET /api/openapi`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/rooms`
- `GET /api/rooms/{code}`
- `POST /api/rooms/{code}/join`
- `POST /api/rooms/{code}/messages`
- `POST /api/rooms/{code}/reactions`
- `GET /api/rooms/{code}/signals`
- `POST /api/rooms/{code}/signals`
- `PATCH /api/rooms/{code}/participants/{uid}`
- `POST /api/rooms/{code}/presence`
- `POST /api/rooms/{code}/leave`
- `POST /api/rooms/{code}/end`

All room routes require a verified Firebase ID token. Signaling requests are scoped to active room participants. Media uses browser-native WebRTC; configure an authenticated TURN service for restrictive network environments before production.

## Firebase / database
- Database: Cloud Firestore; local Auth + Firestore emulators configured by `firebase.json`, `firestore.rules`, and `firestore.indexes.json`.
- Collections: `rooms/{code}`, `rooms/{code}/participants/{uid}`, `rooms/{code}/messages/{messageId}`, `rooms/{code}/reactions/{reactionId}`, `rooms/{code}/signals/{signalId}`. User identities live in Firebase Authentication.
- Migration tool/directory: not applicable (document database; evolve documents additively and deploy Firestore rules/indexes). **Create NO seed data.**
- Env: `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`; local-only `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`, `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST`. Production Admin SDK uses ADC/workload identity; emulator endpoints are disabled outside `NODE_ENV=development`.

## Shared contracts
- Location/import alias: `lib/contracts/types.ts`, `lib/contracts/schemas.ts`; TypeScript alias `@/*` maps to repository root (`@/lib/contracts/types`).
- API interface: `lib/api/types.ts` (`ApiClient`). Error code union and Zod validation are in shared contracts.

## Verification
- Scaffold build passed: `npm run build`.
- Unit tests passed: `npm test`.
- Integration tasks: wire live Firebase auth/client, smoke-test every API route and the end-to-end room/WebRTC flows, validate emulator + production ADC configuration, and verify frontend/backend behavior. No SQL migrations and no seed data.
