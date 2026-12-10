import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  MessageCircle,
  Wrench,
} from 'lucide-react';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';
import { getWhatsAppUrl } from '../data/siteInfo';
import { Breadcrumb } from '../components/Breadcrumb';

export function BrandDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const brand = BRANDS.find((b) => b.slug === slug);

  if (!brand) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">Brand Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          The requested brand specialist page could not be found.
        </p>
        <Link
          to="/brands/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All 28 Brands
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: 'Brand Specialists', to: '/brands/' },
          { label: `${brand.name} Specialist` },
        ]}
      />

      {/* Hero Banner */}
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-800 bg-[#070b12] lg:grid-cols-12">
        <div className="p-6 sm:p-10 lg:col-span-7">
          <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-400">
            {brand.badge} • {brand.region}
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
            {brand.name} Repair, Diagnostics &amp; PPF Specialist in Islamabad
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            {brand.overview}
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-200">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>
              <strong>Factory Interface:</strong> {brand.diagnostics}
            </span>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to={`/book-appointment/?brand=${encodeURIComponent(brand.name)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:bg-cyan-400"
            >
              <CalendarCheck className="h-4 w-4" />
              <span>Book {brand.name} Specialist Appointment</span>
            </Link>

            <a
              href={getWhatsAppUrl(
                `Assalam-o-Alaikum HyperTune Garage, I need specialist service/diagnostics for my ${brand.name}.`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-sm font-bold text-emerald-400 hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp {brand.name} Specialist</span>
            </a>
          </div>
        </div>

        <div className="relative min-h-[260px] lg:col-span-5">
          <img
            src={brand.image}
            alt={brand.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-transparent to-transparent lg:bg-gradient-to-r" />
        </div>
      </div>

      {/* Chassis & Engine Models Serviced */}
      <section className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-white">
            Models, Chassis &amp; Engines Serviced
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Supported {brand.name} platforms at our Sector O-9 Islamabad workshop:
          </p>

          <div className="mt-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Popular Models
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {brand.modelsServiced.map((m) => (
                <span
                  key={m}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Powertrains &amp; Systems
            </p>
            <ul className="mt-2.5 space-y-2">
              {brand.chassisEngines.map((ce) => (
                <li key={ce} className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{ce}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Common Faults & Technical Solutions */}
        <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-white">
            Common Faults &amp; Technical Repair Solutions
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Targeted diagnostics &amp; repairs engineered for Pakistani fuel, summer heat, and road conditions:
          </p>

          <div className="mt-5 space-y-4">
            {brand.commonFaults.map((item) => (
              <div
                key={item.fault}
                className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">{item.fault}</h3>
                </div>
                <div className="mt-2 flex items-start gap-2.5 pl-6">
                  <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <p className="text-xs leading-relaxed text-slate-300">{item.solution}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended Services */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-white">
          Recommended Services for {brand.name}
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.slice(0, 4).map((s) => (
            <Link
              key={s.id}
              to={`/services/${s.slug}/`}
              className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 transition-colors hover:border-cyan-500/50"
            >
              <p className="text-sm font-bold text-white">{s.title}</p>
              <p className="mt-1 text-xs font-semibold text-cyan-400">{s.priceRange}</p>
              <p className="mt-2 text-xs text-slate-400">{s.shortDesc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
