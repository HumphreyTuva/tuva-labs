import './globals.css';
import { Inter, JetBrains_Mono, Sora } from 'next/font/google';
import { headers } from 'next/headers';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import AskSheet from '@/components/AskSheet';
import JsonLd from '@/components/JsonLd';
import { SITE } from '@/lib/config';
const inter = Inter({ subsets: ['latin'], variable: '--f1' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--f2' });
const sora = Sora({ subsets: ['latin'], variable: '--f3', weight: ['400', '600', '700', '800'] });
const title = 'TUVA LABS | Software Engineering & Digital Solutions in Nairobi, Kenya';
const description = SITE.description;
export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: '%s | TUVA LABS' }, description,
  applicationName: 'TUVA LABS', category: 'technology', manifest: '/manifest.webmanifest',
  alternates: { canonical: '/' },
  icons: { icon: '/logo/tl-icon-64.png', apple: '/logo/tl-icon-180.png' },
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_KE', title, description, url: SITE.url, images: [{ url: '/graphics/og.jpg', width: 1200, height: 630, alt: 'TUVA LABS software engineering and digital solutions' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/graphics/og.jpg'] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
  },
};
export const viewport = { viewportFit: 'cover', themeColor: '#e7e9e9' };
export default async function Root({ children }) {
  return layoutForHost(children);
}

async function layoutForHost(children) {
  const host = (await headers()).get('host')?.split(':')[0].toLowerCase();
  const personal = host === 'humphrey.tuvalabs.co.ke';
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', '@id': 'https://humphrey.tuvalabs.co.ke/#humphrey-ngalla',
    name: SITE.founder, jobTitle: 'Software Engineer', url: 'https://humphrey.tuvalabs.co.ke', image: `https://humphrey.tuvalabs.co.ke/humphrey/humphrey-tuya.jpeg`,
    email: SITE.personalEmail, sameAs: [SITE.github, SITE.linkedin], worksFor: { '@id': `${SITE.url}/#organization` },
  };
  if (personal) {
    const website = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': 'https://humphrey.tuvalabs.co.ke/#website', url: 'https://humphrey.tuvalabs.co.ke', name: 'Humphrey Tuva | Software Engineer', publisher: { '@id': person['@id'] }, inLanguage: 'en-KE' };
    return (<html lang="en" className={`${inter.variable} ${mono.variable} ${sora.variable}`}><body>
      <JsonLd data={[person, website]} /><Nav personal /><main>{children}</main>
    </body></html>);
  }
  const company = {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE.url}/#organization`,
    name: SITE.name, legalName: SITE.name, url: SITE.url,
    description: SITE.description, email: SITE.email, telephone: SITE.phone,
    areaServed: [
      { '@type': 'City', name: SITE.city },
      { '@type': 'Country', name: SITE.country },
    ],
    logo: `${SITE.url}${SITE.logo}`,
    founder: { '@id': `${SITE.url}/about#humphrey-tuvalabs` },
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: SITE.email, telephone: SITE.phone, availableLanguage: ['English'] },
  };
  const website = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: SITE.url, name: SITE.name, publisher: { '@id': `${SITE.url}/#organization` }, inLanguage: 'en-KE' };
  return (<html lang="en" className={`${inter.variable} ${mono.variable} ${sora.variable}`}><body>
    <JsonLd data={[company, website]} /><Nav /><main>{children}</main><Footer /><AskSheet aiAvailable={Boolean(process.env.GEMINI_API_KEY)} />
  </body></html>);
}
