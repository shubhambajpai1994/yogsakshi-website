/**
 * Live "SmartLink" used by the popup banner and the offer strip: an internal "/path" becomes a
 * <button type="button"> that navigates (and calls onFollow), anything else an external
 * <a target="_blank">. OWNER: Public-frontend dev.
 */
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

export default function SmartLink({
  link,
  onFollow,
  className,
  label,
  children,
}: {
  link: string;
  onFollow?: () => void;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  if (link.startsWith('/')) {
    return (
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          onFollow?.();
          void navigate(link);
        }}
        className={className}
      >
        {children}
      </button>
    );
  }
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" aria-label={label} onClick={onFollow} className={className}>
      {children}
    </a>
  );
}
