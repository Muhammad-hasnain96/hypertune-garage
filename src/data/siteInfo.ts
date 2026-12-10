export const SITE_INFO = {
  brandName: 'HYPER TUNE',
  domain: 'HYPERTUNEGARAGE.PK',
  city: 'ISLAMABAD',
  phoneDisplay: '+92 333 0177717',
  phoneHref: 'tel:+923330177717',
  whatsappNumber: '923330177717',
  email: 'service@hypertunegarage.pk',
  hours: 'Sat - Thu: 10:00 AM - 10:00 PM',
  offDay: 'Friday Off',
  islamabadAddress: 'Plot 14, Main Service Road, Sector O-9, Islamabad, Pakistan',
  rawalpindiAddress: 'Rawalpindi Hub — Bahria Town / GT Road (Coming Soon)',
  socials: {
    facebook: 'https://facebook.com/hypertunegarage',
    instagram: 'https://instagram.com/hypertunegarage',
    tiktok: 'https://tiktok.com/@hypertunegarage',
    youtube: 'https://youtube.com/@hypertunegarage',
  },
  popularSearches: [
    'Engine Overhaul',
    'PPF Studio',
    'Prius Battery',
    'Oil Change',
    'Wheel Alignment',
  ],
};

export function getWhatsAppUrl(message: string): string {
  return `https://wa.me/${SITE_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
