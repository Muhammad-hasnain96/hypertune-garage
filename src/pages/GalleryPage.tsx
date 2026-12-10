import { useState } from 'react';
import { X } from 'lucide-react';
import { GALLERY_ITEMS, GalleryItem } from '../data/content';
import { Breadcrumb } from '../components/Breadcrumb';

const CATEGORIES = ['All', 'PPF Studio', 'Ceramic & Detailing', 'Engine & Mechanical', 'Wraps & Body Kits'] as const;

export function GalleryPage() {
  const [cat, setCat] = useState<string>('All');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const items = cat === 'All' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.category === cat);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Gallery' }]} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Workshop Portfolio
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Recent Builds, PPF &amp; Mechanical Projects
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                cat === c
                  ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#070b12] text-left transition-all hover:border-cyan-500/50 cursor-pointer"
          >
            <div className="relative h-56 overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-slate-950/85 px-3 py-1 text-[11px] font-bold text-cyan-400 backdrop-blur">
                {item.category}
              </span>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-cyan-400">{item.vehicle}</p>
              <h2 className="mt-1 font-display text-lg font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-xs text-slate-400">{item.summary}</p>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-800 bg-[#070b12]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-slate-950/80 p-2 text-slate-200 hover:text-cyan-400 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={selected.image} alt={selected.title} className="max-h-[65vh] w-full object-cover" />
            <div className="p-6">
              <span className="text-xs font-bold text-cyan-400">{selected.vehicle} • {selected.category}</span>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">{selected.title}</h3>
              <p className="mt-2 text-sm text-slate-300">{selected.summary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
