'use client';

import { signInAnonymously, signInWithCustomToken, signOut } from 'firebase/auth';
import { z } from 'zod';
import type {
  ApiSession,
  AppUser,
  AuthCredentials,
  ChatMessage,
  CreateAccountInput,
  CreateRoomInput,
  JoinRoomInput,
  LiveRoom,
  Participant,
  RoomReaction,
  SendMessageInput,
  SendReactionInput,
} from '@/lib/contracts/types';
import { firebaseAuth } from '@/lib/firebase/client';
import type { ApiClient, SignalEnvelope } from './types';

const appUserSchema = z.object({
  uid: z.string(),
  displayName: z.string(),
  email: z.string().optional(),
  avatarUrl: z.string().optional(),
});
const authResponseSchema = z.object({
  customToken: z.string(),
  user: z.object({ uid: z.string(), displayName: z.string(), email: z.string().optional() }),
});
const participantSchema = z.object({
  id: z.string(),
  uid: z.string(),
  name: z.string(),
  role: z.enum(['host', 'viewer']),
  state: z.enum(['live', 'watching', 'waiting', 'offline']),
  lastHeartbeatAt: z.string(),
  avatarUrl: z.string(),
  microphoneEnabled: z.boolean(),
  cameraEnabled: z.boolean(),
});
const messageSchema = z.object({
  id: z.string(), uid: z.string(), sender: z.string(), text: z.string(), createdAt: z.string(),
});
const reactionSchema = z.object({
  id: z.string(), uid: z.string(), sender: z.string(), kind: z.enum(['heart', 'clap', 'sparkle', 'thumbs-up']), createdAt: z.string(),
});
const roomResponseSchema = z.object({
  room: z.object({
    code: z.string(), name: z.string(), hostUid: z.string(), hostName: z.string(),
    status: z.enum(['waiting', 'live', 'ended']), hostMode: z.enum(['camera', 'screen']), createdAt: z.string(),
  }),
  participants: z.array(participantSchema),
  messages: z.array(messageSchema),
  reactions: z.array(reactionSchema),
});
const signalsResponseSchema = z.object({
  signals: z.array(z.object({
    id: z.string(), fromUid: z.string(), toUid: z.string(),
    type: z.enum(['offer', 'answer', 'candidate']), payload: z.record(z.unknown()), createdAt: z.string(),
  })),
});

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function currentAuthUser() {
  const auth = firebaseAuth();
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  if (!auth.currentUser) throw new Error('Sign-in could not be completed. Please try again.');
  return { auth, user: auth.currentUser };
}

async function responseFor(path: string, init: RequestInit = {}, authenticated = true): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (authenticated) {
    const { user } = await currentAuthUser();
    headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
  }
  const response = await fetch(`/api${path}`, { ...init, headers, cache: 'no-store' });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const errorMessage = typeof body === 'object' && body !== null && 'error' in body
      && typeof body.error === 'object' && body.error !== null && 'message' in body.error && typeof body.error.message === 'string'
      ? body.error.message
      : response.statusText || 'The request could not be completed.';
    throw new ApiError(response.status, errorMessage);
  }
  return response;
}

async function requestJson(path: string, init?: RequestInit, authenticated = true): Promise<unknown> {
  const response = await responseFor(path, init, authenticated);
  return response.json();
}

async function sendJson(path: string, body: unknown, method = 'POST'): Promise<void> {
  await responseFor(path, { method, body: JSON.stringify(body) });
}

function asAppUser(value: z.infer<typeof appUserSchema>): AppUser {
  return {
    uid: value.uid,
    displayName: value.displayName,
    ...(value.email ? { email: value.email } : {}),
    avatarUrl: value.avatarUrl ?? `https://i.pravatar.cc/96?u=${encodeURIComponent(value.uid)}`,
  };
}

async function fetchCurrentProfile(): Promise<AppUser> {
  const value = await requestJson('/auth/me');
  const parsed = z.object({ user: appUserSchema }).parse(value);
  return asAppUser(parsed.user);
}

async function signInFromAuthResponse(value: unknown): Promise<ApiSession> {
  const parsed = authResponseSchema.parse(value);
  const auth = firebaseAuth();
  await auth.authStateReady();
  const credential = await signInWithCustomToken(auth, parsed.customToken);
  const idToken = await credential.user.getIdToken();
  const user = await fetchCurrentProfile();
  return { user, idToken };
}

async function fetchRoom(code: string): Promise<LiveRoom> {
  const value = await requestJson(`/rooms/${encodeURIComponent(code)}`);
  const parsed = roomResponseSchema.parse(value);
  return { ...parsed.room, participants: parsed.participants, messages: parsed.messages, reactions: parsed.reactions };
}

export const liveClient: ApiClient = {
  async getCurrentUser() {
    try {
      await currentAuthUser();
      return await fetchCurrentProfile();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
  async createAccount(input: CreateAccountInput) {
    const value = await requestJson('/auth/register', { method: 'POST', body: JSON.stringify(input) }, false);
    return signInFromAuthResponse(value);
  },
  async login(credentials: AuthCredentials) {
    const value = await requestJson('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }, false);
    return signInFromAuthResponse(value);
  },
  async logout() {
    await signOut(firebaseAuth());
  },
  async createRoom(input: CreateRoomInput) {
    const value = await requestJson('/rooms', { method: 'POST', body: JSON.stringify(input) });
    const parsed = z.object({ code: z.string() }).parse(value);
    return fetchRoom(parsed.code);
  },
  async joinRoom(input: JoinRoomInput) {
    await sendJson(`/rooms/${encodeURIComponent(input.code)}/join`, { participantName: input.participantName });
    return fetchRoom(input.code);
  },
  getRoom: fetchRoom,
  async sendMessage(code: string, input: SendMessageInput): Promise<ChatMessage> {
    const value = await requestJson(`/rooms/${encodeURIComponent(code)}/messages`, { method: 'POST', body: JSON.stringify(input) });
    return messageSchema.parse(value);
  },
  async sendReaction(code: string, input: SendReactionInput): Promise<RoomReaction> {
    const value = await requestJson(`/rooms/${encodeURIComponent(code)}/reactions`, { method: 'POST', body: JSON.stringify(input) });
    return reactionSchema.parse(value);
  },
  async heartbeat(code: string, state: Participant['state']) {
    await sendJson(`/rooms/${encodeURIComponent(code)}/presence`, { state });
  },
  async leaveRoom(code: string) {
    await responseFor(`/rooms/${encodeURIComponent(code)}/leave`, { method: 'POST' });
  },
  async updateParticipant(code: string, changes: Partial<Pick<Participant, 'microphoneEnabled' | 'cameraEnabled' | 'state'>>) {
    const { user } = await currentAuthUser();
    await sendJson(`/rooms/${encodeURIComponent(code)}/participants/${encodeURIComponent(user.uid)}`, changes, 'PATCH');
  },
  async endRoom(code: string) {
    await responseFor(`/rooms/${encodeURIComponent(code)}/end`, { method: 'POST' });
  },
  async getSignals(code: string, since: string | null): Promise<SignalEnvelope[]> {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';
    const value = await requestJson(`/rooms/${encodeURIComponent(code)}/signals${query}`);
    return signalsResponseSchema.parse(value).signals;
  },
  async sendSignal(code: string, signal: Omit<SignalEnvelope, 'id' | 'fromUid' | 'createdAt'>) {
    await sendJson(`/rooms/${encodeURIComponent(code)}/signals`, signal);
  },
};
