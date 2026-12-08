/**
 * Social circle links (Instagram, Facebook, YouTube, LinkedIn — live order), lucide icons size 18.
 * Variants match the live class strings: light (founder), drawer (bg-white/20), footer (bg-white/15).
 * OWNER: Public-frontend dev.
 */
import { Facebook, Instagram, Linkedin, Youtube, type LucideIcon } from 'lucide-react';
import type { SocialLinks as SocialLinksType } from '@shared/types';

const NETWORKS: Array<{ key: keyof SocialLinksType; name: string; icon: LucideIcon }> = [
  { key: 'instagram', name: 'Instagram', icon: Instagram },
  { key: 'facebook', name: 'Facebook', icon: Facebook },
  { key: 'youtube', name: 'YouTube', icon: Youtube },
  { key: 'linkedin', name: 'LinkedIn', icon: Linkedin },
];

/** Configured social links in live order (empty URLs skipped). */
export function socialList(socials: SocialLinksType) {
  return NETWORKS.filter((n) => socials[n.key]).map((n) => ({ name: n.name, href: socials[n.key], icon: n.icon }));
}

const CIRCLE = {
  light:
    'w-11 h-11 rounded-full bg-[#F5F3EE] flex items-center justify-center text-[#3E4939] hover:bg-[#3E4939] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3E4939]',
  drawer:
    'w-11 h-11 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
  footer:
    'w-11 h-11 rounded-full bg-white/15 flex items-center justify-center text-white hover:bg-white/25 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
} as const;

export function SocialCircles({ socials, variant }: { socials: SocialLinksType; variant: keyof typeof CIRCLE }) {
  return (
    <>
      {socialList(socials).map(({ name, href, icon: Icon }) => (
        <a key={name} href={href} aria-label={name} target="_blank" rel="noopener noreferrer" className={CIRCLE[variant]}>
          <Icon size={18} aria-hidden="true" />
        </a>
      ))}
    </>
  );
}
