'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Avatar, AvatarGroup, AvatarGroupItem, Badge, Button, Card, CardHeader, Divider, Field, Input, MessageBar, MessageBarBody, MessageBarTitle, Skeleton, SkeletonItem, Spinner, Text, Title1,
} from '@fluentui/react-components';
import {
  AddRegular, ArrowRightRegular, ChevronRightRegular, ClockRegular, LinkRegular, PeopleTeamRegular, ShareScreenStartRegular, SparkleRegular, VideoRegular,
} from '@fluentui/react-icons';
import { api } from '@/lib/api';
import type { HostMode, LiveRoom } from '@/lib/contracts/types';
import { SiteHeader } from './site-header';

export function Lobby() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [roomName, setRoomName] = useState('Design Critique');
  const [participantName, setParticipantName] = useState('Maya Chen');
  const [roomCode, setRoomCode] = useState('SYNOVIO-482');
  const hostMode: HostMode = 'screen';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recentRoom, setRecentRoom] = useState<LiveRoom | null>(null);
  const [recentState, setRecentState] = useState<'loading' | 'error' | 'empty' | 'data'>('loading');
  const [recentError, setRecentError] = useState('');

  async function createRoom() {
    setError(null);
    if (roomName.trim().length < 2 || participantName.trim().length < 2) {
      setError('Add a room name and your name to start your broadcast.');
      return;
    }
    setBusy(true);
    try {
      const room = await api.createRoom({ name: roomName.trim(), participantName: participantName.trim(), hostMode });
      router.push(`/room/${room.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create your room. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom(codeToJoin = roomCode) {
    setError(null);
    if (!codeToJoin.trim() || participantName.trim().length < 2) {
      setError('Enter your name and a room code to join.');
      return;
    }
    setBusy(true);
    try {
      const room = await api.joinRoom({ code: codeToJoin.trim().toUpperCase(), participantName: participantName.trim() });
      router.push(`/room/${room.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That room could not be found. Check the code.');
    } finally {
      setBusy(false);
    }
  }

  function focusJoin() {
    document.getElementById('room-code')?.focus();
  }

  const loadRecentRoom = useCallback(async () => {
    setRecentState('loading');
    setRecentError('');
    try {
      const loaded = await api.getRoom('SYNOVIO-482');
      setRecentRoom(loaded);
      setRecentState(loaded.participants.length ? 'data' : 'empty');
    } catch (cause) {
      setRecentError(cause instanceof Error ? cause.message : 'Room updates could not be loaded.');
      setRecentState('error');
    }
  }, []);

  useEffect(() => {
    void loadRecentRoom();
  }, [loadRecentRoom]);

  return (
    <div className="page-shell">
      <SiteHeader />
      <main className="lobby-main">
        <motion.section className="hero-panel" initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
          <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none">
            <defs>
              <radialGradient id="glowA" cx="0%" cy="0%" r="80%"><stop offset="0%" stopColor="var(--brand-accent)" stopOpacity=".55" /><stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" /></radialGradient>
              <radialGradient id="glowB" cx="100%" cy="100%" r="80%"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity=".65" /><stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" /></radialGradient>
            </defs>
            <rect width="800" height="400" fill="url(#glowA)" /><rect width="800" height="400" fill="url(#glowB)" />
          </svg>
          <div className="hero-content">
            <div className="eyebrow"><span /> LIVE ROOM SETUP</div>
            <Title1 className="hero-title">Bring your team into the room.</Title1>
            <Text className="hero-subtitle">Create a broadcast or join an active Design Critique room. Clear video, real conversation, no extra installs.</Text>
            <div className="hero-actions">
              <Button appearance="primary" icon={<AddRegular />} onClick={createRoom} disabled={busy}>Create live room</Button>
              <Button appearance="subtle" icon={<LinkRegular />} onClick={focusJoin}>Join with code</Button>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-orbit hero-orbit--one" /><div className="hero-orbit hero-orbit--two" />
            <div className="hero-video-card"><div className="hero-video-card__top"><span className="live-pill"><i /> LIVE</span><span className="hero-video-card__time">32:08</span></div><div className="hero-video-card__portrait"><Avatar name="Maya Chen" image={{ src: 'https://i.pravatar.cc/240?u=maya-chen' }} size={96} /></div><div className="hero-video-card__caption"><strong>Maya Chen</strong><span>Design Critique · 4 in room</span></div><div className="hero-video-card__controls"><span><ShareScreenStartRegular /></span><span className="hero-video-card__live"><VideoRegular /></span></div></div>
            <div className="floating-note"><SparkleRegular /><span>Crystal-clear, browser-native video</span></div>
          </div>
        </motion.section>

        {error && <div className="inline-alert" role="alert"><span>{error}</span><Button appearance="subtle" onClick={() => setError(null)}>Dismiss</Button></div>}

        <section className="setup-section" aria-labelledby="setup-title">
          <div className="section-heading"><div><div className="section-kicker">YOUR NEXT CONVERSATION</div><h2 id="setup-title">Set up your room</h2><p>Start a new broadcast or drop into a room that’s already live.</p></div><Badge appearance="outline" color="informative" icon={<PeopleTeamRegular />}>One host · many viewers</Badge></div>
          <div className="setup-grid">
            <Card className="setup-card create-card" appearance="filled-alternative">
              <CardHeader image={<div className="card-icon card-icon--brand"><VideoRegular /></div>} header={<Text weight="semibold">Start a live room</Text>} description={<Text>Set the room details. You can invite viewers as soon as you’re live.</Text>} />
              <div className="form-grid">
                <Field label="Room name" required>
                  <Input value={roomName} onChange={(_, data) => setRoomName(data.value)} placeholder="e.g. Product walkthrough" />
                </Field>
                <Field label="Your name" required>
                  <Input value={participantName} onChange={(_, data) => setParticipantName(data.value)} placeholder="How viewers will see you" />
                </Field>
                <div className="form-note"><span className="secure-check"><ShareScreenStartRegular /></span><span>Choose a screen or window when you start broadcasting.</span></div>
                <Button appearance="primary" icon={<ArrowRightRegular />} iconPosition="after" onClick={createRoom} disabled={busy}>{busy ? 'Creating room…' : 'Create your room'}</Button>
              </div>
            </Card>

            <div className="join-stack">
              <Card className="join-card" appearance="outline">
                <div className="join-card__heading"><span className="card-icon card-icon--warm"><LinkRegular /></span><div><Text weight="semibold">Joining a room?</Text><Text className="muted-copy">Enter the invite code from your host.</Text></div></div>
                <Field label="Room code" validationState={roomCode.length > 0 && !/^SYNOVIO-[A-Z0-9]{3,8}$/i.test(roomCode) ? 'error' : 'warning'} validationMessage={roomCode.length > 0 ? 'Use the code shared by your host, like SYNOVIO-482.' : undefined}>
                  <Input id="room-code" value={roomCode} onChange={(_, data) => setRoomCode(data.value.toUpperCase())} placeholder="SYNOVIO-482" contentBefore={<LinkRegular />} />
                </Field>
                <Button appearance="secondary" icon={<ArrowRightRegular />} iconPosition="after" onClick={() => void joinRoom()} disabled={busy}>Join Design Critique</Button>
              </Card>
              {recentState === 'loading' && <Card className="recent-card recent-state-card" appearance="filled-alternative"><Spinner size="tiny" /><div><Text weight="semibold">Finding your room…</Text><Text className="muted-copy">Looking up SYNOVIO-482</Text></div><Skeleton><SkeletonItem size={16} /><SkeletonItem size={12} /></Skeleton></Card>}
              {recentState === 'error' && <MessageBar intent="error"><MessageBarBody><MessageBarTitle>Room lookup interrupted</MessageBarTitle>{recentError}</MessageBarBody><Button appearance="subtle" onClick={() => void loadRecentRoom()}>Retry</Button></MessageBar>}
              {recentState === 'empty' && <Card className="recent-card recent-empty-card" appearance="filled-alternative"><div className="empty-illustration"><ClockRegular /></div><Text weight="semibold">No recent rooms</Text><Text className="muted-copy">Room history appears here after you create or join a broadcast.</Text><Button appearance="primary" icon={<AddRegular />} onClick={createRoom}>Create your first room</Button></Card>}
              {recentState === 'data' && recentRoom && <Card className="recent-card" appearance="filled-alternative">
                <div className="recent-card__top"><div className="recent-label"><ClockRegular /><Text weight="semibold">A room to revisit</Text></div><Badge appearance="tint" color="success">LIVE NOW</Badge></div>
                <div className="recent-room"><div className="recent-room__details"><h3>{recentRoom.name}</h3><span><span className="live-dot" /> {recentRoom.code} · {recentRoom.participants.length} participants</span></div><AvatarGroup size={28}>
                  {recentRoom.participants.slice(0, 4).map((person) => <AvatarGroupItem key={person.uid}><Avatar name={person.name} image={{ src: person.avatarUrl }} size={28} /></AvatarGroupItem>)}
                </AvatarGroup></div>
                <Divider />
                <Button appearance="subtle" className="recent-open" onClick={() => { setRoomCode(recentRoom.code); void joinRoom(recentRoom.code); }}>Open room <ChevronRightRegular /></Button>
              </Card>}
              <div className="privacy-note"><span className="privacy-orb"><SparkleRegular /></span><span><strong>Made for focus.</strong> SynovioLive uses encrypted, peer-to-peer video. Your room stays yours.</span></div>
            </div>
          </div>
        </section>

        <section className="trust-row" aria-label="SynovioLive room capabilities">
          <div><span className="trust-icon"><VideoRegular /></span><span><strong>Browser-native video</strong><small>No download required</small></span></div>
          <div><span className="trust-icon"><PeopleTeamRegular /></span><span><strong>Made for a group</strong><small>One host, everyone welcome</small></span></div>
          <div><span className="trust-icon"><ShareScreenStartRegular /></span><span><strong>You’re in control</strong><small>Choose what you share</small></span></div>
        </section>
        <footer className="site-footer"><span>SynovioLive · Live room setup</span><span>Thoughtful rooms for better conversations</span></footer>
      </main>
    </div>
  );
}
