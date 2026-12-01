'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {Dialog} from '@base-ui/react/dialog';
import {BarChart3, CalendarClock, ClipboardList, Globe, HandHeart, History, IdCard, LayoutDashboard, LogOut, MapPinned, Menu, PanelLeftClose, PanelLeftOpen, PawPrint, UserRound, Users} from 'lucide-react';
import {useLogout} from '@/lib/hooks/auth/useLogout';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {DEPARTMENT_LABELS, ROLE_LABELS} from '@/lib/auth/redirects';
import type {MeUser} from '@/lib/api/authApi';
import {canUse} from '@/lib/auth/permissions';
import {NekoLogo, NekoMark} from '@/components/neko/Logo';
import {useSidebarCollapsed} from '@/lib/hooks/useSidebarCollapsed';
import {Avatar} from '@/components/neko/Avatar';
import {NotificationBell, useNotificationHighlight} from '@/components/neko/NotificationBell';
import {NavPending} from '@/components/neko/NavPending';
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
  {label: 'Rescue map', tab: 'map', icon: MapPinned, short: 'Map', visible: u => canUse(u, 'rescue')},
  {label: 'Medical schedule', tab: 'schedule', icon: CalendarClock, short: 'Schedule', visible: u => canUse(u, 'veterinary')},
  {label: 'Verification', tab: 'guardians', icon: IdCard, short: 'Verify', visible: u => canUse(u, 'adoption')},
  {label: 'Applications', tab: 'applications', icon: ClipboardList, short: 'Apps', visible: u => canUse(u, 'adoption')},
  {label: 'Donations', tab: 'donations', icon: HandHeart, short: 'Give', visible: u => canUse(u, 'donations')},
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
  donations?: React.ReactNode;
  map?: React.ReactNode;
  schedule?: React.ReactNode;
};

export default function AdminDashboardLayout({
  children,
  profile,
  accounts,
  activity,
  animals,
  guardians,
  applications,
  reports,
  donations,
  map,
  schedule
}: AdminDashboardLayoutProps) {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const router = useRouter();
  const logoutMutation = useLogout();
  const {data: me} = useMeQuery();
  const user = me?.user;
  const {collapsed, toggle} = useSidebarCollapsed();
  useNotificationHighlight();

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
    reports,
    donations,
    map,
    schedule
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
    <div className="neko-dash flex min-h-screen bg-paper text-ink">
      <NavPending />
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-ink/10 bg-white transition-[width] duration-200 ease-out motion-reduce:transition-none md:flex',
          collapsed ? 'w-[72px]' : 'w-64'
        )}
      >
        <div className={cn('flex pt-6 pb-5', collapsed ? 'justify-center' : 'px-6')}>
          <Link href="/admin/dashboard" aria-label="Dashboard home">
            {collapsed ? <NekoMark className="text-ember" /> : <NekoLogo />}
          </Link>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute top-8 -right-3.5 flex size-7 items-center justify-center rounded-full border border-ink/15 bg-white text-ink-muted shadow-sm hover:border-ink/30 hover:text-ink"
        >
          {collapsed ? <PanelLeftOpen size={14} strokeWidth={2} /> : <PanelLeftClose size={14} strokeWidth={2} />}
        </button>

        <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-1 px-3">
          {visibleTabs.map(item => {
            const Icon = item.icon;
            const active = isActive(item.tab);
            return (
              <Link
                key={item.label}
                href={hrefFor(item.tab)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors',
                  collapsed && 'justify-center',
                  active
                    ? 'bg-cream font-medium text-ink'
                    : 'text-ink-soft hover:bg-cream/70 hover:text-ink'
                )}
              >
                <Icon size={18} strokeWidth={1.75} className={cn('shrink-0', active ? 'text-ink' : 'text-ink-muted')} />
                <span className={cn('whitespace-nowrap', collapsed && 'sr-only')}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {me ? (
          <div className="mx-3 border-t border-ink/10 pt-3">
            <Link
              href={hrefFor('profile')}
              title={collapsed ? `${me.user.firstName} ${me.user.lastName}` : undefined}
              className={cn('flex items-center gap-3 rounded-lg py-2 hover:bg-cream/70', collapsed ? 'justify-center' : 'px-3')}
            >
              <Avatar user={me.user} className="size-9 shrink-0 text-[13px]" />
              <span className={cn('min-w-0', collapsed && 'sr-only')}>
                <span className="block truncate text-[14px] font-medium">
                  {me.user.firstName} {me.user.lastName}
                </span>
                {/* skip the role when it just repeats the name (seeded "Super Admin") */}
                <span className="block truncate text-[13px] text-ink-muted">
                  {`${me.user.firstName} ${me.user.lastName}` === `${ROLE_LABELS[me.user.role]}${me.user.department ? ` · ${DEPARTMENT_LABELS[me.user.department]}` : ''}`
                    ? me.user.email
                    : `${ROLE_LABELS[me.user.role]}${me.user.department ? ` · ${DEPARTMENT_LABELS[me.user.department]}` : ''}`}
                </span>
              </span>
            </Link>
          </div>
        ) : null}
        <div className="space-y-1 px-3 pt-2 pb-4">
          <Link
            href="/"
            title={collapsed ? 'View public site' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft hover:bg-cream/70 hover:text-ink',
              collapsed && 'justify-center'
            )}
          >
            {collapsed ? <Globe size={16} className="shrink-0" /> : null}
            <span className={cn('whitespace-nowrap', collapsed && 'sr-only')}>View public site</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            title={collapsed ? 'Log out' : undefined}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-ink-soft hover:bg-cream/70 hover:text-ink disabled:opacity-50',
              collapsed && 'justify-center'
            )}
          >
            <LogOut size={16} className="shrink-0" />
            <span className={cn('whitespace-nowrap', collapsed && 'sr-only')}>{logoutMutation.isPending ? 'Logging out…' : 'Log out'}</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="flex items-center justify-between border-b border-ink/10 bg-white px-5 py-3 md:hidden">
          <NekoLogo />
          <div className="flex items-center gap-3">
            <NotificationBell hrefFor={hrefFor} />
            <button
              type="button"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="text-[14px] text-ink-soft disabled:opacity-50"
            >
              {logoutMutation.isPending ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </header>

        <main className="relative flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-12">
          {/* desktop: top-right of the content; mobile has it in the top bar */}
          <NotificationBell hrefFor={hrefFor} className="absolute top-9 right-10 hidden md:flex" />
          <div className="max-w-[1280px]">{content}</div>
        </main>
      </div>

      <MobileNav
        tabs={visibleTabs}
        isActive={isActive}
        onLogout={handleLogout}
        loggingOut={logoutMutation.isPending}
      />
    </div>
  );
}

