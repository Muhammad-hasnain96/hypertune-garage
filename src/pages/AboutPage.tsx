import { Link } from 'react-router-dom';
import { Award, CalendarCheck, Cpu, ShieldCheck, Users, Wrench } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'About Us' }]} />

      <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-10">
        <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          About HyperTune Garage
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Islamabad&apos;s Modern Multi-Brand Workshop &amp; PPF Studio
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Founded to eliminate guesswork in automotive care, HyperTune Garage in Sector O-9, Islamabad brings together dealer-level diagnostic tooling, certified mechanical technicians, and a climate-controlled TPU Paint Protection Film studio under one roof.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Cpu, title: '28+ Brand Scanners', desc: 'Factory-grade ISTA+, XENTRY, ODIS, Techstream, HDS & BYD EV tools.' },
            { icon: ShieldCheck, title: 'Dust-Free PPF Bay', desc: 'Plotter-cut 8.5–10 mil aliphatic TPU films with 10-year warranty.' },
            { icon: Wrench, title: 'OEM Parts Guarantee', desc: 'Old parts returned to owner with transparent PKR invoicing.' },
            { icon: Users, title: 'Certified Specialists', desc: 'Dedicated bays for European, Japanese, Korean, Chinese & EV platforms.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <item.icon className="h-6 w-6 text-cyan-400" />
              <h2 className="mt-3 font-display text-base font-bold text-white">{item.title}</h2>
              <p className="mt-1.5 text-xs text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/book-appointment/"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>Book a Workshop Visit</span>
          </Link>
          <Link
            to="/brands/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:border-cyan-500/60"
          >
            <Award className="h-4 w-4 text-cyan-400" />
            <span>Explore 28 Supported Brands</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
