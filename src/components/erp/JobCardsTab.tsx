import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ClipboardList,
  MessageCircle,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  CustomerItem,
  JobCardItem,
  JobCardPart,
  JobCardPhotoItem,
  JobCardStatus,
  MechanicOption,
  PartItem,
  UserRole,
  VehicleItem,
  erpFetch,
} from './ErpTypes';
import { getWhatsAppUrl } from '../../data/siteInfo';

interface JobCardsTabProps {
  role: UserRole;
  onChanged: () => void;
  onOpenPosForJobCard: (jobCardId: number) => void;
}

const WORK_TYPES = ['Mechanical', 'Electrical', 'Denting', 'Painting'];

const STATUS_BADGES: Record<JobCardStatus, string> = {
  waiting: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  in_progress: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  completed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  delivered: 'bg-slate-700/60 text-slate-300 border-slate-600',
};

export function JobCardsTab({ role, onChanged, onOpenPosForJobCard }: JobCardsTabProps) {
  const [jobCards, setJobCards] = useState<JobCardItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [mechanics, setMechanics] = useState<MechanicOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [partsCatalog, setPartsCatalog] = useState<PartItem[]>([]);

  const [form, setForm] = useState({
    customerId: '',
    vehicleId: '',
    complaint: '',
    vehicleCondition: '',
    workTypes: ['Mechanical'] as string[],
    assignedMechanicId: '',
    laborCharges: '0',
  });

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<{
    jobCard: JobCardItem;
    parts: JobCardPart[];
  } | null>(null);

  const [addPartId, setAddPartId] = useState('');
  const [addPartQty, setAddPartQty] = useState('1');
  const [partSearch, setPartSearch] = useState('');
  const [editLabor, setEditLabor] = useState('0');
  const [photos, setPhotos] = useState<JobCardPhotoItem[]>([]);
  const [photoType, setPhotoType] = useState<'before' | 'after'>('before');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const loadList = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (q.trim()) params.set('q', q.trim());
      const rows = await erpFetch<JobCardItem[]>(`/api/job-cards?${params.toString()}`);
      setJobCards(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load job cards.');
    }
  };

  const loadMeta = async () => {
    try {
      const [custs, mechs, parts] = await Promise.all([
        erpFetch<CustomerItem[]>('/api/customers'),
        erpFetch<MechanicOption[]>('/api/staff/mechanics'),
        erpFetch<PartItem[]>('/api/parts'),
      ]);
      setCustomers(custs);
      setMechanics(mechs);
      setPartsCatalog(parts);
    } catch {
      // ignore
    }
  };

  const loadDetail = async (id: number) => {
    try {
      const [data, pList] = await Promise.all([
        erpFetch<{ jobCard: JobCardItem; parts: JobCardPart[] }>(`/api/job-cards/${id}`),
        erpFetch<JobCardPhotoItem[]>(`/api/job-cards/${id}/photos`),
      ]);
      setDetail(data);
      setPhotos(pList);
      setSelectedId(id);
      setEditLabor(String(data.jobCard.labor_charges));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load job card.');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    try {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => {
        img.onload = async () => {
          const maxW = 900;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.72);
          await erpFetch(`/api/job-cards/${selectedId}/photos`, {
            method: 'POST',
            body: JSON.stringify({ photoType, imageData: compressed }),
          });
          await loadDetail(selectedId);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!selectedId) return;
    await erpFetch(`/api/job-cards/${selectedId}/photos/${photoId}`, { method: 'DELETE' });
    await loadDetail(selectedId);
  };

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, q]);

  useEffect(() => {
    loadMeta();
  }, []);

  const handleCustomerChange = async (custId: string) => {
    setForm({ ...form, customerId: custId, vehicleId: '' });
    if (!custId) {
      setVehicles([]);
      return;
    }
    try {
      const data = await erpFetch<{ vehicles: VehicleItem[] }>(`/api/customers/${custId}`);
      setVehicles(data.vehicles);
      if (data.vehicles[0]) {
        setForm((prev) => ({ ...prev, customerId: custId, vehicleId: String(data.vehicles[0].id) }));
      }
    } catch {
      setVehicles([]);
    }
  };

  const toggleWorkType = (wt: string) => {
    setForm((prev) => {
      const exists = prev.workTypes.includes(wt);
      const next = exists
        ? prev.workTypes.length > 1
          ? prev.workTypes.filter((x) => x !== wt)
          : prev.workTypes
        : [...prev.workTypes, wt];
      return { ...prev, workTypes: next };
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await erpFetch<JobCardItem>('/api/job-cards', {
        method: 'POST',
        body: JSON.stringify({
          customerId: Number(form.customerId),
          vehicleId: form.vehicleId ? Number(form.vehicleId) : null,
          complaint: form.complaint,
          vehicleCondition: form.vehicleCondition,
          workTypes: form.workTypes.join(', '),
          assignedMechanicId: form.assignedMechanicId ? Number(form.assignedMechanicId) : null,
          laborCharges: Number(form.laborCharges) || 0,
        }),
      });
      setShowCreate(false);
      setForm({
        customerId: '',
        vehicleId: '',
        complaint: '',
        vehicleCondition: '',
        workTypes: ['Mechanical'],
        assignedMechanicId: '',
        laborCharges: '0',
      });
      await loadList();
      await loadDetail(created.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create job card.');
    }
  };

  const updateStatus = async (status: JobCardStatus) => {
    if (!selectedId) return;
    await erpFetch(`/api/job-cards/${selectedId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadDetail(selectedId);
    await loadList();
    onChanged();
  };

  const saveLabor = async () => {
    if (!selectedId) return;
    await erpFetch(`/api/job-cards/${selectedId}`, {
      method: 'PATCH',
      body: JSON.stringify({ laborCharges: Number(editLabor) || 0 }),
    });
    await loadDetail(selectedId);
    await loadList();
  };

  const handleAddPart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !addPartId) return;
    setError(null);
    try {
      await erpFetch(`/api/job-cards/${selectedId}/parts`, {
        method: 'POST',
        body: JSON.stringify({
          partId: Number(addPartId),
          qty: Number(addPartQty) || 1,
        }),
      });
      setAddPartId('');
      setAddPartQty('1');
      await loadDetail(selectedId);
      await loadList();
      await loadMeta();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add part.');
    }
  };

  const handleRemovePart = async (itemId: number) => {
    if (!selectedId) return;
    await erpFetch(`/api/job-cards/${selectedId}/parts/${itemId}`, { method: 'DELETE' });
    await loadDetail(selectedId);
    await loadList();
    await loadMeta();
    onChanged();
  };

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
              placeholder="Search JC#, customer, plate number, or complaint..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:pb-0">
            {[
              { id: 'all', label: 'All' },
              { id: 'waiting', label: 'Waiting' },
              { id: 'in_progress', label: 'In Progress' },
              { id: 'completed', label: 'Completed' },
              { id: 'delivered', label: 'Delivered' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  statusFilter === st.id
                    ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                    : 'border-slate-800 bg-slate-900 text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Job Card</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Create Job Card Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-white">Create New Job Card / Work Order</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              required
              value={form.customerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Select Customer / Shopkeeper *</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>

            <select
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Select Vehicle (Optional)</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate_number} — {v.brand} {v.model}
                </option>
              ))}
            </select>

            <select
              value={form.assignedMechanicId}
              onChange={(e) => setForm({ ...form, assignedMechanicId: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Assign Mechanic</option>
              {mechanics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.role})
                </option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              placeholder="Estimated Labor (PKR)"
              value={form.laborCharges}
              onChange={(e) => setForm({ ...form, laborCharges: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Work Type:</span>
            {WORK_TYPES.map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => toggleWorkType(wt)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  form.workTypes.includes(wt)
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                {wt}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Customer Complaint / Issue *"
              value={form.complaint}
              onChange={(e) => setForm({ ...form, complaint: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Vehicle Condition (scratches, fuel, mileage)"
              value={form.vehicleCondition}
              onChange={(e) => setForm({ ...form, vehicleCondition: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Create Job Card
            </button>
          </div>
        </form>
      )}

      {/* Split View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {jobCards.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-8 text-center text-xs text-slate-400">
              No job cards found. Click &ldquo;New Job Card&rdquo; to open a work order.
            </div>
          ) : (
            jobCards.map((jc) => (
              <button
                key={jc.id}
                type="button"
                onClick={() => loadDetail(jc.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  selectedId === jc.id
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#070b12] hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-400">{jc.job_number}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGES[jc.status]}`}>
                        {jc.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-white">{jc.customer_name}</p>
                    <p className="text-xs text-slate-400">
                      {jc.plate_number ? `${jc.plate_number} • ${jc.vehicle_brand} ${jc.vehicle_model}` : 'No vehicle linked'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-sm font-extrabold text-emerald-400">
                      PKR {Number(jc.grand_total).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500">{jc.work_types}</p>
                  </div>
                </div>
                <p className="mt-2 truncate text-xs text-slate-300">{jc.complaint}</p>
              </button>
            ))
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-[#070b12]/60 p-10 text-center text-xs text-slate-400">
              Select a Job Card on the left to manage parts (auto stock deduction), labor charges, status, or create an invoice.
            </div>
          ) : (
            <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-cyan-400" />
                    <span className="font-mono text-sm font-bold text-cyan-400">{detail.jobCard.job_number}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGES[detail.jobCard.status]}`}>
                      {detail.jobCard.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    {detail.jobCard.customer_name} ({detail.jobCard.customer_phone})
                  </h3>
                  <p className="text-xs text-slate-400">
                    {detail.jobCard.plate_number
                      ? `${detail.jobCard.plate_number} — ${detail.jobCard.vehicle_brand} ${detail.jobCard.vehicle_model}`
                      : 'Vehicle TBD'}{' '}
                    • Mechanic: <strong className="text-slate-200">{detail.jobCard.assigned_mechanic_name || 'Unassigned'}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.jobCard.customer_phone && (
                    <a
                      href={getWhatsAppUrl(
                        `Assalam-o-Alaikum ${detail.jobCard.customer_name}! Aapki gaari (${detail.jobCard.plate_number || detail.jobCard.job_number}) tayyar hai. Total Bill: PKR ${Number(detail.jobCard.grand_total).toLocaleString()} — HyperTune Garage Islamabad.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp Ready</span>
                    </a>
                  )}
                  {(role === 'owner' || role === 'cashier') && !detail.jobCard.invoice_id && (
                    <button
                      type="button"
                      onClick={() => onOpenPosForJobCard(detail.jobCard.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>Create POS Bill</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Complaint & Status Controls */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-bold text-slate-400">Complaint:</p>
                  <p className="mt-0.5 text-slate-200">{detail.jobCard.complaint}</p>
                  {detail.jobCard.vehicle_condition && (
                    <p className="mt-1 text-slate-400">Condition: {detail.jobCard.vehicle_condition}</p>
                  )}
                </div>
                <div>
                  <p className="mb-1.5 font-bold text-slate-400">Update Status:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['waiting', 'in_progress', 'completed', 'delivered'] as JobCardStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateStatus(st)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold capitalize cursor-pointer ${
                          detail.jobCard.status === st
                            ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Parts Used (Auto Stock Deduction) */}
              <div>
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                  <Wrench className="h-4 w-4" />
                  Parts Used (Auto-Deducted from Stock)
                </h4>

                {!detail.jobCard.invoice_id && (
                  <div className="mt-2.5 space-y-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        value={partSearch}
                        onChange={(e) => setPartSearch(e.target.value)}
                        placeholder="Search spare part by name, SKU/code, or brand..."
                        className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                      />
                    </div>
                    <form onSubmit={handleAddPart} className="flex flex-col gap-2 sm:flex-row">
                      <select
                        required
                        value={addPartId}
                        onChange={(e) => setAddPartId(e.target.value)}
                        className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                      >
                        <option value="">Select Spare Part from Stock...</option>
                        {partsCatalog
                          .filter(
                            (p) =>
                              Number(p.stock_qty) > 0 &&
                              (!partSearch.trim() ||
                                p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
                                p.code.toLowerCase().includes(partSearch.toLowerCase()) ||
                                (p.alt_codes || '').toLowerCase().includes(partSearch.toLowerCase()) ||
                                (p.brand || '').toLowerCase().includes(partSearch.toLowerCase()))
                          )
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              [{p.code}] {p.name} (Stock: {p.stock_qty} • PKR {Number(p.retail_price).toLocaleString()})
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={addPartQty}
                        onChange={(e) => setAddPartQty(e.target.value)}
                        className="w-20 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-cyan-400 hover:bg-slate-700 cursor-pointer"
                      >
                        + Add Part
                      </button>
                    </form>
                  </div>
                )}

                <div className="mt-3 space-y-1.5 text-xs">
                  {detail.parts.length === 0 ? (
                    <p className="text-slate-500">No parts added yet.</p>
                  ) : (
                    detail.parts.map((p) => (
                      <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-900/60 px-3 py-2">
                        <div>
                          <span className="font-mono text-cyan-400">{p.part_code}</span> —{' '}
                          <span className="font-semibold text-white">{p.part_name}</span>
                          <span className="text-slate-400"> ({p.qty} × PKR {Number(p.unit_price).toLocaleString()})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-white">PKR {Number(p.line_total).toLocaleString()}</span>
                          {!detail.jobCard.invoice_id && (
                            <button
                              type="button"
                              onClick={() => handleRemovePart(p.id)}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                              title="Remove & Restore Stock"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Labor & Totals */}
              <div className="flex flex-col justify-between gap-4 border-t border-slate-800 pt-4 sm:flex-row sm:items-end">
                <div className="flex items-end gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                      Labor Charges (PKR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={Boolean(detail.jobCard.invoice_id)}
                      value={editLabor}
                      onChange={(e) => setEditLabor(e.target.value)}
                      className="w-36 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                    />
                  </div>
                  {!detail.jobCard.invoice_id && (
                    <button
                      type="button"
                      onClick={saveLabor}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:border-cyan-500 cursor-pointer"
                    >
                      Save Labor
                    </button>
                  )}
                </div>

                <div className="text-right text-xs space-y-1">
                  <p className="text-slate-400">
                    Parts: <strong className="text-white">PKR {Number(detail.jobCard.parts_total).toLocaleString()}</strong>
                  </p>
                  <p className="text-slate-400">
                    Labor: <strong className="text-white">PKR {Number(detail.jobCard.labor_charges).toLocaleString()}</strong>
                  </p>
                  <p className="font-display text-lg font-extrabold text-cyan-400">
                    Total: PKR {Number(detail.jobCard.grand_total).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Before & After Photos */}
              <div className="border-t border-slate-800 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                    <Camera className="h-4 w-4" />
                    Before &amp; After Vehicle Photos ({photos.length})
                  </h4>
                  <div className="flex items-center gap-2">
                    <select
                      value={photoType}
                      onChange={(e) => setPhotoType(e.target.value as 'before' | 'after')}
                      className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="before">Before Work</option>
                      <option value="after">After Work</option>
                    </select>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                    >
                      + Upload Photo
                    </button>
                  </div>
                </div>

                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {photos.map((ph) => (
                      <div key={ph.id} className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                        <img src={ph.image_data} alt={ph.photo_type} className="h-24 w-full object-cover" />
                        <span className={`absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          ph.photo_type === 'before' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
                        }`}>
                          {ph.photo_type}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(ph.id)}
                          className="absolute right-1.5 top-1.5 rounded bg-slate-950/80 p-1 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
