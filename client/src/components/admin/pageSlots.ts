/**
 * Image slots per page for the Pages editor (from the live slot catalogue in
 * the index chunk). `group` = the admin section the slot is shown in.
 * Storage:
 *  - kind 'image'   → PageContent.images[id] (URL; '' / missing = built-in)
 *  - kind 'gallery' → PageContent.galleries[id] (GalleryItem[])
 *  - kind 'hero' / 'heroSlides' → Heroes via /site-content/heroes
 */
import type { ContentPageKey, GalleryItem, HeroImage } from '@shared/types';
import type { ImageSpec } from './imageTools';

export type SlotFit = 'whole' | 'cover' | 'circle' | 'mask';

interface SlotBase {
  page: ContentPageKey;
  id: string;
  label: string;
  note: string;
  group: string;
  spec: ImageSpec;
  fit: SlotFit;
}
export interface ImageSlot extends SlotBase {
  kind: 'image';
  defaultSrc: string;
  decorative?: boolean;
}
export interface GallerySlot extends SlotBase {
  kind: 'gallery';
  defaults: GalleryItem[];
  min: number;
  max: number;
}
export interface HeroSlot extends SlotBase {
  kind: 'hero';
  heroKey: 'homeHero' | 'checkoutHero';
  defaultSrc: string;
  defaultAlt: string;
}
export interface HeroSlidesSlot extends SlotBase {
  kind: 'heroSlides';
  defaults: HeroImage[];
  min: number;
  max: number;
}
export type PageSlot = ImageSlot | GallerySlot | HeroSlot | HeroSlidesSlot;

const spec = (width: number, height: number, ratio: string, extra: Partial<ImageSpec> = {}): ImageSpec => ({ width, height, ratio, ...extra });

export const CLASSES_SLIDE_DEFAULTS: HeroImage[] = [
  { image: '/images/classes/hero/slide_1_meditation.webp', alt: 'Sakshi seated in meditation outdoors', custom: false },
  { image: '/images/classes/hero/slide_2_camel.webp', alt: 'Sakshi practising camel pose outdoors', custom: false },
  { image: '/images/classes/hero/slide_3_alignment.webp', alt: 'Sakshi practising a standing side stretch outdoors', custom: false },
  { image: '/images/classes/hero/slide_4_balance.webp', alt: 'Sakshi practising an arm balance outdoors', custom: false },
  { image: '/images/classes/hero/slide_5_flexibility.webp', alt: 'Sakshi practising a supported inversion outdoors', custom: false },
];

const ICONS: Array<[string, string]> = [
  ['Asana & Strength', '/images/hatha.webp'],
  ['Pranayama & Breath', '/images/ashtanga-icon.svg'],
  ['Mobility & Flexibility', '/images/prenatal.webp'],
  ['Guided Relaxation', '/images/sound-healing-icon.svg'],
];

