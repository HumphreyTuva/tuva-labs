import Link from 'next/link';
import Icon from '@/components/Icon';
export const metadata = { title: 'Services · Humphrey Tuva Ngalla' };
const S = [['globe', 'Web applications', 'Business platforms, e-commerce, portals and websites.'], ['phone', 'Mobile apps', 'Android and cross-platform apps.'], ['monitor', 'Desktop software', 'Custom tools for business operations.'], ['sparkles', 'AI solutions', 'Assistants, smart automation and integrations.'], ['flow', 'Business automation', 'Workflows, records and reporting that run themselves.'], ['plug', 'APIs & integrations', 'Including M-Pesa Daraja payments.']];
export default function Services() {
  return (<div className="wrap page"><h2>What I build</h2><p className="lead" style={{ margin: 0 }}>Six areas, one standard: simple to use and built to last.</p>
    <div className="grid">{S.map(([i, t, d]) => <div className="svc" key={t}><div className="ic"><Icon n={i} /></div><b>{t}</b><span>{d}</span></div>)}</div>
    <Link className="btn p" style={{ marginTop: 28 }} href="/contact">Start a project</Link></div>);
}
