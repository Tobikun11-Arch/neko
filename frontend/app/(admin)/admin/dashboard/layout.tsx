'use client';

import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {BarChart3, ClipboardList, History, IdCard, LayoutDashboard, LogOut, PawPrint, UserRound, Users} from 'lucide-react';
import {useLogout} from '@/lib/hooks/auth/useLogout';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import type {MeUser} from '@/lib/api/authApi';
import {canUse} from '@/lib/auth/permissions';
import {NekoLogo} from '@/components/neko/Logo';
import {cn} from '@/lib/utils';

type Tab = {
  label: string;
  tab: string | null;
  icon: typeof Users;
  /** Who sees the tab (everyone when omitted). The backend enforces the same rules. */
  visible?: (user: MeUser) => boolean;
  /** Short label for the mobile bottom bar */
  short?: string;
};

const isSuperAdmin = (u: MeUser) => u.role === 'super_admin';

const TABS: Tab[] = [
  {label: 'Overview', tab: null, icon: LayoutDashboard, short: 'Home'},
  {label: 'Animals', tab: 'animals', icon: PawPrint, visible: u => canUse(u, 'rescue') || canUse(u, 'veterinary')},
  {label: 'Verification', tab: 'guardians', icon: IdCard, short: 'Verify', visible: u => canUse(u, 'adoption')},
  {label: 'Applications', tab: 'applications', icon: ClipboardList, short: 'Apps', visible: u => canUse(u, 'adoption')},
  {label: 'Reports', tab: 'reports', icon: BarChart3, visible: u => canUse(u, 'admin')},
  {label: 'Accounts', tab: 'accounts', icon: Users, visible: isSuperAdmin},
  {label: 'Activity log', tab: 'activity', icon: History, short: 'Activity', visible: isSuperAdmin},
  {label: 'My account', tab: 'profile', icon: UserRound, short: 'Me'}
];

const hrefFor = (tab: string | null) => (tab ? `/admin/dashboard?tab=${tab}` : '/admin/dashboard');

type AdminDashboardLayoutProps = {
  children: React.ReactNode;
  profile?: React.ReactNode;
  accounts?: React.ReactNode;
  activity?: React.ReactNode;
  animals?: React.ReactNode;
  guardians?: React.ReactNode;
  applications?: React.ReactNode;
  reports?: React.ReactNode;
};

export default function AdminDashboardLayout({
  children,
  profile,
  accounts,
  activity,
  animals,
  guardians,
  applications,
  reports
}: AdminDashboardLayoutProps) {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const router = useRouter();
  const logoutMutation = useLogout();
  const {data: me} = useMeQuery();
  const user = me?.user;

  const visibleTabs = TABS.filter(item => !item.visible || (user && item.visible(user)));
  const allowed = new Set(visibleTabs.map(t => t.tab));

  // the backend rejects anything a role can't do; this only hides the screens
  const slots: Record<string, React.ReactNode | undefined> = {
    profile,
    accounts,
    activity,
    animals,
    guardians,
    applications,
    reports
  };
  const slotByTab = Object.fromEntries(
    Object.entries(slots).filter(([key]) => allowed.has(key))
  ) as Record<string, React.ReactNode | undefined>;

  const content = tab && slotByTab[tab] ? slotByTab[tab] : children;
  const isActive = (itemTab: string | null) =>
    itemTab === null ? !tab || !slotByTab[tab] : tab === itemTab;

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/sign-in');
  };

  return (
    <div className="flex min-h-screen bg-paper font-body text-ink">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink/10 bg-cream md:flex">
        <div className="px-6 pt-6 pb-5">
          <Link href="/admin/dashboard" aria-label="Dashboard home">
            <NekoLogo />
          </Link>
        </div>

        {me ? (
          <div className="mx-4 mb-4 rounded-lg bg-paper px-3.5 py-3">
            <p className="truncate text-[15px] font-semibold">
              {me.user.firstName} {me.user.lastName}
            </p>
            <p className="truncate text-[13px] text-ink-soft">
              {ROLE_LABELS[me.user.role]}
              {me.user.department ? ` · ${DEPARTMENT_LABELS[me.user.department]}` : ''}
            </p>
          </div>
        ) : null}

        <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-1 px-3">
          {visibleTabs.map(item => {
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
        </nav>

        <div className="space-y-1 border-t border-ink/10 px-3 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft hover:bg-paper/60 hover:text-ink"
          >
            View public site
          </Link>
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
        {/* Mobile top bar */}
        <header className="flex items-center justify-between border-b border-ink/10 bg-cream px-5 py-3 md:hidden">
          <NekoLogo />
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="text-[14px] text-ink-soft"
          >
            Log out
          </button>
        </header>

        <main className="flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-12">
          <div className="mx-auto max-w-6xl">{content}</div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Dashboard"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-ink/10 bg-cream px-2 pt-2 pb-[max(env(safe-area-inset-bottom),10px)] md:hidden"
      >
        {visibleTabs.map(item => {
          const Icon = item.icon;
          const active = isActive(item.tab);
          return (
            <Link
              key={item.label}
              href={hrefFor(item.tab)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-w-16 flex-col items-center gap-1 px-2 py-1 text-[11px]',
                active ? 'font-semibold text-ember' : 'text-ink-soft'
              )}
            >
              <Icon size={20} />
              {item.short ?? item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
