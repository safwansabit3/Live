'use client';

import Link from 'next/link';
import { Avatar, Button, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger, Toolbar, ToolbarButton, Tooltip } from '@fluentui/react-components';
import { ArrowLeftRegular, DarkThemeRegular, PersonRegular, SearchRegular, VideoRegular } from '@fluentui/react-icons';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAppContext } from './providers';

export function SiteHeader({ back = false }: { back?: boolean }) {
  const { user, setUser, themeMode, toggleTheme } = useAppContext();
  const router = useRouter();
  async function signOut() {
    await api.logout();
    setUser(null);
    router.push('/login');
  }
  return (
    <header className="site-header">
      <Toolbar className="site-toolbar" aria-label="SynovioLive navigation">
        {back ? <Link className="brand-mark" href="/" aria-label="Back to lobby"><ArrowLeftRegular /></Link> : <Link className="brand-mark" href="/" aria-label="SynovioLive home"><VideoRegular /></Link>}
        <Link className="brand-name" href="/">SynovioLive<span>.</span></Link>
        <div className="site-toolbar__spacer" />
        <div className="desktop-header-note"><span className="live-dot" /> A calmer way to gather live</div>
        <Tooltip content="Search rooms" relationship="label"><ToolbarButton aria-label="Search rooms" icon={<SearchRegular />} /></Tooltip>
        <Tooltip content={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} mode`} relationship="label">
          <ToolbarButton aria-label="Toggle theme" icon={<DarkThemeRegular />} onClick={toggleTheme} />
        </Tooltip>
        {user ? (
          <Menu>
            <MenuTrigger disableButtonEnhancement>
              <Button appearance="subtle" icon={<Avatar name={user.displayName} image={{ src: user.avatarUrl }} size={28} />} aria-label={`Account: ${user.displayName}`} />
            </MenuTrigger>
            <MenuPopover><MenuList>
              <MenuItem icon={<PersonRegular />} onClick={() => router.push('/create-account')}>Create account</MenuItem>
              <MenuItem onClick={() => void signOut()}>Sign out</MenuItem>
            </MenuList></MenuPopover>
          </Menu>
        ) : <Button appearance="subtle" as="a" href="/login">Sign in</Button>}
      </Toolbar>
    </header>
  );
}
