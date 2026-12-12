import { SITE } from './config';

export function pageMetadata(path, title, description, image = '/graphics/og.jpg') {
  const url = `${SITE.url}${path}`;
  const metaDescription = description?.length > 160
    ? `${description.slice(0, 157).replace(/\s+\S*$/, '')}…`
    : description;
  return {
    title,
    description: metaDescription,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: SITE.name, locale: 'en_KE', title: `${title} | ${SITE.name}`, description: metaDescription, url, images: [{ url: image, alt: `${title} — TUVA LABS` }] },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE.name}`, description: metaDescription, images: [image] },
  };
}

export function webPageSchema(path, name, description, breadcrumbs = []) {
  const url = `${SITE.url}${path === '/' ? '' : path}`;
  return [
    { '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name, description, isPartOf: { '@id': `${SITE.url}/#website` }, about: { '@id': `${SITE.url}/#organization` }, inLanguage: 'en-KE' },
    ...(breadcrumbs.length ? [{
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map(([label, href], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: `${SITE.url}${href || ''}` })),
    }] : []),
  ];
}
