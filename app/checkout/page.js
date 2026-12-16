import CheckoutForm from '@/components/CheckoutForm';
import { SITE } from '@/lib/config';

export const metadata = {
  title: 'Pay with M-Pesa',
  description: 'Pay TUVA LABS securely using Safaricom M-Pesa STK Push.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <section className="public-checkout">
    <header className="checkout-head">
      <a className="checkout-mark" href="/" aria-label="TUVA LABS home"><img src={SITE.logo} alt="" /></a>
      <div><h1>Pay with M-Pesa</h1><p>SECURE · FAST · EASY</p></div>
    </header>
    <CheckoutForm />
    <footer className="checkout-foot">
      <span className="secure-icon" aria-hidden="true">♢</span>
      <div><strong>Secure Connection</strong><small>Payments are processed by Safaricom M-Pesa.</small></div>
      <b className="mpesa-wordmark">M-PESA</b>
    </footer>
    <p className="checkout-terms">By proceeding, you authorize the M-Pesa payment shown above.</p>
    <a className="checkout-brand" href="/" aria-label="TUVA LABS">TUVA LABS</a>
  </section>;
}