/** Up to 5 slots fit a phone bar. With more tabs, the first 4 stay and the rest go into "More". */
const BAR_SLOTS = 5;

function MobileNav({
  tabs,
  isActive,
  onLogout,
  loggingOut
}: {
  tabs: Tab[];
  isActive: (tab: string | null) => boolean;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const overflow = tabs.length > BAR_SLOTS;
  const barTabs = overflow ? tabs.slice(0, BAR_SLOTS - 1) : tabs;
  const moreTabs = overflow ? tabs.slice(BAR_SLOTS - 1) : [];
  const moreActive = moreTabs.some(t => isActive(t.tab));

  const slotClass = (active: boolean) =>
    cn(
      'flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] transition-colors',
      active ? 'font-semibold text-ink' : 'text-ink-soft active:bg-ink/5'
    );

  return (
    <nav
      aria-label="Dashboard"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ink/10 bg-white px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),8px)] md:hidden"
    >
      {barTabs.map(item => {
        const Icon = item.icon;
        const active = isActive(item.tab);
        return (
          <Link key={item.label} href={hrefFor(item.tab)} aria-current={active ? 'page' : undefined} className={slotClass(active)}>
            <Icon size={20} strokeWidth={active ? 2.25 : 1.75} />
            {item.short ?? item.label}
          </Link>
        );
      })}

      {overflow ? (
        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger className={slotClass(moreActive)} aria-current={moreActive ? 'page' : undefined}>
            <Menu size={20} strokeWidth={moreActive ? 2.25 : 1.75} />
            More
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="neko-dash fixed inset-0 z-50 bg-ink/30 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 md:hidden" />
            <Dialog.Popup className="neko-dash fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-white px-3 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] text-ink transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full motion-reduce:transition-none md:hidden">
              <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
              <Dialog.Title className="px-3 pb-2 text-[13px] font-medium text-ink-muted">More</Dialog.Title>
              <ul>
                {moreTabs.map(item => {
                  const Icon = item.icon;
                  const active = isActive(item.tab);
                  return (
                    <li key={item.label}>
                      <Link
                        href={hrefFor(item.tab)}
                        onClick={() => setMoreOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-lg px-3 py-3 text-[16px]',
                          active ? 'bg-cream font-medium' : 'active:bg-ink/5'
                        )}
                      >
                        <Icon size={20} strokeWidth={1.75} className="text-ink-muted" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-2 border-t border-ink/10 pt-2">
                <Link
                  href="/"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-soft active:bg-ink/5"
                >
                  <Globe size={20} strokeWidth={1.75} className="text-ink-muted" />
                  View public site
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-ink-soft active:bg-ink/5 disabled:opacity-50"
                >
                  <LogOut size={20} strokeWidth={1.75} className="text-ink-muted" />
                  {loggingOut ? 'Logging out…' : 'Log out'}
                </button>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}
    </nav>
  );
}
