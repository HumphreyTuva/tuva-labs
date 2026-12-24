import { SITE } from '@/lib/config';
import PaymentCheckout from '@/components/PaymentCheckout';

export const metadata = {
  title: 'Secure payment checkout',
  description: 'Pay a TUVA LABS invoice securely with M-Pesa or card.',
  robots: { index: false, follow: false },
};

export default async function PayPage({ params }) {
  const { token } = await params;
  return <section className="pay-page"><div className="pay-wrap">
    <a className="pay-brand" href="/" aria-label="TUVA LABS home"><img src={SITE.logo} alt="TUVA LABS" /></a>
    <PaymentCheckout token={token} />
    <p className="pay-secure">M-Pesa payments are processed by Safaricom and card payments by Paystack. TUVA LABS confirms payment after the provider verifies it.</p>
  </div></section>;
}
