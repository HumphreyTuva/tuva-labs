import { SITE } from './config';

export function pageMetadata(path, title, description) {
  const url = `${SITE.url}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: SITE.name, locale: 'en_KE', title: `${title} | ${SITE.name}`, description, url, images: [{ url: '/graphics/og.jpg', width: 1200, height: 630, alt: 'TUVA LABS software engineering and digital solutions' }] },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE.name}`, description, images: ['/graphics/og.jpg'] },
  };
}

export function webPageSchema(path, name, description, breadcrumbs = []) {
  const url = `${SITE.url}${path}`;
  return [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name, description, isPartOf: { '@id': `${SITE.url}/#website` }, about: { '@id': `${SITE.url}/#organization` }, inLanguage: 'en-KE' },
    ...(breadcrumbs.length ? [{
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map(([label, href], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: `${SITE.url}${href}` })),
    }] : []),
  ];
}
