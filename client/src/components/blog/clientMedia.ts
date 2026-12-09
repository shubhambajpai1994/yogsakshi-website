/**
 * Client photography (live chunk `clientMedia-*.js`, docs/_spec/05-blog.md "Shared helpers").
 * Local copy for Blog / Contact / FAQs (spec suggests lib/clientMedia.ts; kept here to stay
 * inside this page group's files). OWNER: Public-frontend dev 3.
 */
export interface ClientImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export const clientMedia = {
  upperBackStretch: { src: '/images/client/sakshi-upper-back-stretch.webp', alt: 'Sakshi practising an upper-body back stretch outdoors', width: 800, height: 1200 },
  contactBanner: { src: '/images/client/sakshi-contact-riverside.webp', alt: 'Sakshi meditating beside a river with palms resting on her knees', width: 1600, height: 1067 },
  faqBanner: { src: '/images/client/faq-garden-meditation.webp', alt: 'Woman meditating in a sunlit tropical garden', width: 1672, height: 941 },
  meditation: { src: '/images/client/sakshi-meditation.webp', alt: 'Sakshi seated in meditation among green palms', width: 1440, height: 960 },
  wheel: { src: '/images/client/sakshi-wheel.webp', alt: 'Sakshi practising wheel pose on a mat outdoors', width: 1440, height: 960 },
  sideBalance: { src: '/images/client/sakshi-side-balance.webp', alt: 'Sakshi practising a side balance on a mat among green palms', width: 1440, height: 960 },
  tree: { src: '/images/client/sakshi-tree.webp', alt: 'Sakshi balancing in tree pose beside a river', width: 800, height: 1200 },
} satisfies Record<string, ClientImage>;

/** Blog image: blank or the retired list placeholder → the meditation photo, else unchanged. */
export function blogImage(src: string | null | undefined): string {
  return !src?.trim() || src.split(/[?#]/)[0] === '/images/blog/imgi_2_blog-list-img1.jpg' ? clientMedia.meditation.src : src;
}

/** Alt text rule shared by list + detail. */
export function blogImageAlt(src: string | null | undefined, title: string): string {
  return blogImage(src) === clientMedia.meditation.src ? clientMedia.meditation.alt : title;
}
