import Link from 'next/link';

export const metadata = {
  title: 'Page not found',
  description: 'This page could not be found. Browse TUVA LABS software engineering services and projects.',
  alternates: {},
  robots: { index: false, follow: true },
  openGraph: { title: 'Page not found | TUVA LABS', description: 'This page could not be found.', images: ['/graphics/og.jpg'] },
  twitter: { card: 'summary_large_image', title: 'Page not found | TUVA LABS', description: 'This page could not be found.', images: ['/graphics/og.jpg'] },
};

export default function NotFound() {
  return <section className="pg"><div className="wrap ctr"><div className="eyebrow">404</div><h1 className="h1s">Page not found</h1><p className="sub">That link may be out of date. Browse our software projects or services.</p><div className="row" style={{ justifyContent: 'center', marginTop: 24 }}><Link className="btn p" href="/projects">Our Work</Link><Link className="btn" href="/services">Services</Link></div></div></section>;
}
