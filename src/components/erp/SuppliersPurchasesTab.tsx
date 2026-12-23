import { useEffect, useState } from 'react';
import { Eye, History, Plus, Printer, Search, ShoppingBag, Trash2, Truck, Wallet, X } from 'lucide-react';
import {
  PartItem,
  PriceHistoryItem,
  PurchaseBillItem,
  SupplierItem,
  SupplierLedgerItem,
  UserRole,
  erpFetch,
} from './ErpTypes';

interface SuppliersPurchasesTabProps {
  role: UserRole;
  onChanged: () => void;
}

interface PurchaseLine {
  partId: number;
  code: string;
  name: string;
  qty: number;
  weightValue: number;
  weightUnit: 'kg' | 'g' | 'L';
  unitCost: number;
  newRetailPrice: number;
}

export function SuppliersPurchasesTab({ role, onChanged }: SuppliersPurchasesTabProps) {
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [parts, setParts] = useState<PartItem[]>([]);
  const [bills, setBills] = useState<PurchaseBillItem[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryItem[]>([]);

  const [showAddSup, setShowAddSup] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', company: '', phone: '', address: '', openingBalance: '' });

  const [selectedSupId, setSelectedSupId] = useState<number | null>(null);
  const [supDetail, setSupDetail] = useState<{ supplier: SupplierItem; ledger: SupplierLedgerItem[] } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');

  // Purchase Bill builder
  const [pbSupplierId, setPbSupplierId] = useState('');
  const [pbPartSearch, setPbPartSearch] = useState('');
  const [pbPartId, setPbPartId] = useState('');
  const [pbQty, setPbQty] = useState('1');
  const [pbWeight, setPbWeight] = useState('');
  const [pbWeightUnit, setPbWeightUnit] = useState<'kg' | 'g' | 'L'>('kg');
  const [pbCost, setPbCost] = useState('');
  const [pbRetail, setPbRetail] = useState('');
  const [pbLines, setPbLines] = useState<PurchaseLine[]>([]);
  const [pbPaid, setPbPaid] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [viewBill, setViewBill] = useState<{
    bill: PurchaseBillItem;
    items: { id: number; part_code: string; part_name: string; qty: number; weight_value: number; weight_unit: string; unit_cost: number; line_total: number }[];
    supplier: SupplierItem | null;
  } | null>(null);

  const openPurchaseBill = async (billId: number) => {
    try {
      const data = await erpFetch<{
        bill: PurchaseBillItem;
        items: { id: number; part_code: string; part_name: string; qty: number; weight_value: number; weight_unit: string; unit_cost: number; line_total: number }[];
        supplier: SupplierItem | null;
      }>(`/api/purchases/${billId}`);
      setViewBill(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load purchase bill.');
    }
  };

  const loadAll = async () => {
    try {
      const [sups, pts, pbs, hist] = await Promise.all([
        erpFetch<SupplierItem[]>('/api/suppliers'),
        erpFetch<PartItem[]>('/api/parts'),
        erpFetch<PurchaseBillItem[]>('/api/purchases'),
        erpFetch<PriceHistoryItem[]>('/api/parts/price-history'),
      ]);
      setSuppliers(sups);
      setParts(pts);
      setBills(pbs);
      setPriceHistory(hist);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load suppliers/purchases.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const loadSupplierDetail = async (id: number) => {
    const data = await erpFetch<{ supplier: SupplierItem; ledger: SupplierLedgerItem[] }>(`/api/suppliers/${id}`);
    setSupDetail(data);
    setSelectedSupId(id);
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await erpFetch('/api/suppliers', {
        method: 'POST',
        body: JSON.stringify({
          ...supForm,
          openingBalance: Number(supForm.openingBalance) || 0,
        }),
      });
      setSupForm({ name: '', company: '', phone: '', address: '', openingBalance: '' });
      setShowAddSup(false);
      setMsg('Supplier saved.');
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add supplier.');
    }
  };

  const handleSupplierPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupId) return;
    setError(null);
    try {
      await erpFetch(`/api/suppliers/${selectedSupId}/payment`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(payAmount), paymentMethod: payMethod }),
      });
      setPayAmount('');
      setMsg('Supplier payment recorded.');
      await loadSupplierDetail(selectedSupId);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed.');
    }
  };

  const addPurchaseLine = () => {
    const part = parts.find((p) => String(p.id) === pbPartId);
    if (!part) return;
    const qty = Math.max(1, Number(pbQty) || 1);
    const weightValue = Math.max(0, Number(pbWeight) || 0);
    const unitCost = Number(pbCost) || Number(part.purchase_price ?? 0);
    const newRetail = Number(pbRetail) || Number(part.retail_price);

    setPbLines((prev) => [
      ...prev,
      {
        partId: part.id,
        code: part.code,
        name: part.name,
        qty,
        weightValue,
        weightUnit: pbWeightUnit,
        unitCost,
        newRetailPrice: newRetail,
      },
    ]);
    setPbPartId('');
    setPbQty('1');
    setPbWeight('');
    setPbWeightUnit('kg');
    setPbCost('');
    setPbRetail('');
  };

  const pbTotal = pbLines.reduce((s, l) => s + l.qty * l.unitCost, 0);
  const pbTotalWeightKg = pbLines.reduce(
    (s, l) =>
      s + (l.weightUnit === 'L' ? 0 : l.weightUnit === 'g' ? l.weightValue / 1000 : l.weightValue) * l.qty,
    0
  );

  const handleCreatePurchaseBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pbSupplierId || pbLines.length === 0) return;
    setError(null);
    setMsg(null);
    try {
      const created = await erpFetch<PurchaseBillItem>('/api/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: Number(pbSupplierId),
          items: pbLines,
          paidAmount: pbPaid === '' ? pbTotal : Number(pbPaid) || 0,
        }),
      });
      setPbLines([]);
      setPbPaid('');
      setMsg(`Purchase Bill ${created.bill_number} saved — Stock automatically increased!`);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Purchase bill failed.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}
      {msg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      {/* New Purchase Bill */}
      <form
        onSubmit={handleCreatePurchaseBill}
        className="rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <ShoppingBag className="h-4 w-4 text-cyan-400" />
            New Purchase Bill (Auto-Increases Stock)
          </h3>
          <select
            required
            value={pbSupplierId}
            onChange={(e) => setPbSupplierId(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            <option value="">Select Supplier *</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.company || s.name} ({s.phone})
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={pbPartSearch}
            onChange={(e) => setPbPartSearch(e.target.value)}
            placeholder="Search part by name, SKU/code, or brand..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
          <select
            value={pbPartId}
            onChange={(e) => {
              setPbPartId(e.target.value);
              const p = parts.find((x) => String(x.id) === e.target.value);
              if (p) {
                setPbCost(String(p.purchase_price ?? 0));
                setPbRetail(String(p.retail_price));
                setPbWeight(p.weight_value ? String(p.weight_value) : '');
                setPbWeightUnit(p.weight_unit === 'g' ? 'g' : p.weight_unit === 'L' ? 'L' : 'kg');
              }
            }}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-2"
          >
            <option value="">Select Part to Restock...</option>
            {parts
              .filter((p) => {
                const pq = pbPartSearch.trim().toLowerCase();
                if (!pq) return true;
                return (
                  p.name.toLowerCase().includes(pq) ||
                  p.code.toLowerCase().includes(pq) ||
                  (p.alt_codes || '').toLowerCase().includes(pq) ||
                  (p.brand || '').toLowerCase().includes(pq)
                );
              })
              .map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.code}] {p.name} (Stock: {p.stock_qty})
                </option>
              ))}
          </select>
          <input
            type="number"
            min={1}
            placeholder="Qty"
            value={pbQty}
            onChange={(e) => setPbQty(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-1">
            <input
              type="number"
              step="any"
              min={0}
              placeholder="Weight"
              value={pbWeight}
              onChange={(e) => setPbWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white"
            />
            <select
              aria-label="Item Weight Unit"
              value={pbWeightUnit}
              onChange={(e) => setPbWeightUnit(e.target.value as 'kg' | 'g' | 'L')}
              className="rounded-xl border border-slate-800 bg-slate-900 px-2 py-2 text-xs font-bold text-cyan-400"
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
            </select>
          </div>
          <input
            type="number"
            min={0}
            placeholder="Unit Cost (PKR)"
            value={pbCost}
            onChange={(e) => setPbCost(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            min={0}
            placeholder="New Retail (PKR)"
            value={pbRetail}
            onChange={(e) => setPbRetail(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <button
            type="button"
            onClick={addPurchaseLine}
            className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-cyan-400 hover:bg-slate-700 cursor-pointer"
          >
            + Add Item
          </button>
        </div>

        {pbLines.length > 0 && (
          <div className="space-y-1.5 text-xs">
            {pbLines.map((l, idx) => (
              <div key={`${l.partId}-${idx}`} className="flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2">
                <span>
                  <strong className="text-cyan-400">{l.code}</strong> — {l.name} ({l.qty} × PKR {l.unitCost.toLocaleString()}
                  {l.weightValue > 0 ? ` • ${l.weightValue} ${l.weightUnit}/pc` : ''})
                </span>
                <div className="flex items-center gap-3">
                  <strong className="text-white">PKR {(l.qty * l.unitCost).toLocaleString()}</strong>
                  <button
                    type="button"
                    onClick={() => setPbLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-4 text-sm font-extrabold">
                <span className="text-cyan-400">Bill Total: PKR {pbTotal.toLocaleString()}</span>
                {pbTotalWeightKg > 0 && (
                  <span className="text-amber-400">Total Weight: {pbTotalWeightKg.toFixed(2)} kg</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder={`Paid (default ${pbTotal})`}
                  value={pbPaid}
                  onChange={(e) => setPbPaid(e.target.value)}
                  className="w-44 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                >
                  Save Purchase Bill
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Suppliers + Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#070b12] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <Truck className="h-4 w-4 text-cyan-400" />
              Suppliers ({suppliers.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowAddSup(!showAddSup)}
              className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {showAddSup && (
            <form onSubmit={handleAddSupplier} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <input
                required
                placeholder="Contact Name *"
                value={supForm.name}
                onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <input
                placeholder="Company / Shop Name"
                value={supForm.company}
                onChange={(e) => setSupForm({ ...supForm, company: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <input
                required
                placeholder="Phone *"
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                placeholder="Opening Payable (PKR)"
                value={supForm.openingBalance}
                onChange={(e) => setSupForm({ ...supForm, openingBalance: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <button type="submit" className="w-full rounded-lg bg-cyan-500 py-1.5 text-xs font-bold text-slate-950 cursor-pointer">
                Save Supplier
              </button>
            </form>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={supplierSearch}
              onChange={(e) => setSupplierSearch(e.target.value)}
              placeholder="Search supplier by name, company, or phone..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            {suppliers
              .filter((s) => {
                const sq = supplierSearch.trim().toLowerCase();
                if (!sq) return true;
                return (
                  s.name.toLowerCase().includes(sq) ||
                  (s.company || '').toLowerCase().includes(sq) ||
                  s.phone.toLowerCase().includes(sq)
                );
              })
              .map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadSupplierDetail(s.id)}
                className={`w-full rounded-xl border p-3 text-left text-xs cursor-pointer ${
                  selectedSupId === s.id ? 'border-cyan-400 bg-cyan-500/10' : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="flex justify-between">
                  <strong className="text-white">{s.company || s.name}</strong>
                  <span className={Number(s.balance) > 0 ? 'font-bold text-rose-400' : 'text-emerald-400'}>
                    {Number(s.balance) > 0 ? `Payable: PKR ${Number(s.balance).toLocaleString()}` : 'Clear'}
                  </span>
                </div>
                <p className="text-slate-400">{s.name} • {s.phone}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Supplier Ledger + Price History */}
        <div className="space-y-5 lg:col-span-7">
          {supDetail && (
            <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-display text-base font-bold text-white">
                    {supDetail.supplier.company || supDetail.supplier.name}
                  </h4>
                  <p className="text-xs text-rose-400 font-bold">
                    Payable Balance: PKR {Number(supDetail.supplier.balance).toLocaleString()}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSupplierPayment} className="flex flex-wrap gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Payment Amount (PKR)"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                >
                  <option value="cash">Cash</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="easypaisa_jazzcash">EasyPaisa / JazzCash</option>
                </select>
                <button type="submit" className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">
                  <Wallet className="h-3.5 w-3.5" />
                  <span>Pay Supplier</span>
                </button>
              </form>

              <div className="space-y-1 text-xs">
                {supDetail.ledger.map((l) => (
                  <div key={l.id} className="flex justify-between rounded-lg bg-slate-900/60 px-3 py-1.5">
                    <span className="text-slate-300">{l.description}</span>
                    <span className={l.entry_type === 'bill' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {l.entry_type === 'bill' ? '+' : '-'} PKR {Number(l.amount).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Purchase Bills & Price Change History */}
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
            <h4 className="font-display text-sm font-bold text-white">Recent Purchase Bills ({bills.length})</h4>
            <div className="space-y-1.5 text-xs">
              {bills.slice(0, 10).map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/60 px-3 py-2">
                  <span>
                    <strong className="font-mono text-cyan-400">{b.bill_number}</strong> • {b.supplier_name}
                    {Number(b.total_weight_kg || 0) > 0 && (
                      <span className="ml-2 text-amber-400">({Number(b.total_weight_kg).toFixed(2)} kg)</span>
                    )}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-white">PKR {Number(b.total_amount).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => openPurchaseBill(b.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View Bill</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-800 pt-4">
              <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <History className="h-4 w-4 text-cyan-400" />
                Part Price Change History
              </h4>
              <div className="mt-2 space-y-1.5 text-xs">
                {priceHistory.length === 0 ? (
                  <p className="text-slate-500">No price changes recorded yet.</p>
                ) : (
                  priceHistory.slice(0, 6).map((ph) => (
                    <div key={ph.id} className="rounded-xl bg-slate-900/60 px-3 py-2">
                      <span className="font-mono text-cyan-400">{ph.part_code}</span> — {ph.part_name}
                      {role === 'owner' && ph.new_purchase_price !== undefined && (
                        <span className="ml-2 text-amber-400">
                          Cost: {ph.old_purchase_price} → {ph.new_purchase_price}
                        </span>
                      )}
                      <span className="ml-2 text-emerald-400">
                        Retail: {ph.old_retail_price} → {ph.new_retail_price}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Bill Detail Modal */}
      {viewBill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
          onClick={() => setViewBill(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-800 bg-[#070b12] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-cyan-400">{viewBill.bill.bill_number}</span>
                <h3 className="font-display text-lg font-bold text-white">{viewBill.bill.supplier_name}</h3>
                <p className="text-[11px] text-slate-400">
                  Date: {viewBill.bill.created_at} • By: {viewBill.bill.created_by}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button type="button" onClick={() => setViewBill(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              {viewBill.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2">
                  <div>
                    <span className="font-mono text-cyan-400">{it.part_code}</span> —{' '}
                    <strong className="text-white">{it.part_name}</strong>
                    <p className="text-[11px] text-slate-400">
                      Qty: {it.qty} × PKR {Number(it.unit_cost).toLocaleString()}
                      {Number(it.weight_value) > 0 ? ` • ${it.weight_value} ${it.weight_unit}` : ''}
                    </p>
                  </div>
                  <strong className="text-white">PKR {Number(it.line_total).toLocaleString()}</strong>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1 border-t border-slate-800 pt-3 text-xs">
              {Number(viewBill.bill.total_weight_kg || 0) > 0 && (
                <p className="flex justify-between text-amber-400 font-bold">
                  <span>Total Weight:</span>
                  <span>{Number(viewBill.bill.total_weight_kg).toFixed(2)} kg</span>
                </p>
              )}
              <p className="flex justify-between text-sm font-extrabold text-cyan-400">
                <span>Total Amount:</span>
                <span>PKR {Number(viewBill.bill.total_amount).toLocaleString()}</span>
              </p>
              <p className="flex justify-between text-emerald-400">
                <span>Paid Amount:</span>
                <span>PKR {Number(viewBill.bill.paid_amount).toLocaleString()}</span>
              </p>
              {Number(viewBill.bill.due_amount) > 0 && (
                <p className="flex justify-between font-bold text-rose-400">
                  <span>Balance Payable:</span>
                  <span>PKR {Number(viewBill.bill.due_amount).toLocaleString()}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
