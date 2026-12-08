/** Share links (live chunk `shareLinks-*.js`). OWNER: Public-frontend dev 3. */
export const SITE_URL = 'https://yogsakshi.com';

export interface ShareLink {
  label: 'FB' | 'LI' | 'PI';
  name: string;
  href: string;
}

export function shareLinks(path: string, title: string): ShareLink[] {
  const u = encodeURIComponent(`${SITE_URL}${path}`);
  const d = encodeURIComponent(title);
  return [
    { label: 'FB', name: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'LI', name: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: 'PI', name: 'Share on Pinterest', href: `https://pinterest.com/pin/create/button/?url=${u}&description=${d}` },
  ];
}
