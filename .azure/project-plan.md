# Project Plan

**Status**: Integrated
**Created**: 2026-12-09
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build a polished Next.js live-room web application for one host to share camera, microphone, or screen video with multiple viewers through native WebRTC, with room creation, join flows, signaling, chat, presence, reactions, and responsive room controls.

**App Type**: Static + API

**API Login**: Yes

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Frontend — Next.js 14+ App Router

| Component | Technology |
|-----------|-----------|
| **Language** | TypeScript |
| **Framework** | Next.js 14+ App Router |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |
| **Runtime** | Node |
| **Orchestration** | docker-compose |

> Native WebRTC will connect a host to multiple viewers. Hosted application services will provide room state, signaling, chat, reactions, and presence. The client uses camera and microphone controls, replaceTrack-based screen-share switching, participant heartbeat, and responsive waiting and stream-ended states.

---

## 3. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|------------|---------------------|----------------------|----------------|
| Firestore | Real-time rooms, signaling, chat, reactions, and participant presence | FIREBASE_PROJECT_ID | relay-dev | Essential |

---

## 4. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | frontend | ✅ | v24.18.0 |
| npm | frontend | ✅ | 11.16.0 |
| Firebase CLI | frontend | ❓ | Not confirmed by the local scan |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Chrome | frontend | ✅ | Found at C:\Program Files\Google\Chrome\Application\chrome.exe |
| `bradlc.vscode-tailwindcss` | frontend | ✅ | 0.16.0 |
| `dbaeumer.vscode-eslint` | frontend | ✅ | 3.0.34 |

Double-check every ❓ tool and any version-manager runtime before proceeding.

---

## 5. Design System & UI

**Component Library**: Fluent UI v9
**Style Direction**: Modern broadcast-console interface with high-contrast video surfaces, calm neutral chrome, crisp 8px spacing, subtle elevation, and compact controls that remain clear on mobile.
**Typography**: Inter, system-ui

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#6457D9` | Primary actions, active room/navigation states, and broadcast accents |
| `accent`  | `#FF7A59` | Reactions, live indicators, and secondary highlights |
| `surface` | `#F6F7FB` | Page and surrounding application background |
| `text`    | `#171A24` | Room titles, participant names, chat text, and control labels |
| `muted`   | `#687086` | Captions, timestamps, waiting copy, and inactive controls |
| `border`  | `#DDE1EC` | Dividers, card borders, input outlines, and stage framing |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Lobby | `/` | Create or join a live room and show room setup states | header, hero, form, footer |
| Live Room | `/room/[code]` | Run the host-to-viewer broadcast, participants, chat, and reactions | header, nav, main, grid, split(media|chat), action-bar, footer |

### Sample Content

Lobby — live-room setup:
| Field | Realistic default |
| Room name | Design Critique |
| Room code | RELAY-482 |
| Participant name | Maya Chen |
| Host mode | Camera + microphone |

Live Room — broadcast session:
| Participant | Role | State | Last heartbeat |
| Maya Chen | Host | Live on camera | 0 sec ago |
| Jordan Lee | Viewer | Watching | 2 sec ago |
| Priya Shah | Viewer | Watching | 4 sec ago |
| Alex Morgan | Viewer | Waiting for host | 8 sec ago |

Live Room — chat:
| Sender | Message | Time |
| Jordan Lee | The screen share is crystal clear. | 10:32 AM |
| Priya Shah | Can you zoom into the mobile layout? | 10:33 AM |
| Maya Chen | Sharing my screen now. | 10:34 AM |

---

## 6. Project Structure

```
relay-live-room/
├── .azure/
│   └── project-plan.md
├── .env.example
├── firebase.json
├── firestore.rules
├── package.json
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   └── room/
│       └── [code]/
│           └── page.tsx
├── components/
│   ├── lobby/
│   ├── room/
│   ├── chat/
│   ├── presence/
│   └── reactions/
├── lib/
│   ├── firebase/
│   ├── webrtc/
│   └── signaling/
├── hooks/
│   ├── use-camera.ts
│   ├── use-screen-share.ts
│   └── use-presence.ts
├── public/
└── tests/
    ├── unit/
    └── integration/
```

---

## 7. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|-------------|--------------|-------------|
| 1 | GET | `/` | Lobby for creating or joining a live room | — | Server-rendered lobby UI | 200 |
| 2 | GET | `/room/[code]` | Live room stage, host controls, chat, reactions, and participant presence | — | Room client UI | 200, 404 |

---

## 8. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
