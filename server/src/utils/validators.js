const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

export function isNonEmptyString(value, minLength = 1) {
  return typeof value === 'string' && value.trim().length >= minLength;
}

export function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

export function parsePositiveInt(value, fallback = null) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) return fallback;
  return num;
}

export function parseNonNegativeNumber(value, fallback = null) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

export const EVENT_CATEGORIES = [
  'Weddings',
  'Concerts',
  'Birthdays',
  'Corporate',
  'Festivals',
  'Galas',
  'Workshops',
];

export function validateEventPayload(body, { partial = false } = {}) {
  const errors = [];

  if (!partial || body.title !== undefined) {
    if (!isNonEmptyString(body.title, 3)) {
      errors.push('Event title must be at least 3 characters long.');
    }
  }

  if (!partial || body.description !== undefined) {
    if (!isNonEmptyString(body.description, 20)) {
      errors.push('Event description must be at least 20 characters long.');
    }
  }

  if (!partial || body.category !== undefined) {
    if (!EVENT_CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`);
    }
  }

  if (!partial || body.date !== undefined) {
    const parsedDate = new Date(body.date);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Please provide a valid event date.');
    }
  }

  if (!partial || body.time !== undefined) {
    if (!isNonEmptyString(body.time, 2)) {
      errors.push('Please provide an event start time.');
    }
  }

  if (!partial || body.venue !== undefined) {
    if (!isNonEmptyString(body.venue, 2)) {
      errors.push('Venue name is required.');
    }
  }

  if (!partial || body.city !== undefined) {
    if (!isNonEmptyString(body.city, 2)) {
      errors.push('City is required.');
    }
  }

  return errors;
}
