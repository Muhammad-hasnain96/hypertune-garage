import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, CalendarCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { BRANDS } from '../data/brands';
import { SERVICES } from '../data/services';

const REGION_MULTIPLIER: Record<string, number> = {
  Japanese: 1.0,
  Korean: 1.05,
  Chinese: 1.05,
  'American & 4x4': 1.25,
  European: 1.35,
};

export function CostEstimator() {
  const [selectedBrandId, setSelectedBrandId] = useState<string>(BRANDS[0].id);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(SERVICES[0].id);

  const brand = useMemo(
    () => BRANDS.find((b) => b.id === selectedBrandId) ?? BRANDS[0],
    [selectedBrandId]
  );
  const service = useMemo(
    () => SERVICES.find((s) => s.id === selectedServiceId) ?? SERVICES[0],
    [selectedServiceId]
  );

  const estimate = useMemo(() => {
    const mult = REGION_MULTIPLIER[brand.region] ?? 1.0;
    const min = Math.round((service.baseEstimatePkr * mult * 0.9) / 500) * 500;
    const max = Math.round((service.baseEstimatePkr * mult * 1.25) / 500) * 500;
    return {
      min: min.toLocaleString('en-PK'),
      max: max.toLocaleString('en-PK'),
    };
  }, [brand, service]);

  return (
    <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b12] via-[#0b1220] to-[#070b12] p-4 sm:p-10 shadow-2xl">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-400">
            <Calculator className="h-3.5 w-3.5" />
            Instant Cost Estimator (PKR)
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            Instant Repair &amp; Maintenance Cost Estimator
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
            Select your vehicle make and required service below for an instant Islamabad workshop estimate before you visit.
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Step 1 & 2 Controls */}
        <div className="space-y-6 lg:col-span-8">
          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-cyan-400">
              1. Select Vehicle Make (28 Brands)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
              {BRANDS.map((b) => {
                const active = b.id === selectedBrandId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBrandId(b.id)}
                    className={`truncate rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300 shadow-sm shadow-cyan-500/20'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {b.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-cyan-400">
              2. Select Required Service
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SERVICES.map((s) => {
                const active = s.id === selectedServiceId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedServiceId(s.id)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold sm:text-sm">{s.title}</p>
                      <p className="text-[11px] text-slate-400">From PKR {s.baseEstimatePkr.toLocaleString('en-PK')}</p>
                    </div>
                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-cyan-500/30 bg-slate-900/80 p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Estimated Investment
              </span>
              <Sparkles className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-[#030712] p-4">
              <p className="text-xs text-slate-400">
                {brand.name} • {service.title}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-cyan-400 sm:text-3xl">
                PKR {estimate.min} – {estimate.max}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Estimated Bay Time: <span className="font-semibold text-slate-200">{service.duration}</span>
              </p>
            </div>

            <ul className="mt-5 space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Includes {brand.diagnostics}</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Genuine OEM parts &amp; fluids</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>Final quote confirmed after physical inspection</span>
              </li>
            </ul>
          </div>

          <Link
            to={`/book-appointment/?brand=${encodeURIComponent(brand.name)}&service=${encodeURIComponent(service.slug)}`}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-400"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Book Service Appointment for this Estimate</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
