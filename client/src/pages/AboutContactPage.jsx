import { useState } from 'react';
import { CheckCircle2, ChevronDown, Mail, MapPin, Phone, Send } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

const FAQS = [
  {
    q: 'How do Evénto digital QR tickets work?',
    a: 'Every confirmed booking receives a unique Booking ID (EVT-YYYY-XXXXXX) and a signed QR pass. View or download your pass from My Bookings and present it at the entrance.',
  },
  {
    q: 'Is payment charged during checkout?',
    a: 'Evénto runs a Demo Booking Flow when external payment processors are unconfigured. Confirming a booking persists real database records and updates ticket availability without charging a card.',
  },
  {
    q: 'Can I host my own events?',
    a: 'Yes! Sign up with an Organizer account to create events, upload photography, manage ticket tiers, and verify guest passes.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Confirmed bookings that have not yet been checked in can be cancelled directly from My Bookings, automatically restoring ticket capacity.',
  },
];

export default function AboutContactPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.submitContact({ name, email, subject, message });
      toast.success(res.message);
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      toast.error(err.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="surface-soft p-8 sm:p-10">
        <span className="badge-pill bg-white">About Evénto</span>
        <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold text-plum sm:text-4xl">
          Discover. Plan. Celebrate.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-plum-700 sm:text-base">
          Evénto brings together thoughtful hosts and excited guests for weddings, concerts, milestone birthdays, corporate gatherings, and open-air festivals.
        </p>
      </section>

      <section id="contact" className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="surface-card p-6 sm:p-8 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-plum">Contact Us</h2>
          <p className="mt-1 text-sm text-plum-500">Questions or event inquiries? Send us a message.</p>

          {submitted && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Message received! Our concierge team will respond shortly.</span>
            </div>
          )}

          <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="mb-1 block text-xs font-medium text-plum-700">
                  Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="mb-1 block text-xs font-medium text-plum-700">
                  Email *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="mb-1 block text-xs font-medium text-plum-700">
                Subject *
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1 block text-xs font-medium text-plum-700">
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="input-field"
              />
            </div>

            <button type="submit" disabled={sending} className="btn-dark w-full py-3">
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-4 border-t border-lavender-200 pt-5 text-xs text-plum-500">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-lilac-700" />
              concierge@evento.app
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-lilac-700" />
              +1 (212) 555-0188
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-lilac-700" />
              New York, NY
            </span>
          </div>
        </div>

        <div className="surface-card p-6 sm:p-8 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-plum">Frequently Asked Questions</h2>
          <div className="mt-5 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="overflow-hidden rounded-2xl border border-lavender-200 bg-offwhite">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left font-display text-sm font-bold text-plum"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-plum-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-lavender-200/70 px-4 py-3.5 text-xs leading-relaxed text-plum-700">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
