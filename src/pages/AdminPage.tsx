import { useEffect, useState } from 'react';
import { CalendarCheck, Database, Mail, RefreshCw, Trash2 } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';

interface Appointment {
  id: number;
  reference_id: string;
  brand: string;
  model_variant: string;
  model_year: string;
  powertrain: string;
  service_title: string;
  branch: string;
  preferred_date: string;
  time_slot: string;
  customer_name: string;
  customer_phone: string;
  notes: string;
  status: string;
  created_at: string;
}

interface Inquiry {
  id: number;
  name: string;
  phone: string;
  message: string;
  status: string;
  created_at: string;
}

export function AdminPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [dbOk, setDbOk] = useState<boolean | null>(null);
  const [tab, setTab] = useState<'appointments' | 'inquiries'>('appointments');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hRes, aRes, iRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/appointments'),
        fetch('/api/inquiries'),
      ]);
      setDbOk(hRes.ok);
      if (aRes.ok) setAppointments(await aRes.json());
      if (iRes.ok) setInquiries(await iRes.json());
    } catch {
      setDbOk(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateApptStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = await res.json();
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    }
  };

  const deleteAppt = async (id: number) => {
    const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setAppointments((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const updateInquiryStatus = async (id: number, status: string) => {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = await res.json();
      setInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Workshop Admin Portal' }]} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
            <Database className="h-3.5 w-3.5" />
            SQLite Backend Connected: {dbOk === null ? 'Checking...' : dbOk ? 'Online' : 'Offline'}
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            Workshop Admin &amp; Bookings Portal
          </h1>
        </div>

        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:border-cyan-500 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Database</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'appointments'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <CalendarCheck className="h-4 w-4" />
          <span>Appointments ({appointments.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'inquiries'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Mail className="h-4 w-4" />
          <span>Contact Inquiries ({inquiries.length})</span>
        </button>
      </div>

      {tab === 'appointments' ? (
        <div className="mt-6 space-y-4">
          {appointments.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-10 text-center text-sm text-slate-400">
              No appointments booked yet. Create one from the Book Service page!
            </div>
          ) : (
            appointments.map((a) => (
              <div
                key={a.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-cyan-400">{a.reference_id}</span>
                    <span className="text-sm font-bold text-white">
                      {a.brand} {a.model_variant} ({a.model_year} • {a.powertrain})
                    </span>
                  </div>
                  <p className="text-slate-300">
                    <strong>Service:</strong> {a.service_title}
                  </p>
                  <p className="text-slate-400">
                    <strong>Customer:</strong> {a.customer_name} ({a.customer_phone}) •{' '}
                    <strong>Slot:</strong> {a.preferred_date} at {a.time_slot}
                  </p>
                  {a.notes && <p className="text-slate-500">Notes: {a.notes}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Booking Status"
                    value={a.status}
                    onChange={(e) => updateApptStatus(a.id, e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteAppt(a.id)}
                    aria-label="Delete Appointment"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {inquiries.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-10 text-center text-sm text-slate-400">
              No contact inquiries yet.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1 text-xs">
                  <p className="text-sm font-bold text-white">
                    {inq.name} <span className="font-normal text-cyan-400">({inq.phone})</span>
                  </p>
                  <p className="text-slate-300">{inq.message}</p>
                </div>
                <select
                  aria-label="Inquiry Status"
                  value={inq.status}
                  onChange={(e) => updateInquiryStatus(inq.id, e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
