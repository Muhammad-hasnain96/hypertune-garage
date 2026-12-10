import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageCircle,
} from 'lucide-react';
import { SERVICES } from '../data/services';
import { getWhatsAppUrl } from '../data/siteInfo';
import { Breadcrumb } from '../components/Breadcrumb';

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const service = SERVICES.find((s) => s.slug === slug);

  if (!service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">Service Not Found</h1>
        <Link
          to="/services/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Services
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Services', to: '/services/' },
          { label: service.title },
        ]}
      />

      {/* Hero */}
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-800 bg-[#070b12] lg:grid-cols-12">
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-400">
              {service.priceRange}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              {service.duration}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold text-white sm:text-4xl">
            {service.title} in Islamabad
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            {service.description}
          </p>

          <ul className="mt-6 space-y-2.5">
            {service.highlights.map((h) => (
              <li key={h} className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={`/book-appointment/?service=${encodeURIComponent(service.slug)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
            >
              <CalendarCheck className="h-4 w-4" />
              <span>Book This Service</span>
            </Link>
            <a
              href={getWhatsAppUrl(`Assalam-o-Alaikum HyperTune Garage, I would like a quote for ${service.title}.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-sm font-bold text-emerald-400 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp for Quote</span>
            </a>
          </div>
        </div>

        <div className="min-h-[260px] lg:col-span-5">
          <img src={service.image} alt={service.title} className="h-full w-full object-cover" />
        </div>
      </div>

      {/* Sub-Services Breakdown */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-white">
          Packages &amp; Estimated PKR Pricing
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {service.subServices.map((sub) => (
            <div
              key={sub.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#070b12] p-6"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-white">{sub.name}</h3>
                <p className="mt-2 text-sm font-extrabold text-cyan-400">{sub.priceRange}</p>
                <p className="mt-1 text-xs text-slate-400">Est. Time: {sub.duration}</p>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">{sub.description}</p>
              </div>
              <Link
                to={`/book-appointment/?service=${encodeURIComponent(service.slug)}`}
                className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition-colors"
              >
                Book Package
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      {service.faqs.length > 0 && (
        <section className="mt-12 rounded-2xl border border-slate-800 bg-[#070b12] p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-white">
            Frequently Asked Questions — {service.title}
          </h2>
          <div className="mt-4 space-y-4">
            {service.faqs.map((faq) => (
              <div key={faq.q} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <h3 className="text-sm font-bold text-white">{faq.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
