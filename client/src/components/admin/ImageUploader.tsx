/**
 * Image slot: preview + upload/replace (prepared with imageTools, uploaded via
 * adminApi.uploads.image → api.ts apiUpload) + size / shape / transparency
 * warnings. The new URL is handed to `onChange`; the screen saves it.
 */
import { useId, useRef, useState } from 'react';
import { ImageOff, RotateCcw, Trash2, Upload } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import { errorMessage, isApiError } from '@/lib/api';
import { mediaUrl } from '@/lib/asset';
import { ACCEPTED_IMAGE_TYPES, imageBlockers, imageSizeWarnings, prepareImage, type ImageSpec } from './imageTools';
import { btnLink, btnSecondary, cx } from './styles';
import { Spinner } from './ui';

/** Prepare/validation errors are plain Errors with friendly text; API/network errors go through errorMessage. */
export function uploadErrorMessage(e: unknown): string {
  if (isApiError(e)) return e.status === 413 ? 'The image is too large to upload. Choose a smaller image.' : e.message;
  if (e instanceof TypeError) return errorMessage(e);
  if (e instanceof Error && e.message) return e.message;
  return 'The image could not be uploaded. Please try again.';
}

export interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string, meta?: { width: number; height: number; fileId: string }) => void;
  /** last saved value (shows "New image, not saved yet" when different) */
  savedValue?: string;
  spec?: ImageSpec;
  /** built-in image path; enables "Use built-in image" */
  defaultSrc?: string;
  note?: string;
  /** allow removing the image entirely */
  removable?: boolean;
  /** preview box style */
  fit?: 'contain' | 'cover' | 'circle';
  /** preview max height (Tailwind class) */
  previewClass?: string;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}

export default function ImageUploader({
  label,
  value,
  onChange,
  savedValue,
  spec,
  defaultSrc,
  note,
  removable,
  fit = 'contain',
  previewClass = 'max-h-56',
  disabled,
  onBusyChange,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const shown = value || '';
  const changed = savedValue !== undefined && value !== savedValue;
  const isDefault = Boolean(defaultSrc) && value === defaultSrc;

  const setBusyBoth = (b: boolean) => {
    setBusy(b);
    onBusyChange?.(b);
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setWarnings([]);
    setBusyBoth(true);
    try {
      const prepared = await prepareImage(file);
      if (spec) {
        const blockers = imageBlockers(prepared, spec);
        if (blockers.length) {
          setError(`${blockers.join(' ')} Choose another image.`);
          return;
        }
        setWarnings(imageSizeWarnings({ width: prepared.originalWidth, height: prepared.originalHeight }, spec));
      }
      const res = await adminApi.uploads.image(prepared.file);
      setSize({ width: prepared.originalWidth, height: prepared.originalHeight });
      onChange(res.url, { width: prepared.width, height: prepared.height, fileId: res.fileId });
    } catch (e) {
      setError(uploadErrorMessage(e));
    } finally {
      setBusyBoth(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const previewFit = fit === 'cover' ? 'object-cover w-full' : fit === 'circle' ? 'object-cover aspect-square rounded-full w-40' : 'object-contain';

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-(--admin-body)" id={`${id}-label`}>
          {label}
        </p>
        {changed ? (
          <span className="text-xs text-(--admin-warning)">New image, not saved yet</span>
        ) : isDefault ? (
          <span className="text-xs text-(--admin-subtle)">Today's built-in image</span>
        ) : shown ? (
          <span className="text-xs text-(--admin-subtle)">Your uploaded image</span>
        ) : null}
      </div>
      {spec && (
        <p className="mt-0.5 text-xs text-(--admin-subtle)">
          Recommended {spec.width} × {spec.height}px ({spec.ratio}) · JPG, PNG or WebP
          {spec.mustBeTransparent ? ' · transparent background required (PNG or WebP)' : ''}
          {spec.icon ? ' · square, at least 512 × 512px' : ''}
        </p>
      )}
      {note && <p className="mt-0.5 text-xs text-(--admin-subtle)">{note}</p>}

      <div
        className={cx(
          'mt-2 flex items-center justify-center overflow-hidden rounded-lg border border-(--admin-line) p-2',
          'bg-[conic-gradient(var(--admin-hover)_25%,var(--admin-surface)_0_50%,var(--admin-hover)_0_75%,var(--admin-surface)_0)] bg-[length:16px_16px]',
        )}
      >
        {shown ? (
          <img src={mediaUrl(shown, { width: 800 })} alt={`${label} preview`} className={cx('max-w-full', previewClass, previewFit)} loading="lazy" />
        ) : (
          <div className="flex h-28 flex-col items-center justify-center gap-1 text-xs text-(--admin-subtle)">
            <ImageOff size={20} aria-hidden="true" />
            No image chosen
          </div>
        )}
      </div>
      {size && <p className="mt-1 text-xs text-(--admin-subtle)">Uploaded photo · {size.width} × {size.height}px</p>}

      {warnings.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-(--admin-warning)">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-(--admin-danger)">
          {error}
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={btnSecondary} disabled={disabled || busy} onClick={() => inputRef.current?.click()} aria-describedby={`${id}-label`}>
          {busy ? <Spinner size={15} /> : <Upload size={15} aria-hidden="true" />}
          {busy ? 'Preparing image…' : shown ? 'Replace image' : 'Upload image'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="sr-only"
          tabIndex={-1}
          aria-label={`${label} upload`}
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {changed && savedValue !== undefined && (
          <button type="button" className={btnLink} onClick={() => onChange(savedValue)} disabled={busy}>
            <RotateCcw size={14} aria-hidden="true" /> Undo
          </button>
        )}
        {defaultSrc && !isDefault && (
          <button type="button" className={btnLink} onClick={() => onChange(defaultSrc)} disabled={busy}>
            Use built-in image
          </button>
        )}
        {removable && shown && (
          <button type="button" className={cx(btnLink, 'text-(--admin-danger)')} onClick={() => onChange('')} disabled={busy}>
            <Trash2 size={14} aria-hidden="true" /> Remove image
          </button>
        )}
      </div>
    </div>
  );
}
