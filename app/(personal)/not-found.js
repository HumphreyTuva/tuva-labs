import Link from 'next/link';

export const metadata = {
  title: 'Page not found',
  description: 'This page could not be found on Humphrey Tuva’s portfolio.',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <section className="pg"><div className="wrap ctr"><div className="eyebrow">404</div><h1 className="h1s">Page not found</h1><p className="sub">That link may be out of date. Browse Humphrey’s projects.</p><div className="row" style={{ justifyContent: 'center', marginTop: 24 }}><Link className="btn p" href="/projects">Projects</Link><Link className="btn" href="/">Home</Link></div></div></section>;
}
