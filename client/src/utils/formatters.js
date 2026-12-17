export function formatEventDate(dateInput, options = {}) {
  if (!dateInput) return 'TBA';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  if (num === 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function getEventAvailability(event) {
  const total = Number(event?.totalCapacity || 0);
  const sold = Number(event?.ticketsSold || 0);
  const remaining = Math.max(0, total - sold);
  const percentSold = total > 0 ? Math.min(100, Math.round((sold / total) * 100)) : 0;
  return { total, sold, remaining, percentSold, isSoldOut: total > 0 && remaining === 0 };
}

export const CATEGORY_COLORS = {
  Weddings: 'bg-blush-100 text-plum border-blush-300',
  Concerts: 'bg-lavender text-plum border-lilac/50',
  Birthdays: 'bg-blush-200/80 text-plum border-blush-300',
  Corporate: 'bg-lavender-100 text-plum border-lavender-300',
  Festivals: 'bg-lavender text-plum border-lilac/60',
  Galas: 'bg-blush-100 text-plum border-blush-300',
  Workshops: 'bg-lavender-100 text-plum border-lavender-300',
};
