export type ParticipantRole = 'host' | 'viewer';
export type ParticipantState = 'live' | 'watching' | 'waiting' | 'offline';
export type RoomStatus = 'waiting' | 'live' | 'ended';
export type HostMode = 'camera' | 'screen';
export type ReactionKind = 'heart' | 'clap' | 'sparkle' | 'thumbs-up';

export interface AppUser {
  uid: string;
  displayName: string;
  email?: string;
  avatarUrl: string;
}

export interface Participant {
  id: string;
  uid: string;
  name: string;
  role: ParticipantRole;
  state: ParticipantState;
  lastHeartbeatAt: string;
  avatarUrl: string;
  microphoneEnabled: boolean;
  cameraEnabled: boolean;
}

export interface ChatMessage {
  id: string;
  uid: string;
  sender: string;
  text: string;
  createdAt: string;
}

export interface RoomReaction {
  id: string;
  uid: string;
  sender: string;
  kind: ReactionKind;
  createdAt: string;
}

export interface LiveRoom {
  code: string;
  name: string;
  hostUid: string;
  hostName: string;
  status: RoomStatus;
  hostMode: HostMode;
  createdAt: string;
  participants: Participant[];
  messages: ChatMessage[];
  reactions: RoomReaction[];
}

export interface CreateRoomInput {
  name: string;
  participantName: string;
  hostMode: HostMode;
}

export interface JoinRoomInput {
  code: string;
  participantName: string;
}

export interface SendMessageInput {
  text: string;
}

export interface SendReactionInput {
  kind: ReactionKind;
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INTERNAL_ERROR';

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown> | null;
  };
}

export interface ApiSession {
  user: AppUser;
  idToken?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface CreateAccountInput extends AuthCredentials {
  displayName: string;
}
