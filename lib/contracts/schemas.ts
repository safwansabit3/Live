import { z } from 'zod';

export const createRoomSchema = z.object({
  name: z.string().trim().min(2).max(80),
  participantName: z.string().trim().min(2).max(48),
  hostMode: z.enum(['camera', 'screen']),
});

export const joinRoomSchema = z.object({
  code: z.string().trim().min(4).max(16).transform((value) => value.toUpperCase()),
  participantName: z.string().trim().min(2).max(48),
});

export const createAccountSchema = z.object({
  displayName: z.string().trim().min(2).max(48),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export const sendMessageSchema = z.object({ text: z.string().trim().min(1).max(1000) });
export const sendReactionSchema = z.object({ kind: z.enum(['heart', 'clap', 'sparkle', 'thumbs-up']) });
export const signalSchema = z.object({
  toUid: z.string().min(1).max(128),
  type: z.enum(['offer', 'answer', 'candidate']),
  payload: z.record(z.unknown()),
});

export type CreateRoomRequest = z.infer<typeof createRoomSchema>;
export type JoinRoomRequest = z.infer<typeof joinRoomSchema>;
export type CreateAccountRequest = z.infer<typeof createAccountSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type SendMessageRequest = z.infer<typeof sendMessageSchema>;
export type SendReactionRequest = z.infer<typeof sendReactionSchema>;
