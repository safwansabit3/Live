import { describe, expect, it } from 'vitest';
import { createRoomSchema, joinRoomSchema, sendMessageSchema } from '../../lib/contracts/schemas';

describe('live room request contracts', () => {
  it('accepts a room setup with bounded names', () => {
    expect(createRoomSchema.parse({ name: 'Design Critique', participantName: 'Maya Chen', hostMode: 'camera' }).hostMode).toBe('camera');
  });

  it('normalizes room codes for joining', () => {
    expect(joinRoomSchema.parse({ code: 'relay-482', participantName: 'Jordan Lee' }).code).toBe('RELAY-482');
  });

  it('rejects empty or oversized messages', () => {
    expect(sendMessageSchema.safeParse({ text: '   ' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ text: 'x'.repeat(1001) }).success).toBe(false);
  });
});
