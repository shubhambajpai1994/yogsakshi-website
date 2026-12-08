/**
 * Pure mock routing for the frontend-only modes (no Node APIs). Used by:
 *  - vite/mockApi.ts (dev server middleware, `npm run dev:frontend`)
 *  - src/demo/demoTransport.ts (static demo build) and src/lib/fallbackData.ts (offline fallback for public GETs)
 * OWNER: Team Lead. Mirrors the real API contract in docs/architecture.md.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface MockResult { status: number; body: unknown }
const R = (status: number, body: unknown): MockResult => ({ status, body });

export function handleMock(method: string, p: string, body: any, seed: Record<string, any>): MockResult {

  if (method === 'GET') {
    switch (p) {
      case '/health':
        return R(200, { ok: true, db: 'mock', dbMode: 'mock', paymentMode: 'mock', uptimeSec: 0, version: 'mock' });
      case '/site-content':
        return R(200, seed.siteContent);
      case '/pricing':
        return R(200, seed.pricing);
      case '/class-schedule/group':
        return R(200, seed.schedule);
      case '/testimonials':
        return R(200, seed.testimonials);
      case '/faqs':
        return R(200, seed.faqs);
      case '/blog':
        return R(200, seed.blog);
      case '/instagram/feed':
        return R(200, seed.instagram);
      case '/popup-banner':
        return R(200, seed.popupBanner);
      case '/payment/config':
        return R(200, { mode: 'mock', keyId: '', agreedMinPaise: 199900, enabled: true });
    }
    const blog = p.match(/^\/blog\/([^/]+)$/);
    if (blog) {
      const post = (seed.blog as any[]).find((b) => b._id === decodeURIComponent(blog[1]));
      return post ? R(200, post) : R(404, { error: 'Blog post not found' });
    }
  }

  if (method === 'POST') {
    switch (p) {
      case '/enquiries':
        return R(201, { success: true });
      case '/payment/check-coupon': {
        // Test code TEST10 = valid 10% off. Percent discounts round DOWN to the paisa, exactly like the
        // Apps Script backend (06_payments.js: floor(price * value / 100)), e.g. ₹9,999 → ₹8,999.10.
        const plans = (seed.siteContent?.pricing?.plans ?? []) as any[];
        const price = plans.find((x) => x.planId === body.plan)?.amountPaise;
        const code = String(body.code ?? '').trim().toUpperCase();
        if (code === 'TEST10' && price) {
          const discountPaise = Math.floor((price * 10) / 100);
          return R(200, {
            valid: true,
            code,
            label: '10% off',
            pricePaise: price,
            discountPaise,
            finalPaise: price - discountPaise,
          });
        }
        return R(200, { valid: false, message: 'This coupon code is not valid.' });
      }
      case '/payment/create-order':
      case '/payment/create-agreed-order': {
        const plans = (seed.siteContent?.pricing?.plans ?? []) as any[];
        const amount =
          p === '/payment/create-agreed-order'
            ? Number(body.amountPaise) || 199900
            : (plans.find((x) => x.planId === body.plan)?.amountPaise ?? 399900);
        // Apply the TEST10 mock coupon to the order amount (same floor-to-paisa rule as the backend).
        const couponOff =
          p === '/payment/create-order' && String(body.couponCode ?? '').toUpperCase() === 'TEST10'
            ? Math.floor((amount * 10) / 100)
            : 0;
        const id = `order_mock_${Date.now()}`;
        return R(200, {
          mock: true,
          id,
          amount: amount - couponOff,
          currency: 'INR',
          keyId: 'rzp_test_mock',
          mockPaymentId: `pay_mock_${Date.now()}`,
          mockSignature: 'mock_signature',
        });
      }
      case '/bookings':
      case '/bookings/agreed':
        return R(200, {
          success: true,
          receipt: { number: `YS-MOCK-${String(Date.now()).slice(-6)}`, paymentId: body.razorpay_payment_id ?? null },
        });
    }
  }

  return R(501, { error: `Mock API: ${method} /api${p} is not mocked (frontend-only mode)` });
}
