import Link from 'next/link';

export default function NotFound() {
  return <main className="not-found"><span className="not-found__code">404</span><h1>This room isn’t here.</h1><p>It may have ended, or the invite code may have changed.</p><Link className="not-found__link" href="/">Return to SynovioLive</Link></main>;
}
