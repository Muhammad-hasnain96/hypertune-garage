import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Search } from 'lucide-react';
import { BRANDS } from '../data/brands';
import { Breadcrumb } from '../components/Breadcrumb';

const REGIONS = ['All (28)', 'European', 'Japanese', 'Korean', 'Chinese', 'American & 4x4'] as const;

export function BrandsPage() {
  const [region, setRegion] = useState<string>('All (28)');
  const [filterText, setFilterText] = useState('');

  const filteredBrands = useMemo(() => {
    return BRANDS.filter((b) => {
      const matchesRegion = region === 'All (28)' || b.region === region;
      const q = filterText.trim().toLowerCase();
      const matchesText =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.modelsServiced.some((m) => m.toLowerCase().includes(q)) ||
        b.diagnostics.toLowerCase().includes(q);
      return matchesRegion && matchesText;
    });
  }, [region, filterText]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Brand Specialists' }]} />

      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#070b12] via-[#0b1322] to-[#070b12] p-6 sm:p-10">
        <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-400">
          Brand Specialists Directory
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">
          Dedicated Multi-Brand Care for 28 Vehicle Brands
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Each manufacturer bay at HyperTune Garage Islamabad is equipped with OEM-grade diagnostic interfaces, factory torque specifications, and brand-trained technicians. Select your vehicle make below to explore models serviced and common fault solutions.
        </p>

        {/* Filter Controls */}
        <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:flex-wrap lg:overflow-visible lg:pb-0">
            {REGIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  region === r
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter brand or model (e.g. Civic, H6)..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 28 Brand Cards Grid */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredBrands.map((brand) => (
          <article
            key={brand.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12] transition-all hover:border-cyan-500/50 hover:shadow-xl hover:shadow-cyan-950/20"
          >
            <div className="relative h-48 overflow-hidden">
              <img
                src={brand.image}
                alt={`${brand.name} Specialist Workshop Islamabad`}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${brand.accentColor} via-transparent to-transparent`} />
              <span className="absolute left-4 top-4 rounded-full border border-cyan-500/40 bg-slate-950/85 px-3 py-1 text-[11px] font-bold text-cyan-400 backdrop-blur">
                {brand.badge}
              </span>
              <span className="absolute right-4 top-4 rounded-full bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-slate-300">
                {brand.region}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white">{brand.name} Repair &amp; Care</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{brand.summary}</p>

                <div className="mt-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Models Serviced
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {brand.modelsServiced.map((model) => (
                      <span
                        key={model}
                        className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {model}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Diagnostics
                    </p>
                    <p className="text-xs font-medium text-slate-200">{brand.diagnostics}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <Link
                  to={`/brands/${brand.slug}/`}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                >
                  <span>Explore Brand</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={`/book-appointment/?brand=${encodeURIComponent(brand.name)}`}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/60 hover:text-white"
                >
                  Book
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
