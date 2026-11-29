'use client';

import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {ClipboardList, HandHeart, Home, LogOut, PawPrint, UserRound, IdCard} from 'lucide-react';
import {useLogout} from '@/lib/hooks/auth/useLogout';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {NekoLogo} from '@/components/neko/Logo';
import {Avatar} from '@/components/neko/Avatar';
import {cn} from '@/lib/utils';

const TABS = [
  {label: 'Home', tab: null, icon: Home},
  {label: 'Animals', tab: 'animals', icon: PawPrint},
  {label: 'Profile', tab: 'profile', icon: IdCard},
  {label: 'Applications', tab: 'applications', icon: ClipboardList, short: 'Apps'},
  {label: 'Donations', tab: 'donations', icon: HandHeart, short: 'Give'},
  {label: 'My account', tab: 'account', icon: UserRound, short: 'Me'}
] as const;

const hrefFor = (tab: string | null) => (tab ? `/dashboard?tab=${tab}` : '/dashboard');

type DashboardLayoutProps = {
  children: React.ReactNode;
  profile?: React.ReactNode;
  animals?: React.ReactNode;
  applications?: React.ReactNode;
  account?: React.ReactNode;
  donations?: React.ReactNode;
};

/** Pet Guardian dashboard */
export default function DashboardLayout({children, profile, animals, applications, account, donations}: DashboardLayoutProps) {
  const tab = useSearchParams().get('tab');
  const router = useRouter();
  const logoutMutation = useLogout();
  const {data: me} = useMeQuery();

  const slotByTab: Record<string, React.ReactNode | undefined> = {profile, animals, applications, account, donations};
  const content = tab && slotByTab[tab] ? slotByTab[tab] : children;
  const isActive = (itemTab: string | null) => (itemTab === null ? !tab || !slotByTab[tab] : tab === itemTab);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/sign-in');
  };

  return (
    <div className="neko-dash flex min-h-screen bg-paper text-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink/10 bg-white md:flex">
        <div className="px-6 pt-6 pb-5">
          <Link href="/dashboard" aria-label="Dashboard home">
            <NekoLogo />
          </Link>
        </div>
        <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-1 px-3">
          {TABS.map(item => {
            const Icon = item.icon;
            const active = isActive(item.tab);
            return (
              <Link
                key={item.label}
                href={hrefFor(item.tab)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors',
                  active
                    ? 'bg-cream font-medium text-ink'
                    : 'text-ink-soft hover:bg-cream/70 hover:text-ink'
                )}
              >
                <Icon size={18} strokeWidth={1.75} className={cn('shrink-0', active ? 'text-ink' : 'text-ink-muted')} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {me ? (
          <div className="mx-3 border-t border-ink/10 pt-3">
            <Link href="/dashboard?tab=account" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-cream/70">
              <Avatar user={me.user} className="size-9 text-[13px]" />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-medium">
                  {me.user.firstName} {me.user.lastName}
                </span>
                <span className="block truncate text-[13px] text-ink-muted">
                  {`${me.user.firstName} ${me.user.lastName}` === 'Pet Guardian' ? me.user.email : 'Pet Guardian'}
                </span>
              </span>
            </Link>
          </div>
        ) : null}
        <div className="px-3 pt-2 pb-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft hover:bg-cream/70 hover:text-ink disabled:opacity-50"
          >
            <LogOut size={16} className="shrink-0" />
            {logoutMutation.isPending ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-ink/10 bg-white px-5 py-3 md:hidden">
          <Link href="/dashboard" aria-label="Dashboard home">
            <NekoLogo />
          </Link>
          <button type="button" onClick={handleLogout} disabled={logoutMutation.isPending} className="text-[14px] text-ink-soft">
            Log out
          </button>
        </header>
        <main className="flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-12">
          <div className="max-w-[1280px]">{content}</div>
        </main>
      </div>

      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ink/10 bg-white px-2 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] md:hidden"
      >
        {TABS.map(item => {
          const Icon = item.icon;
          const active = isActive(item.tab);
          return (
            <Link
              key={item.label}
              href={hrefFor(item.tab)}
              aria-current={active ? 'page' : undefined}
              className={cn('flex flex-1 flex-col items-center gap-1 py-1 text-[11px]', active ? 'font-semibold text-ink' : 'text-ink-soft')}
            >
              <Icon size={20} />
              {'short' in item ? item.short : item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
