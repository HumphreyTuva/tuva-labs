import { SITE } from '@/lib/config';
import PaymentCheckout from '@/components/PaymentCheckout';

export const metadata = {
  title: 'Secure payment checkout',
  description: 'Pay a TUVA LABS invoice securely with M-Pesa.',
  robots: { index: false, follow: false },
};

export default async function PayPage({ params }) {
  const { token } = await params;
  return <section className="pay-page"><div className="pay-wrap">
    <a className="pay-brand" href="/" aria-label="TUVA LABS home"><img src={SITE.logo} alt="TUVA LABS" /></a>
    <PaymentCheckout token={token} />
    <p className="pay-secure">Payments are processed by Safaricom M-Pesa. TUVA LABS will confirm your payment after Safaricom reports the result.</p>
  </div></section>;
}
