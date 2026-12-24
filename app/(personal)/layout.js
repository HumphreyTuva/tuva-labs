import '../globals.css';
import Nav from '@/components/Nav';
import JsonLd from '@/components/JsonLd';
import { SITE } from '@/lib/config';

const personalUrl = 'https://humphrey.tuvalabs.co.ke';
const title = 'Humphrey Tuva | Software Engineer';
const description = 'Humphrey Tuva Ngalla is a Nairobi-based full-stack software engineer and founder of TUVA LABS, building web, mobile, and payment systems.';
const person = {
  '@context': 'https://schema.org', '@type': 'Person', '@id': `${personalUrl}/#humphrey-ngalla`,
  name: SITE.founder, jobTitle: 'Software Engineer', url: personalUrl,
  image: `${personalUrl}/humphrey/humphrey-tuva.jpeg`, email: SITE.personalEmail,
  sameAs: [SITE.github, SITE.linkedin], worksFor: { '@id': `${SITE.url}/#organization` },
};
const website = {
  '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${personalUrl}/#website`,
  url: personalUrl, name: title, publisher: { '@id': person['@id'] }, inLanguage: 'en-KE',
};

export const metadata = {
  metadataBase: new URL(personalUrl),
  title: { default: title, template: '%s | Humphrey Tuva' },
  description,
  applicationName: 'Humphrey Tuva',
  openGraph: { type: 'website', siteName: title, locale: 'en_KE', title, description, url: personalUrl, images: ['/humphrey/humphrey-tuva.jpeg'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/humphrey/humphrey-tuva.jpeg'] },
  robots: { index: true, follow: true },
};

export const viewport = { viewportFit: 'cover', themeColor: '#e7e9e9' };

export default function PersonalLayout({ children }) {
  return <html lang="en"><body>
    <JsonLd data={[person, website]} />
    <Nav personal />
    <main>{children}</main>
  </body></html>;
}
