/**
 * Popup banner: on/off, show always or only with an offer, desktop + mobile
 * images, alt text, link, button text, desktop/phone preview.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Monitor, Smartphone, X } from 'lucide-react';
import type { PopupBanner } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { isValidPromoLink, mediaUrl } from '@/lib/asset';
import { useApi } from '@/hooks/useApi';
import { useSiteContent } from '@/hooks/useSiteContent';
import { AdminPage, Card, CardTitle, ErrorState, LoadingCards, Notice, Spinner, TextArea, TextInput, Toggle } from '@/components/admin/ui';
import { useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, errorTextCls } from '@/components/admin/styles';
import ImageUploader from '@/components/admin/ImageUploader';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { sameJson } from '@/components/admin/adminFormat';

const L = { alt: 200, button: 30, link: 500 };
const SPECS = {
  desktop: { width: 1200, height: 800, ratio: '3:2' },
  mobile: { width: 1080, height: 1350, ratio: '4:5' },
};
const EMPTY: PopupBanner = { enabled: false, showWith: 'always', desktopImage: '', mobileImage: '', altText: '', linkUrl: '', buttonText: '' };

function pick(b: PopupBanner | undefined): PopupBanner {
  const x = b ?? EMPTY;
  return {
    enabled: Boolean(x.enabled),
    showWith: x.showWith === 'offer' ? 'offer' : 'always',
    desktopImage: x.desktopImage ?? '',
    mobileImage: x.mobileImage ?? '',
    altText: x.altText ?? '',
    linkUrl: x.linkUrl ?? '',
    buttonText: x.buttonText ?? '',
  };
}

export default function AdminPopupBanner() {
  const toast = useToast();
  const { content, refresh: refreshSite } = useSiteContent();
  const remote = useApi((signal) => adminApi.popupBanner.get(signal), []);
  const saved = useMemo(() => (remote.data ? pick(remote.data) : null), [remote.data]);
  const [form, setForm] = useState<PopupBanner | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (saved) setForm(saved);
  }, [saved]);
  const dirty = Boolean(form && saved && !sameJson(form, saved));
  useUnsavedChanges(dirty);

  const errors: Record<string, string> = {};
  if (form) {
    if (form.enabled && !form.desktopImage) errors.desktopImage = 'Add a desktop image before turning the popup on.';
    if (!isValidPromoLink(form.linkUrl.trim())) errors.linkUrl = 'Enter a page on this site starting with / (for example /checkout#your-details) or a full https:// link, with no spaces.';
    if (form.altText.trim().length > L.alt) errors.altText = `Keep it to ${L.alt} characters.`;
    if ((form.desktopImage || form.mobileImage) && !form.altText.trim()) errors.altText = 'Describe what the banner says.';
    if (form.buttonText.trim().length > L.button) errors.buttonText = `Keep it to ${L.button} characters.`;
  }
  const err = (k: string) => (submitted ? errors[k] : undefined);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSubmitted(true);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields first.');
      return;
    }
    setSaving(true);
    try {
      const body: PopupBanner = { ...form, altText: form.altText.trim(), linkUrl: form.linkUrl.trim(), buttonText: form.buttonText.trim() };
      const res = await adminApi.popupBanner.update(body);
      remote.setData(res ?? body);
      setSubmitted(false);
      toast.success('Popup banner saved. Visitors will see the new version on their next visit.');
      void refreshSite();
    } catch (err2) {
      toast.error(errorMessage(err2, 'The banner could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  const offerLive = Boolean(content?.offers?.active);
  const set = (patch: Partial<PopupBanner>) => form && setForm({ ...form, ...patch });

  return (
    <AdminPage title="Popup Banner" subtitle="The offer popup visitors see when they open the website" actions={<HistoryButton onClick={() => setHistoryOpen(true)} />}>
      {remote.loading && !form && <LoadingCards label="Loading popup banner" count={2} />}
      {remote.error && !form && <ErrorState title="Unable to load the popup banner settings." message={remote.error} onRetry={remote.reload} />}
      {form && saved && (
        <form onSubmit={onSubmit} noValidate aria-busy={saving} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="min-w-0 space-y-6">
            <Notice tone="blue" title="How the popup works">
              <ul className="list-disc space-y-1 pl-5 text-(--admin-body)">
                <li>It appears only while it is switched on. Turning it off hides the popup entirely.</li>
                <li>Set “Show” to “Only while an offer is on” to tie it to the offer switch in Pricing &amp; Offers.</li>
                <li>If no image is uploaded, no popup is shown.</li>
                <li>Each visitor sees it at most once every 24 hours. Saving a new banner shows it again to everyone.</li>
                <li>If a link is set, tapping the image or button opens it.</li>
              </ul>
            </Notice>

            <Card>
              <Toggle id="popup-enabled" label="Show popup on the website" checked={form.enabled} onChange={(v) => set({ enabled: v })} description={form.enabled ? 'On: visitors will see the popup.' : 'Off: no popup is shown.'} />
              <fieldset className="mt-5">
                <legend className="text-sm font-medium text-(--admin-body)">Show</legend>
                <p className="text-xs text-(--admin-subtle) mb-2">When the switched-on popup appears.</p>
                <div className="space-y-2">
                  {(
                    [
                      ['always', 'Whenever switched on', 'Shown whenever the switch above is on.'],
                      ['offer', 'Only while an offer is on', `Also needs the offer in Pricing & Offers to be on (it is ${offerLive ? 'ON' : 'OFF'} right now).`],
                    ] as const
                  ).map(([v, label, desc]) => (
                    <label key={v} className={cx('flex gap-3 rounded-lg border p-3 cursor-pointer', form.showWith === v ? 'border-emerald-500/50 bg-emerald-600/10' : 'border-(--admin-line)')}>
                      <input type="radio" name="popup-show-with" className="mt-0.5 shrink-0 accent-emerald-500" checked={form.showWith === v} onChange={() => set({ showWith: v })} />
                      <span>
                        <span className="block text-sm font-medium text-(--admin-fg)">{label}</span>
                        <span className="block text-xs text-(--admin-subtle)">{desc}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </Card>

            <Card>
              <CardTitle description="The picture is always shown whole, never cropped.">Images</CardTitle>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <ImageUploader
                    label="Desktop image"
                    value={form.desktopImage}
                    savedValue={saved.desktopImage}
                    onChange={(url) => set({ desktopImage: url })}
                    spec={SPECS.desktop}
                    note="Landscape. Screens 640px and wider (laptops, tablets)."
                    removable
                    onBusyChange={(b) => setUploading((n) => n + (b ? 1 : -1))}
                  />
                  {err('desktopImage') && <p className={errorTextCls}>{err('desktopImage')}</p>}
                  {!form.desktopImage && <p className="mt-1 text-xs text-(--admin-warning)">No desktop image. With no image uploaded, no popup is shown.</p>}
                </div>
                <div>
                  <ImageUploader
                    label="Mobile image (optional)"
                    value={form.mobileImage}
                    savedValue={saved.mobileImage}
                    onChange={(url) => set({ mobileImage: url })}
                    spec={SPECS.mobile}
                    note="Portrait. Phones narrower than 640px."
                    removable
                    onBusyChange={(b) => setUploading((n) => n + (b ? 1 : -1))}
                  />
                  {!form.mobileImage && <p className="mt-1 text-xs text-(--admin-subtle)">No mobile image. Phones will show the desktop image instead.</p>}
                </div>
              </div>
            </Card>

            <Card>
              <div className="space-y-5">
                <TextArea
                  id="popup-alt"
                  label="Alt text"
                  rows={2}
                  value={form.altText}
                  onChange={(v) => set({ altText: v })}
                  limit={L.alt}
                  error={err('altText')}
                  placeholder="e.g. Festive offer: pay for 1 month, practise for 3. Ends 30 November"
                  hint="Describe what the banner says. Screen readers cannot read text inside an image, so include the offer and dates."
                />
                <TextInput id="popup-link" label="Link" optional value={form.linkUrl} onChange={(v) => set({ linkUrl: v })} limit={L.link} error={err('linkUrl')} placeholder="/checkout#your-details" hint="Where tapping the banner goes. Leave empty for an information-only popup." />
                <TextInput id="popup-button" label="Button text" optional value={form.buttonText} onChange={(v) => set({ buttonText: v })} limit={L.button} error={err('buttonText')} placeholder="Book your class" hint="Shown as a button under the image when a link is set. Leave empty for no button." />
              </div>
            </Card>

            <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 flex flex-wrap items-center justify-end gap-3 border-t sm:border sm:rounded-xl border-(--admin-line)/50 bg-(--admin-surface)/95 backdrop-blur p-4">
              <span className={cx('text-xs mr-auto', dirty ? 'text-(--admin-warning)' : 'text-(--admin-subtle)')} role="status">
                {uploading > 0 ? 'Preparing images...' : dirty ? 'Unsaved changes' : 'No unsaved changes'}
              </span>
              {dirty && (
                <button type="button" className={btnSecondary} onClick={() => setForm(saved)}>
                  Discard
                </button>
              )}
              <button type="submit" className={btnPrimary} disabled={!dirty || saving || uploading > 0}>
                {saving && <Spinner size={16} />}
                {saving ? 'Saving...' : 'Save popup banner'}
              </button>
            </div>
          </div>

          <aside className="xl:sticky xl:top-24 self-start rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Preview</p>
              <div role="group" aria-label="Preview size" className="flex gap-1">
                {(
                  [
                    ['desktop', Monitor, 'Desktop'],
                    ['mobile', Smartphone, 'Phone'],
                  ] as const
                ).map(([d, Icon, label]) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={device === d}
                    onClick={() => setDevice(d)}
                    className={cx('inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer', device === d ? 'bg-emerald-600/15 text-(--admin-accent)' : 'text-(--admin-muted) hover:bg-(--admin-hover)')}
                  >
                    <Icon size={13} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            </div>
            <PopupPreview banner={form} device={device} />
            {!form.enabled && <p className="mt-2 text-xs text-(--admin-subtle)">The popup is switched off, so visitors won't see it.</p>}
            {form.enabled && form.showWith === 'offer' && !offerLive && <p className="mt-2 text-xs text-(--admin-warning)">The offer is off right now, so the popup is hidden until it is switched on.</p>}
          </aside>
        </form>
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="popup-banner" title="Popup banner changes" dirty={dirty} onRestored={() => remote.reload()} />
    </AdminPage>
  );
}

function PopupPreview({ banner, device }: { banner: PopupBanner; device: 'desktop' | 'mobile' }) {
  const src = device === 'mobile' ? banner.mobileImage || banner.desktopImage : banner.desktopImage || banner.mobileImage;
  return (
    <div className={cx('relative mx-auto flex items-center justify-center overflow-hidden rounded-lg bg-[#3E4939]/80 p-4', device === 'mobile' ? 'aspect-[9/16] max-w-[15rem]' : 'aspect-[16/10] w-full')}>
      {src ? (
        <div className="relative w-full rounded-lg bg-white p-1.5 shadow-2xl">
          <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#3E4939] shadow" aria-hidden="true">
            <X size={12} />
          </span>
          <img src={mediaUrl(src, { width: 800 })} alt={banner.altText || 'Popup banner preview'} className="w-full rounded-md object-contain" />
          {banner.buttonText && banner.linkUrl && <span className="mt-1.5 block rounded-md bg-[#3E4939] py-1.5 text-center text-xs font-semibold uppercase tracking-wider text-white">{banner.buttonText}</span>}
        </div>
      ) : (
        <p className="text-xs text-white/80">No image: no popup is shown.</p>
      )}
    </div>
  );
}
