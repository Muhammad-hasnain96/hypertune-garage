import { useEffect, useState } from 'react';
import { ArrowUp, MessageCircle, Phone } from 'lucide-react';
import { SITE_INFO, getWhatsAppUrl } from '../data/siteInfo';

export function FloatingControls() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-900/95 text-slate-200 shadow-lg backdrop-blur transition-all hover:border-cyan-500 hover:text-cyan-400 cursor-pointer"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      <a
        href={getWhatsAppUrl('Assalam-o-Alaikum HyperTune Garage, I would like to inquire about a car service.')}
        target="_blank"
        rel="noreferrer"
        aria-label="WhatsApp HyperTune Garage"
        className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition-transform hover:scale-105 hover:bg-emerald-400"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">WhatsApp Specialist</span>
      </a>

      <a
        href={SITE_INFO.phoneHref}
        aria-label="Call HyperTune Garage"
        className="inline-flex items-center gap-2 rounded-full bg-cyan-500 px-4 py-3 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-105 hover:bg-cyan-400"
      >
        <Phone className="h-4 w-4" />
        <span>Call HyperTune Garage</span>
      </a>
    </div>
  );
}
