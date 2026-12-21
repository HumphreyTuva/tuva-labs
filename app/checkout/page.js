import CheckoutForm from '@/components/CheckoutForm';

export const metadata = {
  title: 'Checkout — TUVA LABS',
  description: 'Pay TUVA LABS using M-Pesa or card.',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <section className="public-checkout">
      <header className="checkout-head">
        <a className="checkout-mark" href="/" aria-label="TUVA LABS home">
          <img src="/logo/tl-icon-180.png" alt="" />
        </a>
        <div>
          <h1>Secure checkout</h1>
          <p>TUVA LABS · M-Pesa &amp; Card</p>
        </div>
      </header>

      <aside className="checkout-intro" aria-label="Payment information">
        <span className="checkout-intro-kicker">PAYMENT OPTIONS</span>
        <h2>Pay with M-Pesa or card</h2>
        <p>
          Choose your preferred payment method. M-Pesa payments are processed by
          Safaricom and card payments by Paystack.
        </p>

        <div className="checkout-points">
          <span>
            <i aria-hidden="true">✓</i>
            <span>
              <strong>Encrypted connection</strong>
              <small>Your payment details are protected in transit.</small>
            </span>
          </span>
          <span>
            <i aria-hidden="true">✓</i>
            <span>
              <strong>Provider confirmation</strong>
              <small>Complete verification directly with Safaricom or Paystack.</small>
            </span>
          </span>
        </div>

        <div className="checkout-partners">
          <img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" />
          <div className="checkout-providers" aria-label="Supported payment providers">
            <img className="checkout-mpesa-logo" src="/logo/M-PESA.png" alt="M-PESA" />
            <span className="checkout-provider-sep" aria-hidden="true" />
            <span className="checkout-paystack-mark">Paystack</span>
          </div>
        </div>
      </aside>

      <CheckoutForm />

      <p className="checkout-terms">
        Processed by Safaricom M-Pesa or Paystack. By proceeding, you authorize the selected payment method.
      </p>

      <a className="checkout-brand" href="/" aria-label="TUVA LABS home">
        <img src="/logo/tuva-labs-logo-dark-800.png" alt="TUVA LABS" />
      </a>
    </section>
  );
}
