import CheckoutForm from '@/components/CheckoutForm';

export const metadata = {
  title: 'Secure checkout',
  description: 'Pay TUVA LABS securely using M-Pesa or card.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <section className="public-checkout">
    <header className="checkout-head">
      <a className="checkout-mark" href="/" aria-label="TUVA LABS home"><img src="/logo/tl-icon-180.png" alt="" /></a>
      <div><h1>Secure checkout</h1><p>TUVA LABS · M-Pesa &amp; Card</p></div>
    </header>
    <aside className="checkout-intro" aria-label="Payment security information">
      <span className="checkout-intro-kicker">SAFE &amp; SIMPLE</span>
      <h2>Choose how to pay</h2>
      <p>Choose your preferred payment method. M-Pesa payments are processed by Safaricom and card payments by Paystack.</p>
      <div className="checkout-points"><span><i aria-hidden="true">✓</i><span><strong>Verified payment</strong><small>Complete the steps shown by your selected payment provider.</small></span></span><span><i aria-hidden="true">✓</i><span><strong>Confirmation here</strong><small>We’ll update your payment as soon as it is confirmed.</small></span></span></div>
      <div className="checkout-partners"><img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" /><img className="checkout-mpesa-logo" src="/logo/M-PESA.png" alt="M-PESA" /><span className="checkout-paystack-wordmark" aria-label="Paystack">paystack</span></div>
    </aside>
    <CheckoutForm />
    <p className="checkout-terms">By proceeding, you authorize the payment method selected above.</p>
    <a className="checkout-brand" href="/" aria-label="TUVA LABS home"><img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" /></a>
  </section>;
}
