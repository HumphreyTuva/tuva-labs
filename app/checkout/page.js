import CheckoutForm from '@/components/CheckoutForm';

export const metadata = {
  title: 'Pay with M-Pesa',
  description: 'Pay TUVA LABS securely using Safaricom M-Pesa STK Push.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <section className="public-checkout">
    <header className="checkout-head">
      <a className="checkout-mark" href="/" aria-label="TUVA LABS home"><img src="/logo/tl-icon-180.png" alt="" /></a>
      <div><h1>Pay with M-Pesa</h1><p>SECURE · FAST · EASY</p></div>
    </header>
    <aside className="checkout-intro" aria-label="Payment security information">
      <span className="checkout-intro-kicker">SAFE &amp; SIMPLE</span>
      <h2>Pay securely with M-Pesa</h2>
      <p>Enter your details and approve the payment request on your phone. Your payment is processed securely by Safaricom.</p>
      <div className="checkout-points"><span><i aria-hidden="true">✓</i><span><strong>Secure connection</strong><small>Your payment details are protected.</small></span></span><span><i aria-hidden="true">✓</i><span><strong>Phone confirmation</strong><small>Approve the STK prompt to complete payment.</small></span></span></div>
      <div className="checkout-partners"><img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" /><img className="checkout-mpesa-logo" src="/logo/M-PESA.png" alt="M-PESA" /></div>
    </aside>
    <CheckoutForm />
    <footer className="checkout-foot">
      <span className="secure-icon" aria-hidden="true">♢</span>
      <div><strong>Secure Connection</strong><small>Payments are processed by Safaricom M-Pesa.</small></div>
      <img className="checkout-mpesa-logo checkout-mpesa-footer-logo" src="/logo/M-PESA.png" alt="M-PESA" />
    </footer>
    <p className="checkout-terms">By proceeding, you authorize the M-Pesa payment shown above.</p>
    <a className="checkout-brand" href="/" aria-label="TUVA LABS home"><img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" /></a>
  </section>;
}
