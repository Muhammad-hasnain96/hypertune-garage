import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { PartItem, findMatchedOeNumber, normalizeSkuText } from './ErpTypes';

interface PartComboboxProps {
  parts: PartItem[];
  value: string;
  onChange: (partId: string) => void;
  placeholder?: string;
  showPrice?: boolean;
}

export function PartCombobox({
  parts,
  value,
  onChange,
  placeholder = 'Select Part...',
  showPrice = false,
}: PartComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedPart = useMemo(
    () => parts.find((p) => String(p.id) === value) || null,
    [parts, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qNorm = normalizeSkuText(query);
    if (!q) return parts;
    return parts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        normalizeSkuText(p.code).includes(qNorm) ||
        normalizeSkuText(p.alt_codes || '').includes(qNorm) ||
        (p.brand || '').toLowerCase().includes(q)
    );
  }, [parts, query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-left text-xs text-white hover:border-cyan-500/60 focus:border-cyan-500 focus:outline-none cursor-pointer"
      >
        <span className={`truncate ${selectedPart ? 'text-white font-semibold' : 'text-slate-400'}`}>
          {selectedPart
            ? `[${selectedPart.code}] ${selectedPart.name} (Stock: ${selectedPart.stock_qty})`
            : placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-cyan-500/40 bg-[#070b12] shadow-2xl shadow-black/70">
          {/* Search Input INSIDE Dropdown */}
          <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-900/90 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, SKU, old SKU, or brand..."
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filtered Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-500">
                No matching parts found.
              </div>
            ) : (
              filtered.map((p) => {
                const isSelected = String(p.id) === value;
                const matchedOe = findMatchedOeNumber(p, query);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onChange(String(p.id));
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-200 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        <span className="font-mono text-cyan-400">[{p.code}]</span> {p.name}
                      </p>
                      {matchedOe ? (
                        <p className="truncate text-[10px] font-bold text-emerald-400">
                          ↳ Matches OE: {matchedOe} → Stock [{p.code}]
                        </p>
                      ) : (
                        <p className="truncate text-[10px] text-slate-400">
                          {p.brand || 'OEM'}
                          {p.alt_codes ? ` • OE #s: ${p.alt_codes}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right text-[11px]">
                      <span className="font-bold text-emerald-400">Qty: {p.stock_qty}</span>
                      {showPrice && (
                        <p className="text-[10px] text-slate-400">
                          PKR {Number(p.retail_price).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
