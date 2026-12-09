'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Field, Input, Text, Title2 } from '@fluentui/react-components';
import { ArrowLeftRegular, ArrowRightRegular, ShieldCheckmarkRegular } from '@fluentui/react-icons';
import { api } from '@/lib/api';
import { useAppContext } from './providers';
import { SiteHeader } from './site-header';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const { setUser } = useAppContext();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const session = registering
        ? await api.createAccount({ displayName: name.trim(), email: email.trim(), password })
        : await api.login({ email: email.trim(), password });
      setUser(session.user);
      router.push('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not complete that request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-shell auth-shell">
      <SiteHeader back />
      <main className="auth-main">
        <Card className="auth-card" appearance="filled-alternative">
          <Link className="auth-back" href="/"><ArrowLeftRegular /> Back to room setup</Link>
          <div className="auth-mark"><ShieldCheckmarkRegular /></div>
          <div className="section-kicker">YOUR SYNOVIO LIVE ACCOUNT</div>
          <Title2>{registering ? 'Create your account' : 'Welcome back'}</Title2>
          <Text className="muted-copy">{registering ? 'Keep your room identity and live conversations close.' : 'Sign in to pick up where your team left off.'}</Text>
          {error && <div className="inline-alert" role="alert">{error}</div>}
          <form className="auth-form" onSubmit={submit}>
            {registering && <Field label="Your name" required><Input value={name} onChange={(_, data) => setName(data.value)} autoComplete="name" minLength={2} /></Field>}
            <Field label="Email address" required><Input type="email" value={email} onChange={(_, data) => setEmail(data.value)} autoComplete="email" /></Field>
            <Field label="Password" required hint="At least 8 characters."><Input type="password" value={password} onChange={(_, data) => setPassword(data.value)} autoComplete={registering ? 'new-password' : 'current-password'} minLength={8} /></Field>
            <Button appearance="primary" type="submit" icon={<ArrowRightRegular />} iconPosition="after" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create your SynovioLive account' : 'Sign in to SynovioLive'}</Button>
          </form>
          <Text className="auth-switch">{registering ? 'Already have an account?' : 'New to SynovioLive?'} <Link href={registering ? '/login' : '/create-account'}>{registering ? 'Sign in' : 'Create account'}</Link></Text>
        </Card>
      </main>
    </div>
  );
}
