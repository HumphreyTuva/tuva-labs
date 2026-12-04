import './globals.css';
import { Inter, JetBrains_Mono } from 'next/font/google';
const inter = Inter({ subsets: ['latin'], variable: '--f1' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--f2' });
import Link from 'next/link';
import Nav from '@/components/Nav';
import AskSheet from '@/components/AskSheet';
export const metadata = {
  title: 'Humphrey Tuva Ngalla · Software Engineer',
  description: 'Full-stack software engineer in Nairobi building web apps, mobile apps, AI solutions and M-Pesa integrations.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/logo/tl-icon-64.png', apple: '/logo/tl-icon-180.png' },
  openGraph: { title: 'Humphrey Tuva Ngalla · Software Engineer', description: 'Software that businesses run on.', images: ['/logo/tuva-labs-logo-2000.png'] },
};
export const viewport = { viewportFit: 'cover', themeColor: '#0a0a0a' };
export default function Root({ children }) {
  return (<html lang="en" className={`${inter.variable} ${mono.variable}`}><body>
    <Nav />
    <main><div className="wrap"><Link className="mlogo" href="/" aria-label="Tuva Labs"><img className="logo" alt="Tuva Labs" src="/logo/tuva-labs-logo-800.png" /></Link></div>{children}</main>
    <AskSheet />
  </body></html>);
}
