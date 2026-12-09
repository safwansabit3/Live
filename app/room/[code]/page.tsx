import { RoomClient } from '@/components/room-client';

export default function RoomPage({ params }: { params: { code: string } }) {
  return <RoomClient code={params.code.toUpperCase()} />;
}
