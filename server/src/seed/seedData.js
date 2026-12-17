import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { generateBookingCode, signTicketToken } from '../utils/qrHelper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(18, 0, 0, 0);
  return d;
}

async function seedDatabase() {
  await connectDatabase();

  console.log('Seeding Evénto database...');

  const passwordHash = await bcrypt.hash('Evento@123', 10);

  const demoUsersData = [
    {
      name: 'Aria Vance',
      email: 'user@evento.app',
      role: 'user',
      city: 'New York',
      phone: '+1 (212) 555-0148',
      bio: 'Music enthusiast, art collector, and celebration planner.',
    },
    {
      name: 'Julian Mercer',
      email: 'organizer@evento.app',
      role: 'organizer',
      city: 'San Francisco',
      phone: '+1 (415) 555-0192',
      organizationName: 'Luminary Productions',
      bio: 'Curating unforgettable concerts, galas, and bespoke celebrations since 2019.',
    },
    {
      name: 'Elena Rostova',
      email: 'elena.events@evento.app',
      role: 'organizer',
      city: 'Chicago',
      phone: '+1 (312) 555-0174',
      organizationName: 'Velvet & Vine Weddings',
      bio: 'Luxury wedding atelier & milestone celebration designers.',
    },
    {
      name: 'Marcus Sterling',
      email: 'admin@evento.app',
      role: 'admin',
      city: 'New York',
      phone: '+1 (212) 555-0101',
      organizationName: 'Evénto HQ',
      bio: 'Platform operations & trust lead at Evénto.',
    },
  ];

  const usersByEmail = {};
  for (const u of demoUsersData) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create({ ...u, passwordHash });
    }
    usersByEmail[u.email] = user;
  }

  const organizer1 = usersByEmail['organizer@evento.app'];
  const organizer2 = usersByEmail['elena.events@evento.app'];
  const attendee = usersByEmail['user@evento.app'];

  const sampleEvents = [
    {
      title: 'Midnight Symphony & Neon Lights',
      subtitle: 'An immersive live orchestral electronic concert beneath glass domes',
      description:
        'Experience a breathtaking fusion of a 40-piece philharmonic orchestra and pioneering electronic producers. Featuring spatial 360-degree lighting architecture, curated midnight cocktails, and an unforgettable acoustic journey inside the Conservatory Atrium.',
      category: 'Concerts',
      tags: ['Live Music', 'Orchestral', 'VIP Lounge', 'Nightlife'],
      date: daysFromNow(8),
      time: '8:30 PM',
      duration: '4 hours',
      venue: 'The Glass Conservatory',
      address: '420 Hudson River Pier',
      city: 'New York',
      coordinates: { lat: 40.7421, lng: -74.0094 },
      imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        '40-piece symphony + live synth ensemble',
        'Synchronized laser & projection dome show',
        'Complimentary welcome elixir for VIP pass holders',
      ],
      organizer: organizer1._id,
      isFeatured: true,
      status: 'published',
      ticketTiers: [
        { name: 'General Admission', price: 65, capacity: 250, sold: 142, description: 'Main floor standing & mezzanine access' },
        { name: 'VIP Skybox', price: 165, capacity: 60, sold: 38, description: 'Elevated balcony, open bar & express entry' },
      ],
    },
    {
      title: 'Villa Lumière Twilight Wedding Showcase',
      subtitle: 'Luxury bridal couture, floral installations, and champagne tasting',
      description:
        'Designed for engaged couples, wedding planners, and design lovers. Stroll through candlelit conservatory gardens, meet top florists and patissiers, enjoy live string quartets, and preview bespoke tablescapes for 2027 celebrations.',
      category: 'Weddings',
      tags: ['Bridal', 'Luxury', 'Champagne', 'Design'],
      date: daysFromNow(14),
      time: '5:00 PM',
      duration: '5 hours',
      venue: 'Villa Lumière Estate',
      address: '1880 Pacific Heights Blvd',
      city: 'San Francisco',
      coordinates: { lat: 37.7925, lng: -122.4382 },
      imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Private Michelin-inspired tasting stations',
        'Runway showcase featuring 18 couture designers',
        '1-on-1 consultations with floral & lighting directors',
      ],
      organizer: organizer2._id,
      isFeatured: true,
      status: 'published',
      ticketTiers: [
        { name: 'Couple Pass (Admits 2)', price: 85, capacity: 120, sold: 64, description: 'Full estate tour, tasting & couture show' },
        { name: 'Planner & VIP Suite', price: 190, capacity: 40, sold: 19, description: 'Private lounge, gift atelier & priority seating' },
      ],
    },
    {
      title: 'Solstice Sky Lantern & Sound Festival',
      subtitle: 'Three stages of indie, synthwave, artisan street food & lantern launch',
      description:
        'Celebrate under the open night sky at our flagship weekend festival. Explore illuminated art pavilions, culinary pop-ups from 25 chefs, and the signature synchronized midnight lantern release over the waterfront.',
      category: 'Festivals',
      tags: ['Outdoor', 'Art', 'Food & Drink', 'Weekend'],
      date: daysFromNow(21),
      time: '4:00 PM',
      duration: '8 hours',
      venue: 'Marina Waterfront Park',
      address: '900 Waterfront Esplanade',
      city: 'Seattle',
      coordinates: { lat: 47.6097, lng: -122.3425 },
      imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        '3 curated music & visual art stages',
        'Eco-friendly biodegradable midnight lantern ceremony',
        'Craft beverage village & gourmet night market',
      ],
      organizer: organizer1._id,
      isFeatured: true,
      status: 'published',
      ticketTiers: [
        { name: 'Festival Day Pass', price: 55, capacity: 500, sold: 310, description: 'All-stage entry & night market access' },
        { name: 'Lantern & Lounge Bundle', price: 120, capacity: 150, sold: 92, description: 'Includes custom lantern kit & shaded deck' },
      ],
    },
    {
      title: 'FutureCraft AI & Design Executive Summit',
      subtitle: 'Keynotes, executive roundtables, and product showcases for builders',
      description:
        'Join 600+ founders, product leaders, and engineers shaping the next decade of intelligent software. Features hands-on workshops, venture networking lounges, and an evening rooftop reception overlooking the skyline.',
      category: 'Corporate',
      tags: ['Tech', 'Leadership', 'Networking', 'Keynote'],
      date: daysFromNow(11),
      time: '9:00 AM',
      duration: '9 hours',
      venue: 'Meridian Convention Atrium',
      address: '300 North Michigan Ave',
      city: 'Chicago',
      coordinates: { lat: 41.887, lng: -87.6245 },
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        '18 keynote speakers & live architecture demos',
        'Curated 1-on-1 founder & investor matchmaking',
        'Executive chef lunch & skyline cocktail hour',
      ],
      organizer: organizer1._id,
      isFeatured: true,
      status: 'published',
      ticketTiers: [
        { name: 'Conference Pass', price: 220, capacity: 320, sold: 185, description: 'Full keynote, expo & lunch access' },
        { name: 'Executive VIP', price: 450, capacity: 80, sold: 41, description: 'Speaker dinner, front-row seating & private lounge' },
      ],
    },
    {
      title: 'Golden Velvet 30th Milestone Soirée',
      subtitle: 'Bespoke rooftop birthday experience with live sax, DJ & mixology bar',
      description:
        'An elevated template and open-invitation rooftop soirée celebrating milestone birthdays in signature style. Expect velvet lounge pods, custom neon photo installations, interactive dessert bars, and sunset-to-midnight beats.',
      category: 'Birthdays',
      tags: ['Rooftop', 'Cocktails', 'DJ Set', 'Celebration'],
      date: daysFromNow(5),
      time: '7:30 PM',
      duration: '5 hours',
      venue: 'Cloud Nine Penthouse',
      address: '750 South Grand Ave',
      city: 'Los Angeles',
      coordinates: { lat: 34.0468, lng: -118.2572 },
      imageUrl: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        '360° panoramic downtown skyline terrace',
        'Bespoke craft mocktail & champagne tower',
        'Instant polaroid & digital glam studio',
      ],
      organizer: organizer2._id,
      isFeatured: true,
      status: 'published',
      ticketTiers: [
        { name: 'Soirée Entry', price: 45, capacity: 140, sold: 89, description: 'Entry, welcome toast & dessert bar' },
        { name: 'VIP Cabana Seat', price: 110, capacity: 36, sold: 24, description: 'Reserved velvet lounge & bottle service credit' },
      ],
    },
    {
      title: 'Aurora Charity Black-Tie Gala',
      subtitle: 'Annual philanthropic dinner, silent art auction & jazz ensemble',
      description:
        'Dress in midnight navy and violet accents for an unforgettable evening supporting youth arts scholarships. Includes a four-course plated dinner, curated contemporary art auction, and headline jazz performance.',
      category: 'Galas',
      tags: ['Black Tie', 'Charity', 'Fine Dining', 'Jazz'],
      date: daysFromNow(28),
      time: '6:30 PM',
      duration: '5 hours',
      venue: 'The Astor Ballroom',
      address: '550 Fifth Avenue',
      city: 'New York',
      coordinates: { lat: 40.7556, lng: -73.9794 },
      imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Four-course seasonal tasting menu',
        'Live auction of 20 contemporary artworks',
        'Grammy-nominated quartet performance',
      ],
      organizer: organizer2._id,
      isFeatured: false,
      status: 'published',
      ticketTiers: [
        { name: 'Gala Patron', price: 275, capacity: 180, sold: 112, description: 'Plated dinner, open bar & concert' },
        { name: 'Benefactor Table Seat', price: 500, capacity: 40, sold: 22, description: 'Front-stage table & artist meet-and-greet' },
      ],
    },
    {
      title: 'Artisan Mixology & Culinary Masterclass',
      subtitle: 'Hands-on evening workshop crafting botanical elixirs & tapas',
      description:
        'Learn flavor pairing, smoking techniques, and presentation secrets from award-winning mixologists in an intimate studio setting. Every guest receives a take-home brass barware set and recipe book.',
      category: 'Workshops',
      tags: ['Hands-On', 'Culinary', 'Small Group', 'Evening'],
      date: daysFromNow(4),
      time: '6:00 PM',
      duration: '3 hours',
      venue: 'Atelier Botanica Studio',
      address: '214 Newbury Street',
      city: 'Boston',
      coordinates: { lat: 42.3496, lng: -71.0806 },
      imageUrl: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Craft 4 signature cocktails or zero-proof elixirs',
        'Paired artisanal charcuterie & small plates',
        'Complimentary take-home barware kit',
      ],
      organizer: organizer1._id,
      isFeatured: false,
      status: 'published',
      ticketTiers: [
        { name: 'Workshop Seat', price: 75, capacity: 32, sold: 21, description: 'All ingredients, tastings & barware kit included' },
      ],
    },
    {
      title: 'Electric Horizon Indie Arena Tour',
      subtitle: 'High-energy stadium concert with special acoustic opener',
      description:
        'Returning for one electrifying night on the West Coast. Featuring dynamic stage visuals, crystal-clear line-array acoustics, and exclusive tour merchandise pop-ups inside the venue concourse.',
      category: 'Concerts',
      tags: ['Arena', 'Indie Rock', 'Live Tour'],
      date: daysFromNow(34),
      time: '7:00 PM',
      duration: '4 hours',
      venue: 'Bayshore Pavilion',
      address: '1200 Embarcadero Way',
      city: 'San Francisco',
      coordinates: { lat: 37.768, lng: -122.3877 },
      imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Full visual production & pyrotechnics',
        'Exclusive acoustic encore set',
        'Early merch hall access for VIP tickets',
      ],
      organizer: organizer1._id,
      isFeatured: false,
      status: 'published',
      ticketTiers: [
        { name: 'Floor Standing', price: 89, capacity: 400, sold: 265, description: 'Main pit & floor access' },
        { name: 'Club Terrace', price: 155, capacity: 100, sold: 54, description: 'Seated terrace with private bar' },
      ],
    },
  ];

  let createdEvents = [];
  const existingCount = await Event.countDocuments();
  if (existingCount === 0) {
    createdEvents = await Event.create(sampleEvents);
    console.log(`Created ${createdEvents.length} curated events.`);
  } else {
    createdEvents = await Event.find().sort({ createdAt: 1 });
    console.log(`Events collection already populated (${existingCount} events).`);
  }

  // Seed wishlist & sample bookings/reviews if empty
  if (attendee && createdEvents.length >= 3) {
    if (!attendee.wishlist || attendee.wishlist.length === 0) {
      attendee.wishlist = [createdEvents[0]._id, createdEvents[1]._id, createdEvents[2]._id];
      await attendee.save();
    }

    const bookingsCount = await Booking.countDocuments();
    if (bookingsCount === 0) {
      const targetEvent = createdEvents[0];
      const tier = targetEvent.ticketTiers[0];
      const bookingCode = generateBookingCode();
      const qrToken = signTicketToken({
        bookingCode,
        eventId: String(targetEvent._id),
        userId: String(attendee._id),
      });

      await Booking.create({
        bookingCode,
        qrToken,
        event: targetEvent._id,
        user: attendee._id,
        attendeeName: attendee.name,
        attendeeEmail: attendee.email,
        attendeePhone: attendee.phone,
        ticketTier: tier.name,
        quantity: 2,
        unitPrice: tier.price,
        serviceFee: Number((tier.price * 2 * 0.05).toFixed(2)),
        totalAmount: Number((tier.price * 2 * 1.05).toFixed(2)),
        paymentMode: 'demo',
        paymentStatus: 'confirmed_demo',
        status: 'confirmed',
      });
    }

    const reviewsCount = await Review.countDocuments();
    if (reviewsCount === 0) {
      const sampleReviews = [
        {
          event: createdEvents[0]._id,
          user: attendee._id,
          rating: 5,
          title: 'Mesmerizing lighting & acoustics!',
          comment: 'The blend of live strings with electronic production inside the Glass Conservatory was unforgettable.',
        },
        {
          event: createdEvents[1]._id,
          user: organizer1._id,
          rating: 5,
          title: 'Pure bridal elegance',
          comment: 'Every floral installation and tasting station felt thoughtfully curated. A dream showcase.',
        },
        {
          event: createdEvents[3]._id,
          user: attendee._id,
          rating: 4,
          title: 'Insightful panels & great networking',
          comment: 'Loved the hands-on product demos and rooftop reception afterward.',
        },
      ];

      for (const r of sampleReviews) {
        await Review.create(r);
        await Event.findByIdAndUpdate(r.event, {
          ratingAverage: r.rating,
          ratingCount: 1,
        });
      }
    }
  }

  console.log('Seed complete! Demo accounts (Password: Evento@123):');
  console.log('  Attendee : user@evento.app');
  console.log('  Organizer: organizer@evento.app');
  console.log('  Admin    : admin@evento.app');
}

seedDatabase()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Seed error:', error.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
