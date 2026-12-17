import express from 'express';
import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendEmail } from '../config/mailer.js';
import { isNonEmptyString, isValidEmail, sanitizeText } from '../utils/validators.js';

const router = express.Router();

// POST /api/contact - Submit public contact form
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const subject = sanitizeText(req.body.subject);
    const message = sanitizeText(req.body.message);

    if (!isNonEmptyString(name, 2)) {
      return res.status(400).json({ message: 'Please enter your name.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!isNonEmptyString(subject, 3)) {
      return res.status(400).json({ message: 'Please enter a subject.' });
    }
    if (!isNonEmptyString(message, 10)) {
      return res.status(400).json({ message: 'Message must be at least 10 characters.' });
    }

    const saved = await ContactMessage.create({ name, email, subject, message });

    await sendEmail({
      to: email,
      subject: `We received your Evénto inquiry: ${subject}`,
      text: `Hi ${name},\n\nThank you for contacting Evénto. Our concierge team received your message and will reply shortly.\n\nReference ID: ${saved._id}`,
      html: `<p>Hi <strong>${name}</strong>,</p><p>Thank you for contacting Evénto. Our concierge team received your inquiry (<em>${subject}</em>) and will respond shortly.</p>`,
    });

    res.status(201).json({
      message: 'Message sent! Our concierge team will respond within 24 hours.',
      contactMessage: saved,
    });
  })
);

export default router;
