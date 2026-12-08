/**
 * Class days + daily batches editor (PUT /class-schedule/group) with live
 * validation and a preview of the weekly timetable.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ClassBatch, ClassSchedule } from '@shared/types';
import { adminApi } from '@/lib/adminApi';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/hooks/useApi';
import { useSiteContent } from '@/hooks/useSiteContent';
import { AdminPage, Card, CardTitle, ErrorState, LoadingCards, Notice, Spinner } from '@/components/admin/ui';
import { useToast, useUnsavedChanges } from '@/components/admin/AdminProviders';
import { btnPrimary, btnSecondary, cx, errorTextCls, iconBtnDanger, inputCls, inputErrorCls } from '@/components/admin/styles';
import ContentHistoryPanel, { HistoryButton } from '@/components/admin/ContentHistoryPanel';
import { sameJson } from '@/components/admin/adminFormat';

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const MAX_BATCHES = 8;
const INFO_MAX = 150;
const INFO_PRESETS = ['Certified Yoga Instructor', 'Sakshi (Holistic Wellness Coach)'];

/** "6:30 PM" → minutes after midnight (NaN when invalid). */
export function labelToMinutes(label: string): number {
  const m = /^(1[0-2]|[1-9]):([0-5][0-9]) (AM|PM)$/.exec(label.trim());
  if (!m) return NaN;
  return ((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
}
export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  return `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
const labelToInput = (label: string) => {
  const m = labelToMinutes(label);
  return Number.isNaN(m) ? '' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const inputToLabel = (v: string) => {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return m ? minutesToLabel(Number(m[1]) * 60 + Number(m[2])) : '';
};
/** Live slot rule: "6:00 - 7:00 AM", "11:30 AM - 12:30 PM". */
export function slotFor(time: string): string {
  const start = labelToMinutes(time);
  const end = minutesToLabel((start + 60) % 1440);
  const head = time.endsWith(end.slice(-2)) ? time.slice(0, -3) : time;
  return `${head} - ${end}`;
}

interface Errors {
  days?: string;
  batches?: string;
  rows: Record<number, { time?: string; info?: string }>;
}

function validate(s: ClassSchedule): Errors {
  const e: Errors = { rows: {} };
  if (!s.days.length) e.days = 'Select at least one class day.';
  if (s.batches.length < 1 || s.batches.length > MAX_BATCHES) e.batches = `Add between 1 and ${MAX_BATCHES} batches.`;
  const seen = new Map<string, number>();
  s.batches.forEach((b, i) => {
    const row: { time?: string; info?: string } = {};
    const min = labelToMinutes(b.time);
    if (Number.isNaN(min)) row.time = 'Choose a start time.';
    else if (min > 23 * 60) row.time = 'A 60-minute session must finish by midnight (latest start 11:00 PM).';
    else if (seen.has(b.time)) row.time = 'Each batch needs a different start time.';
    seen.set(b.time, i);
    if (!b.info.trim()) row.info = 'Write who teaches this batch.';
    else if (b.info.trim().length > INFO_MAX) row.info = `Keep it to ${INFO_MAX} characters.`;
    if (row.time || row.info) e.rows[i] = row;
  });
  return e;
}
const hasErrors = (e: Errors) => Boolean(e.days || e.batches || Object.keys(e.rows).length);

/** Normalised payload: days in week order, batches sorted with derived slots. */
function normalise(s: ClassSchedule): ClassSchedule {
  return {
    days: WEEK_DAYS.filter((d) => s.days.includes(d)),
    batches: [...s.batches]
      .map((b) => ({ time: b.time, info: b.info.trim(), slot: slotFor(b.time) }))
      .sort((a, b) => labelToMinutes(a.time) - labelToMinutes(b.time)),
  };
}

export default function AdminClassSchedule() {
  const toast = useToast();
  const { refresh: refreshSite } = useSiteContent();
  const remote = useApi((signal) => adminApi.schedule.get(signal), []);
  const saved = useMemo<ClassSchedule | null>(() => (remote.data ? { days: remote.data.days ?? [], batches: (remote.data.batches ?? []).map((b) => ({ time: b.time, info: b.info, slot: b.slot })) } : null), [remote.data]);
  const [form, setForm] = useState<ClassSchedule | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (saved) setForm(saved);
  }, [saved]);
  const dirty = Boolean(form && saved && !sameJson(normalise(form), normalise(saved)));
  useUnsavedChanges(dirty);

  const errors = form ? validate(form) : { rows: {} };
  const showErr = submitted;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSubmitted(true);
    if (hasErrors(validate(form))) {
      toast.error('Check the highlighted fields.');
      return;
    }
    setSaving(true);
    try {
      const res = await adminApi.schedule.update(normalise(form));
      remote.setData(res ?? normalise(form));
      setSubmitted(false);
      toast.success('Schedule saved. The website and new bookings use these days and batches.');
      void refreshSite();
    } catch (err) {
      toast.error(errorMessage(err, 'Unable to save the class schedule.'));
    } finally {
      setSaving(false);
    }
  }

  const setBatch = (i: number, patch: Partial<ClassBatch>) => setForm((f) => (f ? { ...f, batches: f.batches.map((b, j) => (j === i ? { ...b, ...patch } : b)) } : f));
  const addBatch = () =>
    setForm((f) => {
      if (!f) return f;
      const last = f.batches.reduce((m, b) => Math.max(m, labelToMinutes(b.time) || 0), 5 * 60);
      const next = Math.min(23 * 60, last + 60);
      return { ...f, batches: [...f.batches, { time: minutesToLabel(next), info: INFO_PRESETS[0], slot: '' }] };
    });

  return (
    <AdminPage title="Class Schedule Dashboard" subtitle="Online group yoga · Live on Zoom · All times IST · 60 minutes each" actions={<HistoryButton onClick={() => setHistoryOpen(true)} />}>
      {remote.loading && !form && <LoadingCards label="Loading schedule" count={2} />}
      {remote.error && !form && <ErrorState title="Unable to load the class schedule." message={remote.error} onRetry={remote.reload} />}
      {form && (
        <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="space-y-6">
            <Card>
              <fieldset>
                <legend className="font-bold mb-1 text-(--admin-fg)">Class days</legend>
                <p className="mb-3 text-sm text-(--admin-muted)">Every batch runs on each selected day.</p>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((d) => {
                    const on = form.days.includes(d);
                    return (
                      <label
                        key={d}
                        className={cx(
                          'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer transition-colors',
                          on ? 'border-emerald-500/50 bg-emerald-600/10 text-(--admin-accent)' : 'border-(--admin-line) text-(--admin-muted)',
                        )}
                      >
                        <input type="checkbox" className="accent-emerald-500" checked={on} onChange={() => setForm({ ...form, days: on ? form.days.filter((x) => x !== d) : [...form.days, d] })} />
                        {d}
                      </label>
                    );
                  })}
                </div>
                {showErr && errors.days && <p className={errorTextCls}>{errors.days}</p>}
              </fieldset>
            </Card>

            <Card>
              <CardTitle
                description="Each batch runs for 60 minutes on every selected class day. Batches are put in time order when you save."
                actions={
                  <button type="button" className={btnSecondary} onClick={addBatch} disabled={form.batches.length >= MAX_BATCHES}>
                    <Plus size={16} aria-hidden="true" /> Add batch
                  </button>
                }
              >
                Daily batches
              </CardTitle>
              {showErr && errors.batches && <p className={cx(errorTextCls, 'mb-3')}>{errors.batches}</p>}
              <ol className="space-y-3">
                {form.batches.map((b, i) => {
                  const rowErr = showErr ? errors.rows[i] : undefined;
                  return (
                    <li key={i} className="rounded-lg border border-(--admin-line)/60 bg-(--admin-surface) p-3 sm:p-4">
                      <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-start">
                        <div>
                          <label htmlFor={`batch-time-${i}`} className="block text-xs text-(--admin-muted) mb-1">
                            Start time (IST)
                          </label>
                          <input
                            id={`batch-time-${i}`}
                            type="time"
                            step={300}
                            max="23:00"
                            value={labelToInput(b.time)}
                            onChange={(e) => setBatch(i, { time: inputToLabel(e.target.value) })}
                            aria-invalid={rowErr?.time ? true : undefined}
                            aria-describedby={`batch-slot-${i}`}
                            className={cx(inputCls, rowErr?.time && inputErrorCls)}
                          />
                          <p id={`batch-slot-${i}`} className="mt-1 text-xs text-(--admin-subtle)">
                            {Number.isNaN(labelToMinutes(b.time)) ? '—' : slotFor(b.time)}
                          </p>
                          {rowErr?.time && <p className={errorTextCls}>{rowErr.time}</p>}
                        </div>
                        <div className="min-w-0">
                          <label htmlFor={`batch-info-${i}`} className="block text-xs text-(--admin-muted) mb-1">
                            Instructor
                          </label>
                          <input
                            id={`batch-info-${i}`}
                            list="instructor-presets"
                            value={b.info}
                            maxLength={INFO_MAX + 20}
                            onChange={(e) => setBatch(i, { info: e.target.value })}
                            aria-invalid={rowErr?.info ? true : undefined}
                            className={cx(inputCls, rowErr?.info && inputErrorCls)}
                            placeholder="Certified Yoga Instructor"
                          />
                          {rowErr?.info && <p className={errorTextCls}>{rowErr.info}</p>}
                        </div>
                        <button
                          type="button"
                          className={cx(iconBtnDanger, 'sm:mt-5 justify-self-end')}
                          onClick={() => setForm({ ...form, batches: form.batches.filter((_, j) => j !== i) })}
                          disabled={form.batches.length <= 1}
                          aria-label={`Remove batch ${i + 1}`}
                          title="Remove batch"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <datalist id="instructor-presets">
                {INFO_PRESETS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </Card>

            <Notice tone="blue">
              A change applies to new bookings only. Clients who already paid keep their batch. If you change a time, tell your current clients yourself.
            </Notice>

            <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 flex flex-wrap items-center justify-end gap-3 border-t sm:border sm:rounded-xl border-(--admin-line)/50 bg-(--admin-surface)/95 backdrop-blur p-4">
              <span className={cx('text-xs mr-auto', dirty ? 'text-(--admin-warning)' : 'text-(--admin-subtle)')} role="status">
                {dirty ? 'Unsaved changes' : 'No unsaved changes'}
              </span>
              {dirty && (
                <button type="button" className={btnSecondary} onClick={() => saved && setForm(saved)}>
                  Discard
                </button>
              )}
              <button type="submit" className={btnPrimary} disabled={saving || !dirty}>
                {saving && <Spinner size={16} />}
                {saving ? 'Saving…' : 'Save schedule'}
              </button>
            </div>
          </div>

          <div className="xl:sticky xl:top-24 self-start">
            <SchedulePreview schedule={normalise({ ...form, batches: form.batches.filter((b) => !Number.isNaN(labelToMinutes(b.time))) })} />
          </div>
        </form>
      )}
      <ContentHistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} entity="class-schedule" title="Schedule changes" dirty={dirty} onRestored={() => remote.reload()} />
    </AdminPage>
  );
}

/** Weekly timetable preview in the public site colours. */
function SchedulePreview({ schedule }: { schedule: ClassSchedule }) {
  return (
    <section aria-label="Preview of the weekly schedule" className="rounded-xl border border-(--admin-line)/50 bg-(--admin-raised) p-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-(--admin-subtle)">Preview · Classes page timetable</p>
      <div className="overflow-x-auto rounded-lg bg-[#F5F3EE] p-3 text-[#3E4939]">
        <p className="font-family-edensor text-center text-xl">
          WEEKLY <span className="text-[#B8A47E]">CLASS SCHEDULE</span>
        </p>
        <table className="mt-3 w-full min-w-[22rem] border-collapse text-[11px]">
          <thead>
            <tr>
              <th scope="col" className="border border-[#E8E4DC] bg-[#3E4939] px-1.5 py-1 text-left text-white">
                Time
              </th>
              {WEEK_DAYS.map((d) => (
                <th key={d} scope="col" className="border border-[#E8E4DC] bg-[#3E4939] px-1 py-1 text-white">
                  {d.slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schedule.batches.map((b, i) => (
              <tr key={`${b.time}-${i}`}>
                <th scope="row" className="border border-[#E8E4DC] bg-white px-1.5 py-1 text-left font-semibold whitespace-nowrap">
                  {b.slot}
                </th>
                {WEEK_DAYS.map((d) => (
                  <td key={d} className={cx('border border-[#E8E4DC] px-1 py-1 text-center', schedule.days.includes(d) ? 'bg-white' : 'bg-[#E8E4DC]/50 text-[#7A8B6E]')}>
                    {schedule.days.includes(d) ? '●' : '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-3 space-y-1 text-xs">
          {schedule.batches.map((b, i) => (
            <li key={`${b.time}-${i}`}>
              <strong>{b.time}</strong> · {b.info || '—'}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-[#5A6655]">Checkout batch choices: {schedule.batches.map((b) => b.time).join(', ') || '—'}</p>
      </div>
    </section>
  );
}
