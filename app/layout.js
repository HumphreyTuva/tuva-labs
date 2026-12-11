import './globals.css';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import AskSheet from '@/components/AskSheet';
const inter = Inter({ subsets: ['latin'], variable: '--f1' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--f2' });
const title = 'Tuva Labs · Humphrey Tuva Ngalla, Software Engineer';
const description = 'Web apps, mobile apps, desktop software, AI solutions and business automation, built end to end in Nairobi.';
export const metadata = {
  metadataBase: new URL('https://tuva-labs.vercel.app'),
  title, description, manifest: '/manifest.webmanifest',
  icons: { icon: '/logo/tl-icon-64.png', apple: '/logo/tl-icon-180.png' },
  openGraph: { title, description, images: ['/graphics/og.jpg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/graphics/og.jpg'] },
};
export const viewport = { viewportFit: 'cover', themeColor: '#e7e9e9' };
export default function Root({ children }) {
  return (<html lang="en" className={`${inter.variable} ${mono.variable}`}><body>
    <Nav /><main>{children}</main><Footer /><AskSheet />
  </body></html>);
}
