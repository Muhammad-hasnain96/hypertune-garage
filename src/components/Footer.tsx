import { Link } from 'react-router-dom';
import { MapPin, Phone, ShieldCheck, Clock } from 'lucide-react';
import { SERVICES } from '../data/services';
import { SITE_INFO } from '../data/siteInfo';

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#04070e] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div>
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 font-display text-lg font-black text-slate-950">
                HT
              </div>
              <div>
                <div className="font-display text-base font-bold text-white">HYPER TUNE GARAGE</div>
                <div className="text-[11px] font-semibold tracking-wider text-cyan-400">
                  ISLAMABAD • SECTOR O-9
                </div>
              </div>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Multi-brand automotive workshop &amp; PPF studio serving 28 vehicle makes across Islamabad &amp; Rawalpindi with dealer-level diagnostics and OEM parts.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <a
                href={SITE_INFO.socials.facebook}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 hover:border-cyan-500/50 hover:text-cyan-400"
              >
                Facebook
              </a>
              <a
                href={SITE_INFO.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 hover:border-cyan-500/50 hover:text-cyan-400"
              >
                Instagram
              </a>
              <a
                href={SITE_INFO.socials.tiktok}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 hover:border-cyan-500/50 hover:text-cyan-400"
              >
                TikTok
              </a>
              <a
                href={SITE_INFO.socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 hover:border-cyan-500/50 hover:text-cyan-400"
              >
                YouTube
              </a>
            </div>
          </div>

          {/* Services Catalogue */}
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Services Catalogue
            </h3>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <Link to="/services/" className="hover:text-cyan-400 transition-colors">
                  All Services Overview
                </Link>
              </li>
              {SERVICES.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/services/${s.slug}/`}
                    className="hover:text-cyan-400 transition-colors"
                  >
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Site Map Navigation */}
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Site Map Navigation
            </h3>
            <ul className="mt-4 space-y-2 text-xs">
              {[
                { label: 'Services', to: '/services/' },
                { label: 'Brand Specialists (28 Makes)', to: '/brands/' },
                { label: 'Workshop Locations', to: '/locations/' },
                { label: 'Work Gallery', to: '/gallery/' },
                { label: 'Customer Testimonials', to: '/testimonials/' },
                { label: 'Automotive Blog', to: '/blog/' },
                { label: 'Frequently Asked Questions', to: '/faq/' },
                { label: 'About HyperTune', to: '/about/' },
                { label: 'Contact Us', to: '/contact/' },
                { label: 'Book Appointment', to: '/book-appointment/' },
              ].map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-cyan-400 transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Workshop Locations */}
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Workshop Locations
            </h3>
            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5">
                <p className="font-semibold text-cyan-400">Islamabad Flagship Hub</p>
                <p className="mt-1 flex items-start gap-1.5 text-slate-300">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span>{SITE_INFO.islamabadAddress}</span>
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-slate-300">
                  <Phone className="h-3.5 w-3.5 text-cyan-400" />
                  <a href={SITE_INFO.phoneHref} className="hover:text-cyan-400">
                    {SITE_INFO.phoneDisplay}
                  </a>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  <span>{SITE_INFO.hours} ({SITE_INFO.offDay})</span>
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/20 p-3.5">
                <span className="inline-block rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                  COMING SOON
                </span>
                <p className="mt-1.5 font-semibold text-slate-200">Rawalpindi Hub</p>
                <p className="mt-0.5 text-slate-500">{SITE_INFO.rawalpindiAddress}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-8 text-xs sm:flex-row">
          <div className="flex flex-wrap items-center gap-4">
            <span>© {new Date().getFullYear()} HyperTune Garage. All rights reserved.</span>
            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              DMCA.com Protected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link to="/sitemap/" className="hover:text-cyan-400">Site Map</Link>
            <Link to="/privacy-policy/" className="hover:text-cyan-400">Privacy Policy</Link>
            <Link to="/terms/" className="hover:text-cyan-400">Terms &amp; Conditions</Link>
            <Link to="/warranty/" className="hover:text-cyan-400">Warranty &amp; Terms</Link>
            <Link to="/admin/" className="font-semibold text-cyan-400 hover:text-cyan-300">Admin Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
