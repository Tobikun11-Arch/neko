'use client';

import {useEffect} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useMeQuery} from '@/lib/hooks/auth/useMeQuery';
import {getDashboardPath} from '@/lib/auth/redirects';
import {NekoLogo} from '@/components/neko/Logo';
import {Polaroid} from '@/components/neko/Polaroid';
import {ANIMALS, SHELTER} from '@/lib/mock/neko';
import Loading from '../loading';

const kape = ANIMALS.find(a => a.id === 'kape')!;
const bulak = ANIMALS.find(a => a.id === 'bulak')!;

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout = ({children}: AuthLayoutProps) => {
  const router = useRouter();
  const {data, isLoading, isFetching, isSuccess} = useMeQuery();

  useEffect(() => {
    if (!isSuccess) return;
    router.replace(getDashboardPath(data.user.type));
  }, [data, isSuccess, router]);

  if (isLoading || isFetching) return <Loading variant="stretch" />;

  return (
    <div className="flex min-h-screen bg-paper font-body text-ink">
      {/* Left: the shelter journal */}
      <aside className="sticky top-0 hidden h-screen w-[46%] shrink-0 flex-col justify-between overflow-hidden bg-cream px-12 py-10 lg:flex">
        <Link href="/" aria-label="Back to Neko home" className="w-fit">
          <NekoLogo />
        </Link>

        <div className="relative mx-auto h-[440px] w-full max-w-sm">
          <Polaroid
            src={kape.photo}
            alt={kape.alt}
            caption={`${kape.name} · ${kape.note}`}
            tilt={-4}
            sizes="260px"
            className="absolute top-0 left-0 z-10 w-[58%]"
          />
          <Polaroid
            src={bulak.photo}
            alt={bulak.alt}
            caption={`${bulak.name} · ${bulak.note}`}
            tilt={3}
            sizes="260px"
            className="absolute right-0 bottom-0 w-[56%]"
          />
        </div>

        <div>
          <p className="max-w-sm font-display text-2xl leading-snug font-semibold">
            Every adoption at Neko starts with an account.
          </p>
          <p className="mt-2 font-hand text-lg text-ink-soft">
            {SHELTER.fullName} · Bagtas, Tanza
          </p>
        </div>
      </aside>

      {/* Right: the form */}
      <div className="flex flex-1 flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Back to Neko home" className="lg:invisible">
            <NekoLogo />
          </Link>
          <Link href="/" className="text-[15px] text-ink-soft transition-colors hover:text-ink">
            ← Back to home
          </Link>
        </div>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default AuthLayout;
