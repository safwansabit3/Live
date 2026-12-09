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

export interface ApiClient {
  getCurrentUser(): Promise<AppUser | null>;
  createAccount(input: CreateAccountInput): Promise<ApiSession>;
  login(credentials: AuthCredentials): Promise<ApiSession>;
  logout(): Promise<void>;
  createRoom(input: CreateRoomInput): Promise<LiveRoom>;
  joinRoom(input: JoinRoomInput): Promise<LiveRoom>;
  getRoom(code: string): Promise<LiveRoom>;
  sendMessage(code: string, input: SendMessageInput): Promise<ChatMessage>;
  sendReaction(code: string, input: SendReactionInput): Promise<RoomReaction>;
  heartbeat(code: string, state: Participant['state']): Promise<void>;
  leaveRoom(code: string): Promise<void>;
  updateParticipant(code: string, changes: Partial<Pick<Participant, 'microphoneEnabled' | 'cameraEnabled' | 'state'>>): Promise<void>;
  endRoom(code: string): Promise<void>;
  getSignals(code: string, since: string | null): Promise<SignalEnvelope[]>;
  sendSignal(code: string, signal: Omit<SignalEnvelope, 'id' | 'fromUid' | 'createdAt'>): Promise<void>;
}

export interface SignalEnvelope {
  id: string;
  fromUid: string;
  toUid: string;
  type: 'offer' | 'answer' | 'candidate';
  payload: Record<string, unknown>;
  createdAt: string;
}
