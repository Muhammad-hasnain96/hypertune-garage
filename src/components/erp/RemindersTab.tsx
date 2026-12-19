import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { CustomerItem, ServiceReminderItem, UserRole, VehicleItem, erpFetch } from './ErpTypes';
import { getWhatsAppUrl } from '../../data/siteInfo';

interface RemindersTabProps {
  role: UserRole;
}

const SERVICE_TYPES = [
  'Engine Oil & Filter Change',
  'CVT / ATF Transmission Fluid',
  'Brake Pad & Rotor Inspection',
  'Wheel Alignment & Balancing',
  'Hybrid Battery Fan & Health Check',
  'AC Gas & Cabin Filter Service',
];

export function RemindersTab({ role }: RemindersTabProps) {
  const [reminders, setReminders] = useState<ServiceReminderItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    customerId: '',
    vehicleId: '',
    customerName: '',
    customerPhone: '',
    plateNumber: '',
    serviceType: SERVICE_TYPES[0],
    dueDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    dueMileage: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [rems, custs] = await Promise.all([
        erpFetch<ServiceReminderItem[]>('/api/reminders'),
        erpFetch<CustomerItem[]>('/api/customers'),
      ]);
      setReminders(rems);
      setCustomers(custs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reminders.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCustomerSelect = async (custId: string) => {
    const c = customers.find((x) => String(x.id) === custId);
    if (!c) {
      setForm({ ...form, customerId: '', vehicleId: '', customerName: '', customerPhone: '', plateNumber: '' });
      setVehicles([]);
      return;
    }
    const detail = await erpFetch<{ vehicles: VehicleItem[] }>(`/api/customers/${c.id}`);
    setVehicles(detail.vehicles);
    const firstV = detail.vehicles[0];
    setForm({
      ...form,
      customerId: custId,
      vehicleId: firstV ? String(firstV.id) : '',
      customerName: c.name,
      customerPhone: c.phone,
      plateNumber: firstV ? firstV.plate_number : '',
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await erpFetch('/api/reminders', {
        method: 'POST',
        body: JSON.stringify({
          customerId: form.customerId ? Number(form.customerId) : null,
          vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          plateNumber: form.plateNumber,
          serviceType: form.serviceType,
          dueDate: form.dueDate,
          dueMileage: Number(form.dueMileage) || 0,
          notes: form.notes,
        }),
      });
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create reminder.');
    }
  };

  const markStatus = async (id: number, status: 'pending' | 'sent' | 'completed') => {
    await erpFetch(`/api/reminders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const deleteReminder = async (id: number) => {
    await erpFetch(`/api/reminders/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Bell className="h-4 w-4 text-cyan-400" />
            Service &amp; Oil-Change Reminders ({reminders.length})
          </h3>
          <p className="text-xs text-slate-400">
            Schedule next oil change or periodic maintenance alerts and notify customers on WhatsApp in 1 click.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Reminder</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              value={form.customerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Select Customer (or type below)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>

            <select
              value={form.vehicleId}
              onChange={(e) => {
                const v = vehicles.find((x) => String(x.id) === e.target.value);
                setForm({ ...form, vehicleId: e.target.value, plateNumber: v ? v.plate_number : form.plateNumber });
              }}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Select Vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate_number} — {v.brand} {v.model}
                </option>
              ))}
            </select>

            <select
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {SERVICE_TYPES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            <input
              required
              placeholder="Customer Name *"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Phone / WhatsApp *"
              value={form.customerPhone}
              onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Plate Number"
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Due Mileage (km)"
              value={form.dueMileage}
              onChange={(e) => setForm({ ...form, dueMileage: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer">
              Save Reminder
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5 text-xs">
        {reminders.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-10 text-center text-slate-400">
            No service reminders scheduled yet. Click &ldquo;Add Reminder&rdquo; to schedule an oil-change alert.
          </div>
        ) : (
          reminders.map((r) => {
            const isDue = r.due_date <= today && r.status === 'pending';
            return (
              <div
                key={r.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  isDue ? 'border-amber-500/40 bg-amber-950/10' : 'border-slate-800 bg-[#070b12]'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">{r.customer_name}</span>
                    {r.plate_number && (
                      <span className="font-mono text-cyan-400 font-bold">{r.plate_number}</span>
                    )}
                    {isDue && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        DUE NOW
                      </span>
                    )}
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">
                    <strong>{r.service_type}</strong> • Due: <strong className="text-cyan-400">{r.due_date}</strong>
                    {r.due_mileage > 0 ? ` • @ ${Number(r.due_mileage).toLocaleString()} km` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={getWhatsAppUrl(
                      `Assalam-o-Alaikum ${r.customer_name}! HyperTune Garage Islamabad ki taraf se reminder: Aapki gaari (${r.plate_number || 'Vehicle'}) ka "${r.service_type}" ${r.due_date} ko due hai. Booking ke liye reply karein ya call karein: +92 333 0177717.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => markStatus(r.id, 'sent')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 font-bold text-emerald-400 hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp Reminder</span>
                  </a>

                  {r.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => markStatus(r.id, 'completed')}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Done</span>
                    </button>
                  )}

                  {(role === 'owner' || role === 'cashier') && (
                    <button
                      type="button"
                      onClick={() => deleteReminder(r.id)}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