export const PAGE_SLOTS: PageSlot[] = [
  // Home
  {
    kind: 'hero',
    page: 'home',
    id: 'homeHero',
    heroKey: 'homeHero',
    label: 'Home hero',
    group: 'Top banner',
    note: 'Transparent PNG or WebP cut-out. Shown whole in all three Home layouts.',
    defaultSrc: '/images/yoga-hero-white.webp',
    defaultAlt: 'Yoga pose',
    spec: spec(1080, 680, 'about 16:10', { mustBeTransparent: true }),
    fit: 'whole',
  },
  ...ICONS.map(
    ([name, src], i): ImageSlot => ({
      kind: 'image',
      page: 'home',
      id: `classIcon${i + 1}`,
      label: `Class icon ${i + 1} (${name})`,
      group: 'Class types',
      note: 'Transparent PNG. Only the shape is used: it is filled with one colour, so any colours in the image are ignored.',
      defaultSrc: src,
      spec: spec(256, 256, '1:1', { mustBeTransparent: true }),
      fit: 'mask',
      decorative: true,
    }),
  ),
  {
    kind: 'image',
    page: 'home',
    id: 'cornerArt1',
    label: 'Corner illustration 1 (right)',
    group: 'Class types',
    note: 'Transparent PNG shown faintly (20%) in the top-right corner of the classes section.',
    defaultSrc: '/images/yoga-class-image-1.webp',
    spec: spec(800, 1000, '4:5'),
    fit: 'whole',
    decorative: true,
  },
  {
    kind: 'image',
    page: 'home',
    id: 'cornerArt2',
    label: 'Corner illustration 2 (left)',
    group: 'Class types',
    note: 'Transparent PNG shown faintly (20%) in the top-left corner of the classes section.',
    defaultSrc: '/images/yoga-class-image-2.webp',
    spec: spec(800, 1000, '4:5'),
    fit: 'whole',
    decorative: true,
  },
  { kind: 'image', page: 'home', id: 'instructor', label: 'Instructor photo', group: 'Meet the founder', note: "Shown whole at its own shape beside Sakshi's story. Keep about 3:2.", defaultSrc: '/images/sakshi.JPG', spec: spec(1600, 1067, '3:2'), fit: 'whole' },
  { kind: 'image', page: 'home', id: 'gallery', label: 'Gallery photo', group: 'Philosophy', note: "Shown whole at its own shape. Keep about the same shape as today's photo.", defaultSrc: '/images/img.webp', spec: spec(1200, 824, 'about 3:2'), fit: 'whole' },
  { kind: 'image', page: 'home', id: 'scheduleAvatar', label: 'Schedule avatar', group: 'Class schedule', note: 'Cropped to a small circle on each class in the schedule.', defaultSrc: '/images/yog_sakshi.jpg', spec: spec(400, 400, '1:1', { cropped: true }), fit: 'circle' },
  // About
  { kind: 'image', page: 'about', id: 'portrait', label: 'About portrait', group: 'Meet Sakshi', note: 'Cropped into a 350×415 frame beside the story.', defaultSrc: '/images/sakshi.JPG', spec: spec(700, 830, '5:6', { cropped: true }), fit: 'cover' },
  {
    kind: 'gallery',
    page: 'about',
    id: 'carousel',
    label: 'About photos',
    group: 'Feature cards',
    note: '2 to 6 photos. The active photo is in the centre, cropped to fill a 3:2 frame.',
    defaults: [
      { src: '/images/client/sakshi-meditation.webp', alt: 'Sakshi seated in meditation among green palms' },
      { src: '/images/client/sakshi-wheel.webp', alt: 'Sakshi practising wheel pose on a mat outdoors' },
      { src: '/images/client/sakshi-side-balance.webp', alt: 'Sakshi practising a side balance on a mat among green palms' },
    ],
    min: 2,
    max: 6,
    spec: spec(1440, 960, '3:2', { cropped: true }),
    fit: 'cover',
  },
  { kind: 'image', page: 'about', id: 'benefitsBack', label: 'Benefits photo (back)', group: 'Benefits', note: 'The larger, rear photo in the benefits section. Cropped to fill.', defaultSrc: '/images/client/sakshi-upper-back-stretch.webp', spec: spec(800, 1200, '2:3', { cropped: true }), fit: 'cover' },
  { kind: 'image', page: 'about', id: 'benefitsFront', label: 'Benefits photo (front)', group: 'Benefits', note: 'The smaller photo in front. Cropped to fill.', defaultSrc: '/images/p-11.webp', spec: spec(816, 1224, '2:3', { cropped: true }), fit: 'cover' },
  { kind: 'image', page: 'about', id: 'intro', label: 'About intro photo', group: 'Our philosophy', note: 'Cropped to a circle.', defaultSrc: '/images/about/sakshi_pranayama.webp', spec: spec(1200, 1200, '1:1', { cropped: true }), fit: 'circle' },
  // Classes
  {
    kind: 'heroSlides',
    page: 'classes',
    id: 'classesSlides',
    label: 'Classes photos',
    group: 'Top banner',
    note: 'Photos cropped to fill the frame. Keep the person in the right 40%, because text covers the left.',
    defaults: CLASSES_SLIDE_DEFAULTS,
    min: 1,
    max: 8,
    spec: spec(1920, 1080, '16:9', { cropped: true }),
    fit: 'cover',
  },
  // Checkout
  {
    kind: 'hero',
    page: 'checkout',
    id: 'checkoutHero',
    heroKey: 'checkoutHero',
    label: 'Checkout hero',
    group: 'Top banner',
    note: 'Transparent PNG or WebP cut-out. Shown whole beside the booking form.',
    defaultSrc: '/images/book.webp',
    defaultAlt: 'Yoga class booking',
    spec: spec(676, 1080, 'about 5:8', { mustBeTransparent: true }),
    fit: 'whole',
  },
  // Contact / FAQ
  { kind: 'image', page: 'contact', id: 'banner', label: 'Contact banner', group: 'Top banner', note: 'Cropped to fill the banner at the top of the Contact page.', defaultSrc: '/images/client/sakshi-contact-riverside.webp', spec: spec(1600, 1067, '3:2', { cropped: true }), fit: 'cover' },
  { kind: 'image', page: 'faq', id: 'banner', label: 'FAQ banner', group: 'FAQ page', note: 'Cropped to fill, focused at 75% across and 25% down.', defaultSrc: '/images/client/faq-garden-meditation.webp', spec: spec(1672, 941, '16:9', { cropped: true }), fit: 'cover' },
  // Site-wide
  { kind: 'image', page: 'site', id: 'headerLogo', label: 'Header logo', group: 'Menu', note: 'Transparent PNG, shown whole in the top bar of every page.', defaultSrc: '/images/header_logo2.png', spec: spec(1200, 530, 'about 9:4'), fit: 'whole' },
  { kind: 'image', page: 'site', id: 'menuLogo', label: 'Menu and footer logo', group: 'Menu', note: 'Transparent PNG, shown whole in the side menu and both footer areas.', defaultSrc: '/images/sidebar_logo.png', spec: spec(1200, 515, 'about 7:3'), fit: 'whole' },
  { kind: 'image', page: 'site', id: 'headerBackground', label: 'Header background', group: 'Menu', note: 'Background pattern behind the top bar. Decorative.', defaultSrc: '/images/header-background-4e5982.png', spec: spec(1440, 112, 'about 13:1', { cropped: true }), fit: 'cover', decorative: true },
  { kind: 'image', page: 'site', id: 'menuBackground', label: 'Side menu background', group: 'Menu', note: 'Behind the phone side menu, under a dark green tint. Cropped to fill.', defaultSrc: '/images/imgi_33_Side-area-bacg-img-2.jpg', spec: spec(450, 1100, 'about 2:5', { cropped: true }), fit: 'cover' },
  { kind: 'image', page: 'site', id: 'footerBackground', label: 'Footer background', group: 'Footer', note: 'Background behind both footer areas. Decorative.', defaultSrc: '/images/footer-background.webp', spec: spec(1920, 1200, '8:5', { cropped: true }), fit: 'cover', decorative: true },
  { kind: 'image', page: 'site', id: 'contactSection', label: 'Contact section photo', group: 'Contact section', note: 'Shown on Home and About beside the contact details. Cropped to fill a portrait frame.', defaultSrc: '/images/contatPage.webp', spec: spec(1200, 1500, '4:5', { cropped: true }), fit: 'cover' },
];

export const slotsFor = (page: ContentPageKey) => PAGE_SLOTS.filter((s) => s.page === page);

export const PAGE_LABELS: Record<ContentPageKey, string> = {
  home: 'Home',
  about: 'About',
  classes: 'Classes',
  checkout: 'Checkout',
  contact: 'Contact',
  faq: 'FAQ',
  blog: 'Blog',
  terms: 'Terms',
  site: 'Site-wide',
};

export const PAGE_PATHS: Record<ContentPageKey, string | null> = {
  home: '/',
  about: '/about',
  classes: '/classes',
  checkout: '/checkout',
  contact: '/contact-us',
  faq: '/faqs',
  blog: '/blog',
  terms: '/terms',
  site: null,
};
