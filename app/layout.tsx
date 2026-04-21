import type { Metadata } from 'next';
import { Spectral, Raleway } from 'next/font/google';
import './globals.css';

const spectral = Spectral({
  subsets: ['latin'],
  weight: ['300', '600', '700'],
  variable: '--font-spectral',
  display: 'swap',
});

const raleway = Raleway({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-raleway',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Visa Requirements · Opptra',
  description: 'Business visit visa requirements for Opptra employees.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spectral.variable} ${raleway.variable}`}>
      <body>{children}</body>
    </html>
  );
}
