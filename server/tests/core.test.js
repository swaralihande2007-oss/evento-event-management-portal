import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EVENT_CATEGORIES,
  isValidEmail,
  parsePositiveInt,
  validateEventPayload,
} from '../src/utils/validators.js';
import {
  generateBookingCode,
  signTicketToken,
  verifyTicketToken,
} from '../src/utils/qrHelper.js';

test('validators: isValidEmail validates standard email addresses', () => {
  assert.equal(isValidEmail('aria@evento.app'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(''), false);
});

test('validators: parsePositiveInt rejects zero, negative, and floats', () => {
  assert.equal(parsePositiveInt('3'), 3);
  assert.equal(parsePositiveInt(0), null);
  assert.equal(parsePositiveInt(-5), null);
  assert.equal(parsePositiveInt(2.5), null);
});

test('validators: validateEventPayload checks required fields and category', () => {
  const errors = validateEventPayload({
    title: 'Hi',
    description: 'Too short',
    category: 'Unknown',
    date: 'invalid-date',
    time: '',
    venue: '',
    city: '',
  });
  assert.equal(errors.length, 7);

  const validErrors = validateEventPayload({
    title: 'Midnight Symphony',
    description: 'An immersive live orchestral electronic concert beneath glass domes.',
    category: EVENT_CATEGORIES[1],
    date: '2027-06-15',
    time: '8:00 PM',
    venue: 'The Glass Conservatory',
    city: 'New York',
  });
  assert.equal(validErrors.length, 0);
});

test('qrHelper: signTicketToken and verifyTicketToken verify authentic tickets', () => {
  const bookingCode = generateBookingCode();
  assert.match(bookingCode, /^EVT-\d{4}-[A-F0-9]{6}$/);

  const eventId = '65f000000000000000000001';
  const userId = '65f000000000000000000002';
  const token = signTicketToken({ bookingCode, eventId, userId });

  const mockBooking = { bookingCode, event: eventId, user: userId };
  assert.equal(verifyTicketToken(token, mockBooking), true);
  assert.equal(verifyTicketToken(`${bookingCode}.tampered0000000000000000`, mockBooking), false);
});
