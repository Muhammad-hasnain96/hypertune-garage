import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Car, HelpCircle, Search, Wrench, X } from 'lucide-react';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';
import { FAQS } from '../data/content';
import { SITE_INFO } from '../data/siteInfo';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { brands: [], services: [], faqs: [] };

    const brands = BRANDS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.modelsServiced.some((m) => m.toLowerCase().includes(q)) ||
        b.summary.toLowerCase().includes(q)
    ).slice(0, 5);

    const services = SERVICES.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.shortDesc.toLowerCase().includes(q) ||
        s.subServices.some((sub) => sub.name.toLowerCase().includes(q))
    ).slice(0, 5);

    const faqs = FAQS.filter(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    ).slice(0, 3);

    return { brands, services, faqs };
  }, [query]);

  if (!open) return null;

  const goTo = (path: string) => {
    onClose();
    navigate(path);
  };

  const hasResults =
    results.brands.length > 0 || results.services.length > 0 || results.faqs.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/85 px-3 pt-4 backdrop-blur-md sm:px-4 sm:pt-16"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search Services, Brands & Advice"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12] shadow-2xl shadow-cyan-950/30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-cyan-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services (Engine overhaul, PPF, AC repair), advice, FAQs..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200 cursor-pointer"
          >
            <span>ESC</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4">
          {!query.trim() ? (
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Popular Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {SITE_INFO.popularSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-slate-700/80 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-500/60 hover:bg-cyan-500/10 hover:text-cyan-300 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
              <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => goTo('/brands/')}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-left hover:border-cyan-500/50 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-100">Explore 28 Car Brands</p>
                    <p className="text-xs text-slate-400">BMW, Mercedes, Toyota, Haval, BYD...</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo('/book-appointment/')}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-left hover:border-cyan-500/50 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-100">Book Workshop Bay</p>
                    <p className="text-xs text-slate-400">3-step instant appointment wizard</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                </button>
              </div>
            </div>
          ) : !hasResults ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-300">No matches found for &ldquo;{query}&rdquo;.</p>
              <button
                type="button"
                onClick={() => goTo('/book-appointment/')}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Book a custom inspection instead <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {results.services.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Services
                  </p>
                  <div className="space-y-1.5">
                    {results.services.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goTo(`/services/${s.slug}/`)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-left hover:border-cyan-500/50 hover:bg-slate-900 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <Wrench className="h-4 w-4 shrink-0 text-cyan-400" />
                          <div>
                            <p className="text-sm font-medium text-slate-100">{s.title}</p>
                            <p className="text-xs text-slate-400">{s.priceRange} • {s.duration}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.brands.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Brand Specialists
                  </p>
                  <div className="space-y-1.5">
                    {results.brands.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => goTo(`/brands/${b.slug}/`)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-left hover:border-cyan-500/50 hover:bg-slate-900 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <Car className="h-4 w-4 shrink-0 text-cyan-400" />
                          <div>
                            <p className="text-sm font-medium text-slate-100">{b.badge}</p>
                            <p className="text-xs text-slate-400">{b.diagnostics}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.faqs.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    FAQs & Advice
                  </p>
                  <div className="space-y-1.5">
                    {results.faqs.map((f) => (
                      <button
                        key={f.q}
                        type="button"
                        onClick={() => goTo('/faq/')}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2.5 text-left hover:border-cyan-500/50 hover:bg-slate-900 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <HelpCircle className="h-4 w-4 shrink-0 text-cyan-400" />
                          <p className="text-sm font-medium text-slate-100">{f.q}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
