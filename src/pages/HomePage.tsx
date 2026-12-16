import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';
import { TESTIMONIALS } from '../data/content';
import { SITE_INFO, getWhatsAppUrl } from '../data/siteInfo';
import { CostEstimator } from '../components/CostEstimator';

export function HomePage() {
  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#030712]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(6,182,212,0.16),_transparent_55%)]" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="relative z-10 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-400">
              <Sparkles className="h-3.5 w-3.5" />
              Sector O-9, Islamabad • 28+ Vehicle Brand Specialists
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Precision Automotive Care,{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                PPF Studio &amp; Diagnostics
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Dealer-level factory diagnostics, self-healing TPU Paint Protection Film, engine overhauls, and hybrid/EV servicing in Islamabad — engineered for European, Japanese, Korean, and Chinese vehicles.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-3.5">
              <Link
                to="/book-appointment/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-all hover:bg-cyan-400 sm:w-auto"
              >
                <CalendarCheck className="h-4 w-4" />
                <span>Book Workshop Appointment</span>
              </Link>
              <Link
                to="/brands/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-cyan-500/60 hover:text-cyan-300 sm:w-auto"
              >
                <span>Explore 28 Brands</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={getWhatsAppUrl('Assalam-o-Alaikum HyperTune Garage, I want to book a service or get a quote.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3.5 text-sm font-semibold text-emerald-400 transition-colors hover:bg-emerald-500/20 sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Specialist</span>
              </a>
            </div>
          </div>

          <div className="relative z-10 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/60 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1000&q=80"
                alt="HyperTune Garage PPF & Automotive Studio Islamabad"
                className="h-72 w-full object-cover sm:h-96"
              />
              <div className="grid grid-cols-3 divide-x divide-slate-800 border-t border-slate-800 bg-[#070b12] p-4 text-center">
                <div>
                  <p className="font-display text-xl font-bold text-cyan-400">28+</p>
                  <p className="text-[11px] text-slate-400">Brands Serviced</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-cyan-400">10-Yr</p>
                  <p className="text-[11px] text-slate-400">TPU PPF Warranty</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-cyan-400">OEM</p>
                  <p className="text-[11px] text-slate-400">Factory Scanners</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Highlights */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Cpu, title: 'Factory-Level Scanners', desc: 'ISTA+, XENTRY, ODIS, Techstream, HDS & BYD VDS2000 diagnostics.' },
            { icon: ShieldCheck, title: 'Dust-Free PPF Studio', desc: 'Climate-controlled Sector O-9 studio with wrapped-edge 10-mil TPU.' },
            { icon: Wrench, title: '100% Genuine OEM Parts', desc: 'Authentic Liqui Moly, Mobil 1, and OEM mechanical components.' },
            { icon: Award, title: 'Transparent PKR Pricing', desc: 'Upfront estimates and old-parts return policy on every repair.' },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-800/80 bg-[#070b12] p-5 transition-colors hover:border-cyan-500/40"
            >
              <item.icon className="h-6 w-6 text-cyan-400" />
              <h3 className="mt-3 font-display text-base font-bold text-white">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* All Main Services */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Complete Workshop Capabilities
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              Our Specialized Automotive Services
            </h2>
          </div>
          <Link
            to="/services/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
          >
            <span>View All 11 Service Categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.slice(0, 6).map((service) => (
            <div
              key={service.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12] transition-all hover:border-cyan-500/50"
            >
              <div className="relative h-44 overflow-hidden">
                <img
                  src={service.image}
                  alt={service.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-3 left-3 rounded-lg bg-slate-950/85 px-2.5 py-1 text-xs font-semibold text-cyan-400 backdrop-blur">
                  {service.priceRange}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{service.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{service.shortDesc}</p>
                </div>
                <div className="mt-5 flex items-center gap-2.5">
                  <Link
                    to={`/services/${service.slug}/`}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 py-2 text-center text-xs font-semibold text-slate-200 hover:border-cyan-500/60 hover:text-white"
                  >
                    Learn More
                  </Link>
                  <Link
                    to={`/book-appointment/?service=${encodeURIComponent(service.slug)}`}
                    className="flex-1 rounded-xl bg-cyan-500 py-2 text-center text-xs font-bold text-slate-950 hover:bg-cyan-400"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instant Cost Estimator */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CostEstimator />
      </div>

      {/* 28 Brands Highlight */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Dedicated Brand Bays
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Multi-Brand Care for 28 Vehicle Makes
              </h2>
            </div>
            <Link
              to="/brands/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-400 hover:bg-cyan-500/20"
            >
              <span>Browse All 28 Brand Specialists</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
            {BRANDS.map((brand) => (
              <Link
                key={brand.id}
                to={`/brands/${brand.slug}/`}
                className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2.5 text-center text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-500/50 hover:bg-cyan-500/10 hover:text-cyan-300"
              >
                {brand.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Workshop Process */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Workshop Standards
          </span>
          <h2 className="mt-1 font-display text-3xl font-bold text-white">
            Our 4-Step Precision Process
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '01', title: 'Book & Check-In', desc: 'Reserve your bay online or via WhatsApp and receive a digital vehicle walkaround.' },
            { step: '02', title: 'Factory Diagnostics', desc: 'OEM scanner fault-read, physical inspection, and transparent PKR estimate approval.' },
            { step: '03', title: 'Clean-Bay Execution', desc: 'Torque-spec mechanical work or dust-free TPU PPF / ceramic application.' },
            { step: '04', title: 'QC & Handover', desc: 'Road test, final inspection, warranty card issuance, and old-parts handover.' },
          ].map((p) => (
            <div key={p.step} className="rounded-2xl border border-slate-800 bg-[#070b12] p-6">
              <span className="font-display text-2xl font-black text-cyan-400">{p.step}</span>
              <h3 className="mt-3 font-display text-lg font-bold text-white">{p.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Verified Owners
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-white">
              Trusted Across Islamabad &amp; Rawalpindi
            </h2>
          </div>
          <Link
            to="/testimonials/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
          >
            <span>Read All Reviews</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {TESTIMONIALS.slice(0, 2).map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-800 bg-[#070b12] p-6">
              <div className="flex items-center gap-1 text-amber-400">
                {Array.from({ length: t.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                <div>
                  <p className="font-bold text-white">{t.name}</p>
                  <p className="text-cyan-400">{t.vehicle}</p>
                </div>
                <span className="text-slate-500">{t.service}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Islamabad Location + Map */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-800 bg-[#070b12] lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
              <MapPin className="h-4 w-4" />
              Flagship Workshop Hub
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              Visit HyperTune Garage Islamabad
            </h2>
            <p className="mt-3 text-sm text-slate-300">{SITE_INFO.islamabadAddress}</p>
            <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                <span>{SITE_INFO.hours} ({SITE_INFO.offDay})</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                <span>Dedicated PPF Clean Room, Mechanical &amp; Diagnostic Bays</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-400" />
                <span>{SITE_INFO.rawalpindiAddress}</span>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/locations/"
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:border-cyan-500/60"
              >
                Branch Details
              </Link>
              <Link
                to="/book-appointment/"
                className="rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                Book Bay Now
              </Link>
            </div>
          </div>

          <div className="min-h-[300px] bg-slate-900 lg:col-span-7">
            <iframe
              title="HyperTune Garage Sector O-9 Islamabad Map"
              src="https://www.google.com/maps?q=Sector+O-9+Islamabad+Pakistan&output=embed"
              className="h-full w-full min-h-[320px] border-0 grayscale contrast-125 invert-[0.92]"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
