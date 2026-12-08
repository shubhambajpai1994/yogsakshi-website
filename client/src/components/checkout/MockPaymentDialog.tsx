/**
 * DEV MOCK MODE ONLY (docs/architecture.md §7.1) — not on the live site.
 * Shown instead of Razorpay when create-order answers `mock: true` (placeholder Razorpay keys).
 * OWNER: Frontend Dev 4 (checkout).
 */
import { useEffect, useRef } from 'react';
import { formatINR } from '@/hooks/usePricingPlans';

interface Props {
  amountPaise: number;
  planLabel: string;
  orderId: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function MockPaymentDialog({ amountPaise, planLabel, orderId, onConfirm, onCancel }: Props) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
      data-testid="mock-payment-dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mock-payment-title"
        className="w-full max-w-md rounded-[24px] border border-[#E8E4DC] bg-white p-8 shadow-[0_20px_50px_rgba(62,73,57,0.2)]"
      >
        <p className="mb-3 inline-block rounded-full bg-amber-100 px-3 py-1 font-lato text-[11px] font-bold uppercase tracking-widest text-amber-800">
          Dev mode · no real payment
        </p>
        <h2 id="mock-payment-title" className="font-family-edensor text-[#3E4939] text-3xl mb-4">
          Test payment (dev mode)
        </h2>
        <dl className="font-lato text-[#3E4939] space-y-2 mb-4">
          <div className="flex justify-between gap-4">
            <dt className="text-sm text-[#5A6655]">Amount</dt>
            <dd className="text-lg font-bold">{formatINR(amountPaise)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sm text-[#5A6655]">Plan</dt>
            <dd className="text-sm font-bold text-right">{planLabel}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-sm text-[#5A6655]">Order</dt>
            <dd className="text-xs break-all text-right">{orderId}</dd>
          </div>
        </dl>
        <p className="font-lato text-sm text-[#5A6655] mb-6">
          No real payment will be taken. Razorpay keys are not configured.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="flex-1 bg-[#3E4939] text-white font-lato font-bold text-xs uppercase tracking-widest py-4 px-4 rounded-[15px_0_15px_0] hover:bg-[#2c3329] transition-colors"
          >
            Simulate successful payment
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 border border-[#3E4939] text-[#3E4939] font-lato font-bold text-xs uppercase tracking-widest py-4 px-4 rounded-xl hover:bg-[#F5F3EE] transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
