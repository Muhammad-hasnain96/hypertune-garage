import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, MapPin, Phone, Star } from 'lucide-react';
import { FAQS } from '../data/content';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';
import { SITE_INFO } from '../data/siteInfo';
import { Breadcrumb } from '../components/Breadcrumb';

export function LocationsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Locations' }]} />
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        HyperTune Garage Workshop Locations
      </h1>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-cyan-500/40 bg-[#070b12] p-6 sm:p-8">
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-400">
            FLAGSHIP HUB • OPEN NOW
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-white">Islamabad Sector O-9</h2>
          <p className="mt-2 flex items-start gap-2 text-sm text-slate-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            {SITE_INFO.islamabadAddress}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-300">
            <Phone className="h-4 w-4 text-cyan-400" />
            <a href={SITE_INFO.phoneHref} className="hover:text-cyan-400">{SITE_INFO.phoneDisplay}</a>
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-400">
            <Clock className="h-4 w-4 text-cyan-400" />
            {SITE_INFO.hours} ({SITE_INFO.offDay})
          </p>
          <Link
            to="/book-appointment/"
            className="mt-6 inline-block rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            Book at Islamabad Hub
          </Link>
        </div>

        <div className="rounded-3xl border border-dashed border-slate-800 bg-[#070b12]/70 p-6 sm:p-8">
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-400">
            COMING SOON
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-white">Rawalpindi Hub</h2>
          <p className="mt-2 text-sm text-slate-400">{SITE_INFO.rawalpindiAddress}</p>
          <p className="mt-4 text-xs text-slate-500">
            Expanding our diagnostic bays, mechanical lifts, and PPF studio to serve Rawalpindi &amp; Bahria Town customers closer to home.
          </p>
        </div>
      </div>
    </div>
  );
}

interface DbTestimonial {
  id: number | string;
  name: string;
  vehicle: string;
  service: string;
  rating: number;
  quote: string;
  date_label?: string;
}

export function TestimonialsPage() {
  const [reviews, setReviews] = useState<DbTestimonial[]>([]);
  const [name, setName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [service, setService] = useState('');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReviews = () => {
    fetch('/api/testimonials')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setReviews(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, vehicle, service, rating, quote }),
      });
      if (res.ok) {
        setName('');
        setVehicle('');
        setService('');
        setQuote('');
        setRating(5);
        loadReviews();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Testimonials' }]} />
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        Customer Reviews &amp; Testimonials
      </h1>
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {reviews.map((t) => (
          <div key={t.id} className="rounded-2xl border border-slate-800 bg-[#070b12] p-6">
            <div className="flex items-center justify-between">
              <div className="flex gap-1 text-amber-400">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <span className="text-xs text-slate-500">{t.date_label || 'Verified'}</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">&ldquo;{t.quote}&rdquo;</p>
            <div className="mt-5 border-t border-slate-800 pt-3 text-xs">
              <p className="font-bold text-white">{t.name}</p>
              <p className="text-cyan-400">{t.vehicle} — {t.service}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Add Review Form */}
      <form
        onSubmit={handleAddReview}
        className="mt-12 rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-8"
      >
        <h2 className="font-display text-xl font-bold text-white">Leave a Verified Workshop Review</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Vehicle (e.g. Honda Civic RS)"
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Service Done (e.g. PPF Studio)"
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{r} Stars</option>
            ))}
          </select>
        </div>
        <textarea
          rows={3}
          required
          placeholder="Share your experience with HyperTune Garage..."
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          className="mt-4 w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-xl bg-cyan-500 px-6 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
        >
          {saving ? 'Submitting...' : 'Submit Review'}
        </button>
      </form>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'FAQ' }]} />
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        Frequently Asked Questions
      </h1>
      <div className="mt-8 space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={faq.q} className="rounded-2xl border border-slate-800 bg-[#070b12]">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left cursor-pointer"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                    {faq.category}
                  </span>
                  <h2 className="mt-0.5 text-sm font-bold text-white sm:text-base">{faq.q}</h2>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-cyan-400' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-800/80 px-5 pb-5 pt-3 text-sm leading-relaxed text-slate-300">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'sitemap' | 'privacy' | 'terms' | 'warranty' }) {
  const titles = {
    sitemap: 'Complete Site Map',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
    warranty: 'Warranty & Service Terms',
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: titles[type] }]} />
      <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-10">
        <h1 className="font-display text-3xl font-extrabold text-white">{titles[type]}</h1>

        {type === 'sitemap' ? (
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3 text-sm">
            <div>
              <h2 className="font-bold text-cyan-400">Main Pages</h2>
              <ul className="mt-3 space-y-2 text-slate-300">
                <li><Link to="/" className="hover:text-cyan-400">Home</Link></li>
                <li><Link to="/services/" className="hover:text-cyan-400">Services</Link></li>
                <li><Link to="/brands/" className="hover:text-cyan-400">Brand Specialists (28)</Link></li>
                <li><Link to="/book-appointment/" className="hover:text-cyan-400">Book Appointment</Link></li>
                <li><Link to="/gallery/" className="hover:text-cyan-400">Work Gallery</Link></li>
                <li><Link to="/blog/" className="hover:text-cyan-400">Blog</Link></li>
                <li><Link to="/faq/" className="hover:text-cyan-400">FAQ</Link></li>
                <li><Link to="/about/" className="hover:text-cyan-400">About Us</Link></li>
                <li><Link to="/contact/" className="hover:text-cyan-400">Contact Us</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="font-bold text-cyan-400">Services ({SERVICES.length})</h2>
              <ul className="mt-3 space-y-2 text-slate-300">
                {SERVICES.map((s) => (
                  <li key={s.id}>
                    <Link to={`/services/${s.slug}/`} className="hover:text-cyan-400">{s.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-bold text-cyan-400">Brands ({BRANDS.length})</h2>
              <ul className="mt-3 grid grid-cols-2 gap-1.5 text-slate-300">
                {BRANDS.map((b) => (
                  <li key={b.id}>
                    <Link to={`/brands/${b.slug}/`} className="hover:text-cyan-400">{b.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-300">
            <p>
              HyperTune Garage (Sector O-9, Islamabad) is committed to transparent automotive servicing, authentic OEM parts, and clear customer communication.
            </p>
            <p>
              <strong>Estimates &amp; Approvals:</strong> No major mechanical or studio work is carried out without prior owner approval of the itemized PKR estimate.
            </p>
            <p>
              <strong>Warranty Coverage:</strong> Aliphatic TPU PPF carries 7–10 years against yellowing/peeling; Ceramic coatings carry 3–5 years with recommended maintenance washes; mechanical overhauls include workmanship warranty as stated on your job card.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
