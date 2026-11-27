import type {Metadata} from 'next';
import {Fraunces, Figtree, Geist, Geist_Mono, JetBrains_Mono, Kalam} from 'next/font/google';
import './globals.css';
import {cn} from '@/lib/utils';
import ReactQueryProvider from '@/lib/provider/ReactQueryProvider';
import {NekoToaster} from '@/components/neko/NekoToaster';
import {ConfirmHost} from '@/components/neko/ConfirmDialog';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono'
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
});

// Neko public-site fonts (see DESIGN.md)
const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin']
});

const figtree = Figtree({
  variable: '--font-figtree',
  subsets: ['latin']
});

const kalam = Kalam({
  variable: '--font-kalam',
  subsets: ['latin'],
  weight: ['400', '700']
});

export const metadata: Metadata = {
  metadataBase: new URL('https://express-next-auth-kit.vercel.app'),
  title: 'Neko — Animal Shelter in Tanza, Cavite',
  description:
    'Neko rescues dogs and cats from the streets of Tanza, Cavite and finds them homes.',
  icons: {
    icon: [{url: '/neko-mark.svg', type: 'image/svg+xml'}],
    apple: '/neko-mark.svg'
  },
  openGraph: {
    title: 'Neko — Animal Shelter in Tanza, Cavite',
    description:
      'Neko rescues dogs and cats from the streets of Tanza, Cavite and finds them homes.',
    url: 'https://express-next-auth-kit.vercel.app/',
    type: 'website',
    images: [
      {
        url: '/assets/logo.png',
        width: 1200,
        height: 630,
        alt: 'App name Preview'
      }
    ]
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        'h-full',
        'antialiased',
        geistSans.variable,
        geistMono.variable,
        'font-mono',
        jetbrainsMono.variable,
        fraunces.variable,
        figtree.variable,
        kalam.variable
      )}
    >
      <body className="min-h-full flex flex-col">
        <ReactQueryProvider>{children}</ReactQueryProvider>
        <NekoToaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
