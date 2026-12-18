import { useEffect, useState } from 'react';
import { Car, Plus, Search, Store, User, Wallet } from 'lucide-react';
import {
  CustomerItem,
  LedgerEntry,
  UserRole,
  VehicleItem,
  erpFetch,
} from './ErpTypes';

interface CustomersTabProps {
  role: UserRole;
  onChanged: () => void;
}

export function CustomersTab({ role, onChanged }: CustomersTabProps) {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'retail' | 'shopkeeper'>('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newCust, setNewCust] = useState({
    type: 'retail' as 'retail' | 'shopkeeper',
    name: '',
    phone: '',
    address: '',
    openingBalance: '',
  });

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<{
    customer: CustomerItem;
    vehicles: VehicleItem[];
    ledger: LedgerEntry[];
  } | null>(null);

  const [vehForm, setVehForm] = useState({
    plateNumber: '',
    brand: '',
    model: '',
    year: '',
    chassisNo: '',
    color: '',
    mileage: '',
  });

  const [ledgerForm, setLedgerForm] = useState({
    entryType: 'credit' as 'credit' | 'debit',
    amount: '',
    paymentMethod: 'cash',
    description: '',
  });

  const loadCustomers = async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (q.trim()) params.set('q', q.trim());
      const rows = await erpFetch<CustomerItem[]>(`/api/customers?${params.toString()}`);
      setCustomers(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers.');
    }
  };

  const loadDetail = async (id: number) => {
    try {
      const data = await erpFetch<{
        customer: CustomerItem;
        vehicles: VehicleItem[];
        ledger: LedgerEntry[];
      }>(`/api/customers/${id}`);
      setDetail(data);
      setSelectedId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customer details.');
    }
  };

  useEffect(() => {
    loadCustomers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, q]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await erpFetch<CustomerItem>('/api/customers', {
        method: 'POST',
        body: JSON.stringify({
          type: newCust.type,
          name: newCust.name,
          phone: newCust.phone,
          address: newCust.address,
          openingBalance: Number(newCust.openingBalance) || 0,
        }),
      });
      setNewCust({ type: 'retail', name: '', phone: '', address: '', openingBalance: '' });
      setShowAdd(false);
      await loadCustomers();
      await loadDetail(created.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add customer.');
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError(null);
    try {
      await erpFetch(`/api/customers/${selectedId}/vehicles`, {
        method: 'POST',
        body: JSON.stringify({
          plateNumber: vehForm.plateNumber,
          brand: vehForm.brand,
          model: vehForm.model,
          year: vehForm.year,
          chassisNo: vehForm.chassisNo,
          color: vehForm.color,
          mileage: Number(vehForm.mileage) || 0,
        }),
      });
      setVehForm({ plateNumber: '', brand: '', model: '', year: '', chassisNo: '', color: '', mileage: '' });
      await loadDetail(selectedId);
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add vehicle.');
    }
  };

  const handleAddLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setError(null);
    try {
      await erpFetch(`/api/customers/${selectedId}/ledger`, {
        method: 'POST',
        body: JSON.stringify({
          entryType: ledgerForm.entryType,
          amount: Number(ledgerForm.amount) || 0,
          paymentMethod: ledgerForm.paymentMethod,
          description: ledgerForm.description,
        }),
      });
      setLedgerForm({ entryType: 'credit', amount: '', paymentMethod: 'cash', description: '' });
      await loadDetail(selectedId);
      await loadCustomers();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ledger update failed.');
    }
  };

  const canManage = role === 'owner' || role === 'cashier';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer or shopkeeper by name, phone, address..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'retail', label: 'Customers' },
              { id: 'shopkeeper', label: 'Shopkeepers' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id as 'all' | 'retail' | 'shopkeeper')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  typeFilter === t.id
                    ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                    : 'border-slate-800 bg-slate-900 text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowAdd(!showAdd)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Customer / Shopkeeper</span>
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {showAdd && canManage && (
        <form
          onSubmit={handleAddCustomer}
          className="rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-white">New Customer / Shopkeeper</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={newCust.type}
              onChange={(e) => setNewCust({ ...newCust, type: e.target.value as 'retail' | 'shopkeeper' })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="retail">Customer (Retail)</option>
              <option value="shopkeeper">Shopkeeper (Wholesale)</option>
            </select>
            <input
              required
              placeholder="Full Name / Shop Name *"
              value={newCust.name}
              onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              required
              placeholder="Phone / WhatsApp *"
              value={newCust.phone}
              onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Address"
              value={newCust.address}
              onChange={(e) => setNewCust({ ...newCust, address: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Opening Udhaar (PKR)"
              value={newCust.openingBalance}
              onChange={(e) => setNewCust({ ...newCust, openingBalance: e.target.value })}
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
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      {/* Split Layout: Customer List + Selected Customer Detail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {customers.map((c) => {
            const active = selectedId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => loadDetail(c.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#070b12] hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.type === 'shopkeeper' ? (
                      <Store className="h-4 w-4 text-amber-400 shrink-0" />
                    ) : (
                      <User className="h-4 w-4 text-cyan-400 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-white">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.phone}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-xs font-bold ${Number(c.balance) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {Number(c.balance) > 0 ? `Udhaar: PKR ${Number(c.balance).toLocaleString()}` : 'Clear'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {c.type === 'shopkeeper' ? 'Wholesale' : 'Retail'} • {c.vehicle_count ?? 0} vehicle(s)
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-[#070b12]/60 p-10 text-center text-xs text-slate-400">
              Select a customer or shopkeeper on the left to view their vehicles, chassis numbers, and Udhaar ledger.
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-400">
                    {detail.customer.type === 'shopkeeper' ? 'Shopkeeper (Wholesale Rate)' : 'Retail Customer'}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">{detail.customer.name}</h3>
                  <p className="text-xs text-slate-400">
                    {detail.customer.phone} {detail.customer.address ? `• ${detail.customer.address}` : ''}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2 text-right">
                  <p className="text-[10px] uppercase text-slate-400">Current Udhaar Balance</p>
                  <p className={`font-display text-lg font-extrabold ${Number(detail.customer.balance) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    PKR {Number(detail.customer.balance).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Vehicles */}
              <div>
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                  <Car className="h-4 w-4" />
                  Registered Vehicles ({detail.vehicles.length})
                </h4>
                <div className="mt-3 space-y-2">
                  {detail.vehicles.map((v) => (
                    <div key={v.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-mono font-bold text-cyan-400">{v.plate_number}</span>
                        <span className="font-bold text-white">
                          {v.brand} {v.model} ({v.year})
                        </span>
                      </div>
                      <p className="mt-1 text-slate-400">
                        Chassis: <span className="text-slate-200">{v.chassis_no || 'N/A'}</span> • Color:{' '}
                        <span className="text-slate-200">{v.color || 'N/A'}</span> • Mileage:{' '}
                        <span className="text-slate-200">{Number(v.mileage).toLocaleString()} km</span>
                      </p>
                    </div>
                  ))}
                </div>

                {/* Add Vehicle */}
                <form onSubmit={handleAddVehicle} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <input
                    required
                    placeholder="Plate (ICT-123) *"
                    value={vehForm.plateNumber}
                    onChange={(e) => setVehForm({ ...vehForm, plateNumber: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Brand (Toyota) *"
                    value={vehForm.brand}
                    onChange={(e) => setVehForm({ ...vehForm, brand: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    required
                    placeholder="Model (Corolla) *"
                    value={vehForm.model}
                    onChange={(e) => setVehForm({ ...vehForm, model: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    placeholder="Year"
                    value={vehForm.year}
                    onChange={(e) => setVehForm({ ...vehForm, year: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    placeholder="Chassis No"
                    value={vehForm.chassisNo}
                    onChange={(e) => setVehForm({ ...vehForm, chassisNo: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    placeholder="Color"
                    value={vehForm.color}
                    onChange={(e) => setVehForm({ ...vehForm, color: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <input
                    type="number"
                    placeholder="Mileage (km)"
                    value={vehForm.mileage}
                    onChange={(e) => setVehForm({ ...vehForm, mileage: e.target.value })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-cyan-400 hover:bg-slate-700 cursor-pointer"
                  >
                    + Add Vehicle
                  </button>
                </form>
              </div>

              {/* Udhaar Ledger */}
              <div className="border-t border-slate-800 pt-5">
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                  <Wallet className="h-4 w-4" />
                  Udhaar &amp; Payment Ledger
                </h4>

                {canManage && (
                  <form onSubmit={handleAddLedger} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
                    <select
                      value={ledgerForm.entryType}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, entryType: e.target.value as 'credit' | 'debit' })}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="credit">Payment Received (-)</option>
                      <option value="debit">Add Udhaar (+)</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      required
                      placeholder="Amount (PKR)"
                      value={ledgerForm.amount}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, amount: e.target.value })}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                    />
                    <select
                      value={ledgerForm.paymentMethod}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, paymentMethod: e.target.value })}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="cash">Cash</option>
                      <option value="bank">Bank Transfer</option>
                      <option value="easypaisa_jazzcash">EasyPaisa / JazzCash</option>
                      <option value="udhaar">Udhaar</option>
                    </select>
                    <input
                      required
                      placeholder="Description *"
                      value={ledgerForm.description}
                      onChange={(e) => setLedgerForm({ ...ledgerForm, description: e.target.value })}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                    >
                      Record
                    </button>
                  </form>
                )}

                <div className="mt-3 space-y-1.5 text-xs">
                  {detail.ledger.length === 0 ? (
                    <p className="text-slate-500">No ledger transactions yet.</p>
                  ) : (
                    detail.ledger.map((l) => (
                      <div key={l.id} className="flex items-center justify-between rounded-xl bg-slate-900/60 px-3 py-2">
                        <div>
                          <p className="font-medium text-slate-200">{l.description}</p>
                          <p className="text-[10px] text-slate-500">
                            {l.payment_method} • by {l.created_by}
                          </p>
                        </div>
                        <span className={`font-bold ${l.entry_type === 'debit' ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {l.entry_type === 'debit' ? '+' : '-'} PKR {Number(l.amount).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
