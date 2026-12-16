import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, Clock } from 'lucide-react';
import { SERVICE_CATEGORIES, SERVICES } from '../data/services';
import { Breadcrumb } from '../components/Breadcrumb';

export function ServicesPage() {
  const [activeCategory, setActiveCategory] = useState<string>('All Services');

  const visibleServices =
    activeCategory === 'All Services'
      ? SERVICES
      : SERVICES.filter((s) => s.category === activeCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Services' }]} />

      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b12] via-[#0b1322] to-[#070b12] p-6 sm:p-10">
        <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-400">
          Workshop &amp; Studio Catalogue
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">
          Complete Automotive Services &amp; PKR Pricing
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Filter across all 12 service categories below—from 10-mil self-healing TPU PPF and 9H ceramic coatings to engine overhauls, hybrid diagnostics, and AC restoration.
        </p>

        {/* 12 Category Tabs */}
        <div className="mt-7 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
          {SERVICE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-cyan-400 bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Services Grid */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleServices.map((service) => (
          <article
            key={service.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12] transition-all hover:border-cyan-500/50"
          >
            <div className="relative h-48 overflow-hidden">
              <img
                src={service.image}
                alt={service.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="rounded-lg bg-slate-950/90 px-2.5 py-1 text-xs font-bold text-cyan-400 backdrop-blur">
                  {service.priceRange}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur">
                  <Clock className="h-3 w-3 text-cyan-400" />
                  {service.duration}
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white">{service.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{service.shortDesc}</p>

                <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Popular Packages
                  </p>
                  {service.subServices.slice(0, 2).map((sub) => (
                    <div key={sub.name} className="flex items-start justify-between gap-2 text-xs">
                      <span className="text-slate-300">{sub.name}</span>
                      <span className="shrink-0 font-semibold text-cyan-400">{sub.priceRange}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2.5">
                <Link
                  to={`/services/${service.slug}/`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/60 hover:text-white"
                >
                  <span>Learn More</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={`/book-appointment/?service=${encodeURIComponent(service.slug)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  <span>Book</span>
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
