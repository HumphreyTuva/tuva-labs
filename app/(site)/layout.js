import '../globals.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import AskSheet from '@/components/AskSheet';
import JsonLd from '@/components/JsonLd';
import { SITE, PROFILES } from '@/lib/config';

const title = 'TUVA LABS | Software Engineering & Digital Solutions in Nairobi, Kenya';
const description = SITE.description;

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: '%s | TUVA LABS' },
  description,
  applicationName: 'TUVA LABS',
  category: 'technology',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/logo/tl-icon-64.png', apple: '/logo/tl-icon-180.png' },
  openGraph: {
    type: 'website', siteName: SITE.name, locale: 'en_KE', title, description, url: SITE.url,
    images: [{ url: '/graphics/og.jpg', width: 1200, height: 630, alt: 'TUVA LABS software engineering and digital solutions' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/graphics/og.jpg'] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
  },
};

export const viewport = { viewportFit: 'cover', themeColor: '#e7e9e9' };

export default function SiteLayout({ children }) {
  const company = {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE.url}/#organization`,
    name: SITE.name, legalName: SITE.name, url: SITE.url,
    description: SITE.description, email: SITE.email, telephone: SITE.phone,
    areaServed: [{ '@type': 'City', name: SITE.city }, { '@type': 'Country', name: SITE.country }],
    logo: `${SITE.url}${SITE.logo}`,
    sameAs: PROFILES,
    founder: { '@id': 'https://humphrey.tuvalabs.co.ke/#humphrey-ngalla' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: SITE.email, telephone: SITE.phone, availableLanguage: ['English'] },
  };
  const website = {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE.url}/#website`,
    url: SITE.url, name: SITE.name, publisher: { '@id': `${SITE.url}/#organization` }, inLanguage: 'en-KE',
  };

  return <html lang="en"><body>
    <JsonLd data={[company, website]} />
    <Nav /><main>{children}</main><Footer />
    <AskSheet aiAvailable={Boolean(process.env.GEMINI_API_KEY)} />
  </body></html>;
}
