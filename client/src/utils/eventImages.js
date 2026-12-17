export const CATEGORY_IMAGE_MAP = {
  Concerts: {
    photo:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-concert.svg',
  },
  Weddings: {
    photo:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-wedding.svg',
  },
  Birthdays: {
    photo:
      'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-birthday.svg',
  },
  Corporate: {
    photo:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-corporate.svg',
  },
  Festivals: {
    photo:
      'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-festival.svg',
  },
  Galas: {
    photo:
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-gala.svg',
  },
  Workshops: {
    photo:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    fallback: '/images/fallback-corporate.svg',
  },
  Hero: {
    photo:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=85',
    fallback: '/images/fallback-hero.svg',
  },
};

const LEGACY_LOCAL_PATHS = {
  '/images/concert.png': CATEGORY_IMAGE_MAP.Concerts.photo,
  '/images/wedding.png': CATEGORY_IMAGE_MAP.Weddings.photo,
  '/images/birthday.png': CATEGORY_IMAGE_MAP.Birthdays.photo,
  '/images/corporate.png': CATEGORY_IMAGE_MAP.Corporate.photo,
  '/images/festival.png': CATEGORY_IMAGE_MAP.Festivals.photo,
  '/images/gala.png': CATEGORY_IMAGE_MAP.Galas.photo,
  '/images/hero-celebration.png': CATEGORY_IMAGE_MAP.Hero.photo,
};

export function getFallbackImage(category) {
  return CATEGORY_IMAGE_MAP[category]?.fallback || CATEGORY_IMAGE_MAP.Hero.fallback;
}

export function resolveEventImage(imageUrl, category = 'Concerts') {
  if (!imageUrl) {
    return CATEGORY_IMAGE_MAP[category]?.photo || CATEGORY_IMAGE_MAP.Hero.photo;
  }
  if (LEGACY_LOCAL_PATHS[imageUrl]) {
    return LEGACY_LOCAL_PATHS[imageUrl];
  }
  return imageUrl;
}
