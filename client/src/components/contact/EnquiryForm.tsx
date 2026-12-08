/**
 * Contact page enquiry form `#enquiry` — docs/_spec/06-contact.md §15.2 (verbatim live DOM / chunk).
 * Errors show after the first submit attempt, then re-validate on every keystroke.
 * OWNER: Public-frontend dev 3.
 */
import { ArrowRight, CircleCheck, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { CmsFieldsValue } from '@shared/types';
import { useContact, useHoldStyle, useSection } from '@/hooks/useSiteContent';
import { api, isApiError } from '@/lib/api';
import {
  ENQUIRY_LIMITS as C,
  fieldErrorsFrom,
  HONEYPOT_FIELD,
  normaliseEnquiry,
  validateEnquiry,
  type EnquiryErrors,
  type EnquiryField,
  type EnquiryValues,
} from './enquiryValidation';

const EMPTY: EnquiryValues = { name: '', phone: '', email: '', message: '', website: '' };
const FOCUS_ORDER: EnquiryField[] = ['name', 'phone', 'email', 'message'];
const GENERIC_ERROR = 'Sorry, your message could not be sent. Please try again in a moment.';

const LABEL = 'block font-lato text-[#5A6655] font-bold text-xs uppercase tracking-widest mb-2';
const INPUT =
  'w-full bg-[#FAFAF9] border-b-2 rounded-t-lg py-3.5 px-4 font-lato text-[16px] text-[#3E4939] placeholder-[#A9A396] focus:outline-none focus:border-[#3E4939] focus:bg-white transition-all';
const ERR = 'mt-2 font-lato text-sm text-red-700';
const border = (err: boolean) => (err ? 'border-red-700' : 'border-[#E8E4DC]');
const describedBy = (...ids: (string | false)[]) => ids.filter(Boolean).join(' ') || undefined;

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function EnquiryForm() {
  const contact = useContact();
  const v = useSection<CmsFieldsValue>('contact', 'form') ?? {};
  const hold = useHoldStyle();
  const [values, setValues] = useState<EnquiryValues>(EMPTY);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [errorText, setErrorText] = useState('');
  const [submittedName, setSubmittedName] = useState('');
  const refs = useRef<Partial<Record<EnquiryField, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const thanksRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === 'sent') thanksRef.current?.focus();
  }, [status]);

  const onChange = (field: keyof EnquiryValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [field]: e.target.value };
    setValues(next);
    if (attempted) setErrors(validateEnquiry(next));
  };

  const focusFirst = (errs: EnquiryErrors) => {
    const first = FOCUS_ORDER.find((f) => errs[f] || (f === 'phone' && errs.contact));
    if (first) refs.current[first]?.focus();
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'sending') return;
    setAttempted(true);
    const errs = validateEnquiry(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusFirst(errs);
      return;
    }
    setStatus('sending');
    setErrorText('');
    const body = normaliseEnquiry(values);
    try {
      await api.createEnquiry({ ...body, [HONEYPOT_FIELD]: values.website });
      setSubmittedName(body.name);
      setStatus('sent');
    } catch (err) {
      if (isApiError(err)) {
        const fields = err.status === 400 ? fieldErrorsFrom(err.details) : null;
        if (fields) {
          setErrors(fields);
          setStatus('idle');
          focusFirst(fields);
          return;
        }
        // Platform: rate limit / BUSY / too large / not set up yet → the (friendly) server message.
        const friendly = err.status === 429 || ['BUSY', 'PAYLOAD_TOO_LARGE', 'SETUP_REQUIRED'].includes(String(err.code));
        setErrorText(friendly && err.message ? err.message : GENERIC_ERROR);
      } else {
        setErrorText(GENERIC_ERROR);
      }
      setStatus('error');
    }
  };

  const contactErr = Boolean(errors.contact);
  const sending = status === 'sending';

  return (
    <section id="enquiry" aria-labelledby="enquiry-heading" className="relative py-16 md:py-24 bg-white overflow-hidden scroll-mt-24">
      <div className="max-w-3xl mx-auto px-4 md:px-8">
        <div className="text-center mb-10">
          {v.eyebrow && (
            <p className="text-[#5A6655] font-lato text-[12px] uppercase tracking-[0.2em] font-bold mb-4" style={hold}>
              {v.eyebrow}
            </p>
          )}
          <h2 id="enquiry-heading" className="font-family-edensor text-[#3E4939] text-[36px] md:text-[48px] leading-[1.1] mb-4 uppercase" style={hold}>
            {v.line1} <span className="text-[#887449]">{v.line2Accent}</span>
          </h2>
          <p className="font-lato text-[16px] md:text-[17px] text-[#5A6655] max-w-[560px] mx-auto leading-relaxed" style={hold}>
            {v.intro}
          </p>
        </div>
        <div className="bg-white rounded-[24px] md:rounded-[32px] p-5 sm:p-8 md:p-10 shadow-[0_20px_50px_rgba(62,73,57,0.08)] border border-[#E8E4DC]">
          {status === 'sent' ? (
            <div role="status" className="text-center py-6">
              <CircleCheck size={48} strokeWidth={1.5} className="mx-auto mb-5 text-[#3E4939]" aria-hidden="true" />
              <h3 ref={thanksRef} tabIndex={-1} className="font-family-edensor text-[#3E4939] text-[28px] md:text-[32px] mb-3 focus:outline-none">
                Thank you, {submittedName}
              </h3>
              <p className="font-lato text-[16px] text-[#5A6655] leading-relaxed max-w-[460px] mx-auto" style={hold}>
                {v.thanks}
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate aria-busy={sending} className="relative space-y-6">
              <div>
                <label htmlFor="enquiry-name" className={LABEL}>
                  Name
                </label>
                <input
                  id="enquiry-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={C.name}
                  ref={(el) => {
                    refs.current.name = el;
                  }}
                  value={values.name}
                  onChange={onChange('name')}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={describedBy(Boolean(errors.name) && 'enquiry-name-error')}
                  className={`${INPUT} ${border(Boolean(errors.name))}`}
                />
                {errors.name && (
                  <p id="enquiry-name-error" className={ERR}>
                    {errors.name}
                  </p>
                )}
              </div>
              <div>
                <p id="enquiry-contact-hint" className="font-lato text-sm text-[#5A6655] mb-3">
                  Give us a phone number, an email, or both, so we can reply.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="min-w-0">
                    <label htmlFor="enquiry-phone" className={LABEL}>
                      Phone / WhatsApp
                    </label>
                    <input
                      id="enquiry-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength={C.phone}
                      ref={(el) => {
                        refs.current.phone = el;
                      }}
                      value={values.phone}
                      onChange={onChange('phone')}
                      aria-invalid={Boolean(errors.phone) || contactErr}
                      aria-describedby={describedBy('enquiry-contact-hint', Boolean(errors.phone) && 'enquiry-phone-error', contactErr && 'enquiry-contact-error')}
                      className={`${INPUT} ${border(Boolean(errors.phone) || contactErr)}`}
                    />
                    {errors.phone && (
                      <p id="enquiry-phone-error" className={ERR}>
                        {errors.phone}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="enquiry-email" className={LABEL}>
                      Email
                    </label>
                    <input
                      id="enquiry-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength={C.email}
                      ref={(el) => {
                        refs.current.email = el;
                      }}
                      value={values.email}
                      onChange={onChange('email')}
                      aria-invalid={Boolean(errors.email) || contactErr}
                      aria-describedby={describedBy('enquiry-contact-hint', Boolean(errors.email) && 'enquiry-email-error', contactErr && 'enquiry-contact-error')}
                      className={`${INPUT} ${border(Boolean(errors.email) || contactErr)}`}
                    />
                    {errors.email && (
                      <p id="enquiry-email-error" className={ERR}>
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>
                {errors.contact && (
                  <p id="enquiry-contact-error" className={ERR}>
                    {errors.contact}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="enquiry-message" className={LABEL}>
                  Message
                </label>
                <textarea
                  id="enquiry-message"
                  name="message"
                  rows={5}
                  required
                  maxLength={C.message}
                  ref={(el) => {
                    refs.current.message = el;
                  }}
                  value={values.message}
                  onChange={onChange('message')}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={describedBy('enquiry-message-count', Boolean(errors.message) && 'enquiry-message-error')}
                  className={`${INPUT} ${border(Boolean(errors.message))} resize-y min-h-[140px]`}
                />
                <p id="enquiry-message-count" className="mt-1 font-lato text-xs text-[#5A6655] text-right">
                  {values.message.length}/{C.message}
                </p>
                {errors.message && (
                  <p id="enquiry-message-error" className={ERR}>
                    {errors.message}
                  </p>
                )}
              </div>
              <div aria-hidden="true" className="absolute -left-[10000px] top-0 w-px h-px overflow-hidden">
                <label htmlFor="enquiry-website">Website</label>
                <input
                  id="enquiry-website"
                  name={HONEYPOT_FIELD}
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values.website}
                  onChange={onChange('website')}
                />
              </div>
              {status === 'error' && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 font-lato text-sm text-red-800 leading-relaxed">
                  <p>{errorText}</p>
                  <p className="mt-1">
                    You can also{' '}
                    <a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
                      message us on WhatsApp
                    </a>
                    .
                  </p>
                </div>
              )}
              <div className="text-center pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-3 bg-[#3E4939] hover:bg-[#52624C] disabled:opacity-70 disabled:cursor-wait text-white font-lato font-bold text-[13px] md:text-[14px] uppercase tracking-widest py-4 px-8 rounded-[18px_0_18px_0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]"
                >
                  {sending ? (
                    <>
                      Sending <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Send message <ArrowRight size={18} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
