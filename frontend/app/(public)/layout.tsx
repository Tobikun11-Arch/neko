import Link from 'next/link';
import {NekoLogo} from '@/components/neko/Logo';
import {HeaderAccount} from '@/components/neko/HeaderAccount';

const NAV = [
  {href: '/#animals', label: 'Animals'},
  {href: '/#story', label: 'Stories'},
  {href: '/#donate', label: 'Donate'},
  {href: '/#visit', label: 'Visit'}
];

export default function PublicLayout({children}: {children: React.ReactNode}) {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper font-body text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="Neko home">
            <NekoLogo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
            {NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[15px] text-ink-soft transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <HeaderAccount />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
