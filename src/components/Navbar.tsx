import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CalendarCheck, Clock, Menu, Phone, Search, X } from 'lucide-react';
import { SITE_INFO } from '../data/siteInfo';

interface NavbarProps {
  onOpenSearch: () => void;
}

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services/' },
  { label: 'Brand Specialists', to: '/brands/' },
  { label: 'Gallery', to: '/gallery/' },
  { label: 'Blog', to: '/blog/' },
  { label: 'About Us', to: '/about/' },
  { label: 'Contact Us', to: '/contact/' },
];

export function Navbar({ onOpenSearch }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b12]/95 backdrop-blur-md">
      {/* Top Utility Bar */}
      <div className="border-b border-slate-800/70 bg-[#030712] text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SITE_INFO.phoneHref}
              className="inline-flex items-center gap-1.5 font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{SITE_INFO.phoneDisplay}</span>
            </a>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>{SITE_INFO.hours}</span>
              <span className="text-slate-600">•</span>
              <span className="text-rose-400/90">{SITE_INFO.offDay}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={SITE_INFO.socials.facebook}
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 transition-colors"
              aria-label="Facebook"
            >
              Facebook
            </a>
            <a
              href={SITE_INFO.socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="hover:text-cyan-400 transition-colors"
              aria-label="Instagram"
            >
              Instagram
            </a>
            <a
              href={SITE_INFO.socials.tiktok}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline hover:text-cyan-400 transition-colors"
              aria-label="TikTok"
            >
              TikTok
            </a>
            <a
              href={SITE_INFO.socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline hover:text-cyan-400 transition-colors"
              aria-label="YouTube"
            >
              YouTube
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 font-display text-lg font-black text-slate-950 shadow-lg shadow-cyan-500/20">
            HT
          </div>
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-wider text-white group-hover:text-cyan-400 transition-colors">
              {SITE_INFO.brandName}
            </div>
            <div className="text-[10px] font-semibold tracking-widest text-slate-400">
              {SITE_INFO.domain} • {SITE_INFO.city}
            </div>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-white cursor-pointer"
            title="Search Services, Brands & Advice"
          >
            <Search className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <Link
            to="/book-appointment/"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-400"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Book Service</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 lg:hidden cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#070b12] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-400'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
