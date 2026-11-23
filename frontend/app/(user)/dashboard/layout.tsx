'use client';

import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {ClipboardList, Home, LogOut, PawPrint, UserRound, IdCard} from 'lucide-react';
import {useLogout} from '@/lib/hooks/auth/useLogout';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {NekoLogo} from '@/components/neko/Logo';
import {cn} from '@/lib/utils';

const TABS = [
  {label: 'Home', tab: null, icon: Home},
  {label: 'Profile', tab: 'profile', icon: IdCard},
  {label: 'Applications', tab: 'applications', icon: ClipboardList, short: 'Apps'},
  {label: 'My account', tab: 'account', icon: UserRound, short: 'Me'}
] as const;

const hrefFor = (tab: string | null) => (tab ? `/dashboard?tab=${tab}` : '/dashboard');

type DashboardLayoutProps = {
  children: React.ReactNode;
  profile?: React.ReactNode;
  applications?: React.ReactNode;
  account?: React.ReactNode;
};

/** Pet Guardian dashboard */
export default function DashboardLayout({children, profile, applications, account}: DashboardLayoutProps) {
  const tab = useSearchParams().get('tab');
  const router = useRouter();
  const logoutMutation = useLogout();
  const {data: me} = useMeQuery();

  const slotByTab: Record<string, React.ReactNode | undefined> = {profile, applications, account};
  const content = tab && slotByTab[tab] ? slotByTab[tab] : children;
  const isActive = (itemTab: string | null) => (itemTab === null ? !tab || !slotByTab[tab] : tab === itemTab);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/sign-in');
  };

  return (
    <div className="flex min-h-screen bg-paper font-body text-ink">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink/10 bg-cream md:flex">
        <div className="px-6 pt-6 pb-5">
          <Link href="/" aria-label="Neko home">
            <NekoLogo />
          </Link>
        </div>
        {me ? (
          <div className="mx-4 mb-4 rounded-lg bg-paper px-3.5 py-3">
            <p className="truncate text-[15px] font-semibold">
              {me.user.firstName} {me.user.lastName}
            </p>
            <p className="text-[13px] text-ink-soft">Pet Guardian</p>
          </div>
        ) : null}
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
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors',
                  active
                    ? 'bg-paper font-semibold text-ink shadow-[0_1px_2px_rgba(42,36,32,0.08)]'
                    : 'text-ink-soft hover:bg-paper/60 hover:text-ink'
                )}
              >
                <Icon size={18} className={cn('shrink-0', active && 'text-ember')} />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/#animals"
            className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] text-ink-soft hover:bg-paper/60 hover:text-ink"
          >
            <PawPrint size={18} className="shrink-0" />
            Meet the animals
          </Link>
        </nav>
        <div className="border-t border-ink/10 px-3 py-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft hover:bg-paper/60 hover:text-ink disabled:opacity-50"
          >
            <LogOut size={16} className="shrink-0" />
            {logoutMutation.isPending ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-ink/10 bg-cream px-5 py-3 md:hidden">
          <Link href="/" aria-label="Neko home">
            <NekoLogo />
          </Link>
          <button type="button" onClick={handleLogout} disabled={logoutMutation.isPending} className="text-[14px] text-ink-soft">
            Log out
          </button>
        </header>
        <main className="flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-12">
          <div className="mx-auto max-w-5xl">{content}</div>
        </main>
      </div>

      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-ink/10 bg-cream px-2 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] md:hidden"
      >
        {TABS.map(item => {
          const Icon = item.icon;
          const active = isActive(item.tab);
          return (
            <Link
              key={item.label}
              href={hrefFor(item.tab)}
              aria-current={active ? 'page' : undefined}
              className={cn('flex min-w-16 flex-col items-center gap-1 px-2 py-1 text-[11px]', active ? 'font-semibold text-ember' : 'text-ink-soft')}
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
