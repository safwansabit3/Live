'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Avatar, Badge, Button, Card, CardHeader, Divider, MessageBar, MessageBarBody, MessageBarTitle, Skeleton, SkeletonItem, Spinner, Text, Title2,
} from '@fluentui/react-components';
import {
  ArrowExportRegular, ArrowLeftRegular, ArrowExitRegular, ChatRegular, CheckmarkRegular, HeartRegular, PeopleRegular, ShareScreenStartRegular, SparkleRegular, ThumbLikeRegular, VideoOffRegular,
} from '@fluentui/react-icons';
import { api } from '@/lib/api';
import type { ChatMessage, LiveRoom, Participant, ReactionKind, RoomReaction } from '@/lib/contracts/types';
import { SiteHeader } from './site-header';
import { useAppContext } from './providers';

const iceServers: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export function RoomClient({ code }: { code: string }) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { user } = useAppContext();
  const [room, setRoom] = useState<LiveRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatText, setChatText] = useState('');
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toastReaction, setToastReaction] = useState<ReactionKind | null>(null);
  const [remoteReady, setRemoteReady] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const localStream = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const processedSignals = useRef(new Set<string>());
  const pendingCandidates = useRef(new Map<string, RTCIceCandidateInit[]>());
  const chatEnd = useRef<HTMLDivElement>(null);
  const isHost = Boolean(room && user && room.hostUid === user.uid);
  const myParticipant = room?.participants.find((participant) => participant.uid === user?.uid);
  const participantCount = room?.participants.filter((participant) => participant.state !== 'offline').length ?? 0;

  const refreshRoom = useCallback(async () => {
    try {
      const nextRoom = await api.getRoom(code);
      setRoom(nextRoom);
      setError(null);
      setLoading(false);
      return nextRoom;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Participant updates are reconnecting.');
      setLoading(false);
      return null;
    }
  }, [code]);

  useEffect(() => { void refreshRoom(); }, [refreshRoom]);

  useEffect(() => {
    if (!room || room.status === 'ended') return;
    const refresh = window.setInterval(() => { void refreshRoom(); }, 3200);
    const heartbeat = window.setInterval(() => { void api.heartbeat(code, isHost && streaming ? 'live' : 'watching').catch(() => undefined); }, 9000);
    return () => { window.clearInterval(refresh); window.clearInterval(heartbeat); };
  }, [code, isHost, room, refreshRoom, streaming]);

  const closePeers = useCallback(() => {
    peers.current.forEach((peer) => peer.close());
    peers.current.clear();
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
  }, []);

  useEffect(() => () => closePeers(), [closePeers]);

  const sendPeerSignal = useCallback((targetUid: string, type: 'offer' | 'answer' | 'candidate', payload: Record<string, unknown>) => {
    void api.sendSignal(code, { toUid: targetUid, type, payload });
  }, [code]);

  const createHostPeer = useCallback(async (viewer: Participant) => {
    if (!localStream.current || peers.current.has(viewer.uid)) return;
    const peer = new RTCPeerConnection(iceServers);
    peers.current.set(viewer.uid, peer);
    localStream.current.getTracks().forEach((track) => peer.addTrack(track, localStream.current as MediaStream));
    peer.onicecandidate = (event) => {
      if (event.candidate) sendPeerSignal(viewer.uid, 'candidate', event.candidate.toJSON() as unknown as Record<string, unknown>);
    };
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    sendPeerSignal(viewer.uid, 'offer', { type: offer.type, sdp: offer.sdp });
  }, [sendPeerSignal]);

  useEffect(() => {
    if (!isHost || !streaming || !room) return;
    room.participants.filter((participant) => participant.role === 'viewer' && participant.state !== 'offline').forEach((viewer) => { void createHostPeer(viewer); });
  }, [createHostPeer, isHost, room, streaming]);

  useEffect(() => {
    if (!room || !user || room.status === 'ended') return;
    let active = true;
    const pollSignals = async () => {
      try {
        const signals = await api.getSignals(code, null);
        for (const signal of signals) {
          if (!active || processedSignals.current.has(signal.id)) continue;
          processedSignals.current.add(signal.id);
          if (signal.type === 'offer' && !isHost) {
            let peer = peers.current.get(signal.fromUid);
            if (!peer) {
              peer = new RTCPeerConnection(iceServers);
              peers.current.set(signal.fromUid, peer);
              peer.ontrack = (event) => {
                if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0];
                setRemoteReady(true);
              };
              peer.onicecandidate = (event) => {
                if (event.candidate) sendPeerSignal(signal.fromUid, 'candidate', event.candidate.toJSON() as unknown as Record<string, unknown>);
              };
            }
            await peer.setRemoteDescription(signal.payload as unknown as RTCSessionDescriptionInit);
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            sendPeerSignal(signal.fromUid, 'answer', { type: answer.type, sdp: answer.sdp });
            const pending = pendingCandidates.current.get(signal.fromUid) ?? [];
            for (const candidate of pending) await peer.addIceCandidate(candidate).catch(() => undefined);
            pendingCandidates.current.delete(signal.fromUid);
          } else if (signal.type === 'answer' && isHost) {
            const peer = peers.current.get(signal.fromUid);
            if (peer && !peer.remoteDescription) {
              await peer.setRemoteDescription(signal.payload as unknown as RTCSessionDescriptionInit);
              const pending = pendingCandidates.current.get(signal.fromUid) ?? [];
              for (const candidate of pending) await peer.addIceCandidate(candidate).catch(() => undefined);
              pendingCandidates.current.delete(signal.fromUid);
            }
          } else if (signal.type === 'candidate') {
            const peer = peers.current.get(signal.fromUid);
            const candidate = signal.payload as RTCIceCandidateInit;
            if (peer?.remoteDescription) await peer.addIceCandidate(candidate).catch(() => undefined);
            else {
              const pending = pendingCandidates.current.get(signal.fromUid) ?? [];
              pending.push(candidate);
              pendingCandidates.current.set(signal.fromUid, pending);
            }
          }
        }
      } catch {
        // Retry on the next poll; transient signaling outages do not end the room.
      }
    };
    const poll = window.setInterval(() => { void pollSignals(); }, 1100);
    void pollSignals();
    return () => { active = false; window.clearInterval(poll); };
  }, [code, isHost, room, sendPeerSignal, user]);

  async function startBroadcast() {
    setBusy(true);
    setVideoUnavailable(false);
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const displayTrack = display.getVideoTracks()[0];
      if (!displayTrack) throw new Error('No screen was selected.');
      displayTrack.addEventListener('ended', () => { void stopScreenShare(); }, { once: true });
      localStream.current = display;
      if (localVideo.current) localVideo.current.srcObject = display;
      setScreenSharing(true);
      setStreaming(true);
      await api.updateParticipant(code, { state: 'live', cameraEnabled: false, microphoneEnabled: false });
      await refreshRoom();
    } catch (cause) {
      setVideoUnavailable(true);
      setError(cause instanceof Error ? cause.message : 'Screen sharing permission was unavailable.');
    } finally {
      setBusy(false);
    }
  }

  async function stopScreenShare() {
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    setScreenSharing(false);
    setStreaming(false);
    await api.updateParticipant(code, { state: 'waiting', cameraEnabled: false, microphoneEnabled: false });
  }

  async function toggleScreenShare() {
    if (screenSharing) {
      await stopScreenShare();
      return;
    }
    await startBroadcast();
  }

  async function sendChat(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText.trim();
    setChatText('');
    try {
      const message = await api.sendMessage(code, { text });
      setRoom((current) => current ? { ...current, messages: [...current.messages, message] } : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Message could not be sent.');
      setChatText(text);
    }
  }

  async function sendReaction(kind: ReactionKind) {
    try {
      const reaction = await api.sendReaction(code, { kind });
      setRoom((current) => current ? { ...current, reactions: [...current.reactions, reaction] } : current);
      setToastReaction(kind);
      window.setTimeout(() => setToastReaction(null), 1900);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Reaction could not be sent.');
    }
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function endBroadcast() {
    if (!window.confirm('End this broadcast for everyone in the room?')) return;
    closePeers();
    await api.endRoom(code);
    setStreaming(false);
    await refreshRoom();
  }

  async function leaveRoom() {
    if (streaming && isHost) { await endBroadcast(); return; }
    await api.leaveRoom(code);
    closePeers();
    router.push('/');
  }

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' }); }, [reducedMotion, room?.messages.length]);

  const visibleParticipants = useMemo(() => room?.participants.filter((participant) => participant.state !== 'offline') ?? [], [room?.participants]);

  if (loading) {
    return <div className="page-shell"><SiteHeader back /><main className="room-main"><Skeleton><SkeletonItem size={32} /><SkeletonItem size={64} /><SkeletonItem size={96} /></Skeleton><div className="room-loading-label"><Spinner size="tiny" /> Connecting to your room…</div></main></div>;
  }

  if (error && !room) {
    return <div className="page-shell"><SiteHeader back /><main className="room-main"><MessageBar intent="error"><MessageBarBody><MessageBarTitle>Could not join this room</MessageBarTitle>{error}</MessageBarBody></MessageBar><Button appearance="primary" onClick={() => void refreshRoom()}>Retry connection</Button><Link href="/">Back to lobby</Link></main></div>;
  }

  if (!room) return null;
  const streamEnded = room.status === 'ended';

  return (
    <div className="page-shell">
      <SiteHeader back />
      <nav className="room-nav"><Link href="/" className="room-nav__item"><ArrowLeftRegular /> Lobby</Link><span className="room-nav__item room-nav__item--active"><PeopleRegular /> Live room</span><div className="room-nav__spacer" /><Badge appearance="tint" color={streamEnded ? 'danger' : 'success'} icon={<span className="status-dot" />}>{streamEnded ? 'STREAM ENDED' : 'LIVE SESSION'}</Badge></nav>
      <main className="room-main">
        {error && <MessageBar intent="warning" className="room-banner"><MessageBarBody><MessageBarTitle>Connection interrupted</MessageBarTitle>{error}</MessageBarBody><Button appearance="subtle" onClick={() => void refreshRoom()}>Retry connection</Button></MessageBar>}
        <section className="room-title-row">
          <div><div className="section-kicker">SYNOVIO LIVE ROOM <span className="room-code-chip">{room.code}</span></div><Title2>{room.name}</Title2><Text className="room-subtitle">{participantCount} participants · {streamEnded ? 'Broadcast ended' : 'Presence heartbeat active'}</Text></div>
          <div className="room-title-actions"><Button appearance="secondary" icon={copied ? <CheckmarkRegular /> : <ArrowExportRegular />} onClick={copyInvite}>{copied ? 'Invite link copied' : 'Copy invite link'}</Button><Button appearance="primary" icon={<PeopleRegular />} onClick={copyInvite}>Invite viewers</Button></div>
        </section>

        {visibleParticipants.length === 0 && !streamEnded ? <Card className="room-empty" appearance="filled-alternative"><PeopleRegular /><Title2>Waiting for your first guest</Title2><Text>Share the room code or invite link. Your viewers will appear here as soon as they join.</Text><Button appearance="primary" onClick={copyInvite}>Copy room invite</Button></Card> : null}

        {streamEnded && <Card className="stream-ended-card" appearance="filled-alternative"><VideoOffRegular /><Title2>This broadcast has ended</Title2><Text>You can still review the conversation, or return to the lobby to start a new room.</Text><Button appearance="primary" onClick={() => router.push('/')}>Create another live room</Button></Card>}

        {!streamEnded && <div className="room-workspace">
          <section className="stage-column" aria-label="Live video stage">
            <Card className="stage-card" appearance="filled-alternative">
              <div className="stage-topline"><div className="stage-live"><span className="live-dot" /> {streaming ? 'YOU’RE LIVE' : room.status === 'live' ? 'LIVE BROADCAST' : 'WAITING FOR HOST'}</div><span className="stage-code">{room.code}</span></div>
              <div className={`video-stage ${isHost && streaming ? 'video-stage--local' : ''}`}>
                {isHost ? <video ref={localVideo} className="video-feed" autoPlay muted playsInline /> : <video ref={remoteVideo} className="video-feed" autoPlay playsInline />}
                {(!streaming || !isHost) && !remoteReady && <div className="stage-placeholder">
                  <div className="stage-glow" />
                  <Avatar name={room.hostName} image={{ src: room.participants.find((participant) => participant.role === 'host')?.avatarUrl ?? 'https://i.pravatar.cc/240?u=maya-chen' }} size={96} />
                  <Text weight="semibold">{room.hostName}</Text>
                  <Text className="muted-copy">{isHost ? 'Share your screen to start the live broadcast.' : 'The host is getting their broadcast ready. You’ll join automatically.'}</Text>
                  {isHost && <Button appearance="primary" icon={<ShareScreenStartRegular />} onClick={startBroadcast} disabled={busy}>{busy ? 'Waiting for screen selection…' : 'Start live broadcast'}</Button>
                  }
                  {!isHost && <div className="waiting-indicator"><Spinner size="tiny" /> Waiting for host</div>}
                  {videoUnavailable && <Text className="inline-error">Allow screen sharing in your browser to start.</Text>}
                </div>}
                <div className="video-caption"><Avatar name={isHost ? myParticipant?.name : room.hostName} image={{ src: isHost ? myParticipant?.avatarUrl : room.participants.find((participant) => participant.role === 'host')?.avatarUrl }} size={32} /><span><strong>{isHost ? myParticipant?.name : room.hostName}</strong><small>{isHost ? 'Host · You' : 'Host · Live screen broadcast'}</small></span><Badge appearance="tint" color="success">{streaming || remoteReady ? 'LIVE' : 'WAITING'}</Badge></div>
                {toastReaction && <motion.div className="reaction-float" initial={{ opacity: 0, y: 16, scale: .7 }} animate={{ opacity: 1, y: -12, scale: 1 }} exit={{ opacity: 0 }}><ReactionIcon kind={toastReaction} /></motion.div>}
              </div>
              <div className="stage-toolbar">
                {isHost && <>
                  <Button appearance={screenSharing ? 'primary' : 'secondary'} icon={<ShareScreenStartRegular />} onClick={() => void toggleScreenShare()}>{screenSharing ? 'Stop sharing' : 'Share screen'}</Button>
                </>}
                <div className="toolbar-spacer" />
                <Button appearance="subtle" icon={<HeartRegular />} onClick={() => void sendReaction('heart')} aria-label="Send a heart reaction" />
                <Button appearance="subtle" icon={<ThumbLikeRegular />} onClick={() => void sendReaction('clap')} aria-label="Send applause" />
                <Button appearance="subtle" icon={<SparkleRegular />} onClick={() => void sendReaction('sparkle')} aria-label="Send a sparkle reaction" />
                {isHost && <Button appearance="primary" className="end-broadcast" onClick={endBroadcast}>End broadcast</Button>}
              </div>
            </Card>

            <div className="section-heading compact-heading"><div><div className="section-kicker">IN THE ROOM</div><h2>Participants</h2></div><Badge appearance="outline" icon={<PeopleRegular />}>{visibleParticipants.length} here</Badge></div>
            <div className="participant-grid">
              {visibleParticipants.map((participant) => <ParticipantCard key={participant.uid} participant={participant} currentUid={user?.uid ?? ''} />)}
            </div>
          </section>

          <aside className="chat-column" aria-label="Room chat">
            <Card className="chat-card" appearance="filled-alternative">
              <CardHeader image={<div className="chat-heading-icon"><ChatRegular /></div>} header={<Text weight="semibold">Room chat</Text>} description={<Text>{room.messages.length} messages · visible to everyone</Text>} />
              <Divider />
              <div className="chat-stream" role="log" aria-live="polite">
                {room.messages.length === 0 ? <div className="chat-empty"><div className="empty-illustration"><ChatRegular /></div><Text weight="semibold">Start the conversation</Text><Text className="muted-copy">Messages you send will show up here.</Text></div> : room.messages.map((message) => <MessageBubble key={message.id} message={message} mine={message.uid === user?.uid} />)}
                <div ref={chatEnd} />
              </div>
              <form className="chat-compose" onSubmit={sendChat}><input aria-label="Write a message" placeholder="Share a thought…" value={chatText} onChange={(event) => setChatText(event.target.value)} maxLength={1000} /><Button appearance="primary" type="submit" icon={<ArrowExportRegular />} disabled={!chatText.trim()} aria-label="Send message" /></form>
              <div className="chat-footnote">Be kind. This room is a shared space.</div>
            </Card>
            <Card className="reactions-card" appearance="outline"><div className="reactions-card__title"><HeartRegular /><Text weight="semibold">Room reactions</Text><span>{room.reactions.length}</span></div><div className="reaction-tray">{room.reactions.slice(-8).map((reaction) => <ReactionPill key={reaction.id} reaction={reaction} />)}{room.reactions.length === 0 && <Text className="muted-copy">No reactions yet — send the first one.</Text>}</div><Button appearance="subtle" icon={<HeartRegular />} onClick={() => void sendReaction('heart')}>Send a reaction</Button></Card>
          </aside>
        </div>}

        <div className="room-bottom-bar"><span><span className="privacy-orb"><SparkleRegular /></span> Your media is shared peer-to-peer with room participants.</span><Button appearance="subtle" icon={<ArrowExitRegular />} onClick={() => void leaveRoom()}>{isHost ? 'Leave room' : 'Leave room'}</Button></div>
        <footer className="site-footer"><span>SynovioLive · Room {room.code}</span><Link href="/">Back to Lobby</Link></footer>
      </main>
    </div>
  );
}

function ParticipantCard({ participant, currentUid }: { participant: Participant; currentUid: string }) {
  const isCurrent = participant.uid === currentUid;
  const stateLabel = participant.role === 'host' ? (participant.state === 'live' ? 'Live screen broadcast' : 'Host · waiting') : (participant.state === 'waiting' ? 'Waiting for host' : 'Watching');
  const ageSeconds = Math.max(0, Math.round((Date.now() - new Date(participant.lastHeartbeatAt).getTime()) / 1000));
  return <Card className="participant-card" appearance="outline"><Avatar name={participant.name} image={{ src: participant.avatarUrl }} size={40} /><div className="participant-card__identity"><Text weight="semibold">{participant.name}{isCurrent ? ' · You' : ''}</Text><Text className="muted-copy">{participant.role === 'host' ? 'Host' : 'Viewer'} · {stateLabel}</Text></div><Badge appearance="tint" color={participant.role === 'host' ? 'success' : 'informative'}>{participant.role === 'host' ? 'HOST' : `${ageSeconds}s ago`}</Badge></Card>;
}

function MessageBubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt));
  return <div className={`message-row ${mine ? 'message-row--mine' : ''}`}><Avatar name={message.sender} image={{ src: `https://i.pravatar.cc/72?u=${encodeURIComponent(message.uid)}` }} size={28} /><div className="message-bubble"><div className="message-meta"><strong>{mine ? 'You' : message.sender}</strong><time>{time}</time></div><p>{message.text}</p></div></div>;
}

function ReactionIcon({ kind }: { kind: ReactionKind }) {
  if (kind === 'clap') return <ThumbLikeRegular />;
  if (kind === 'sparkle') return <SparkleRegular />;
  return <HeartRegular />;
}

function ReactionPill({ reaction }: { reaction: RoomReaction }) {
  return <span className="reaction-pill"><ReactionIcon kind={reaction.kind} /><small>{reaction.sender}</small></span>;
}
