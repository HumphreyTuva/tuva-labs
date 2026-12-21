'use client';

export function normalizeKenyanLocalPhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('254')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 9);
}

export default function KenyanPhoneInput({ id, value, onChange, disabled = false }) {
  return (
    <div className="checkout-phone">
      <span className="country-code">
        <svg className="kenya-flag" viewBox="0 0 24 16" aria-hidden="true">
          <rect width="24" height="16" rx="1.5" fill="#fff" />
          <path fill="#111" d="M0 1h24v4H0z" />
          <path fill="#b21f32" d="M0 6h24v4H0z" />
          <path fill="#176b3a" d="M0 11h24v4H0z" />
          <path fill="#fff" d="M0 5h24v1H0zm0 4h24v1H0z" />
        </svg>
        <span>+254</span>
      </span>
      <input
        id={id}
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="712 345 678"
        maxLength={11}
        value={value}
        onChange={(event) => onChange(normalizeKenyanLocalPhone(event.target.value))}
        required
        disabled={disabled}
      />
    </div>
  );
}
