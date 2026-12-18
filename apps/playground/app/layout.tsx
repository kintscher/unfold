import type { Metadata, Viewport } from 'next';
import { Martian_Mono, Mona_Sans } from 'next/font/google';
import './globals.css';

const mona = Mona_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-mona', display: 'swap' });
const martian = Martian_Mono({ subsets: ['latin'], variable: '--font-martian', display: 'swap' });

const description = 'Animated, streaming-native UI components any LLM can render. Charts, maps, quizzes and more build themselves while the answer streams.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://unfold.kintscher.ai'),
  title: { default: 'Unfold: answers you can see', template: '%s · Unfold' },
  description,
  applicationName: 'Unfold',
  openGraph: {
    type: 'website',
    siteName: 'Unfold',
    title: 'Unfold: answers you can see',
    description,
    url: '/',
  },
  twitter: { card: 'summary_large_image', title: 'Unfold: answers you can see', description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0d0e10' },
    { media: '(prefers-color-scheme: light)', color: '#fcfcfd' },
  ],
};

/** Sets the theme class before first paint (dark by default). */
const themeScript = `try{var t=localStorage.getItem('unfold-theme');document.documentElement.classList.toggle('dark',t!=='light')}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${mona.variable} ${martian.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
