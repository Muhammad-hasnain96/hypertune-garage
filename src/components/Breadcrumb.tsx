import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-400">
      <Link to="/" className="inline-flex items-center gap-1 hover:text-cyan-400 transition-colors">
        <Home className="h-3.5 w-3.5" />
        <span>Home</span>
      </Link>
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-2">
          <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to} className="hover:text-cyan-400 transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-slate-200">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
