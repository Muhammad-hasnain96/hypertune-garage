import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Download,
  Edit2,
  FileSpreadsheet,
  MapPin,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PartItem, StockMovement, UserRole, erpFetch, findMatchedOeNumber } from './ErpTypes';
import { QrLabelModal } from './QrLabelModal';

interface InventoryTabProps {
  role: UserRole;
  onChanged: () => void;
}

export function InventoryTab({ role, onChanged }: InventoryTabProps) {
  const [parts, setParts] = useState<PartItem[]>([]);
  const [q, setQ] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    brand: '',
    compatibleVehicle: '',
    rackLocation: '',
    altCodes: '',
    weightValue: '',
    weightUnit: 'kg' as 'kg' | 'g' | 'L',
    purchasePrice: '',
    retailPrice: '',
    wholesalePrice: '',
    stockQty: '',
    minStockAlert: '5',
  });

  const [movePart, setMovePart] = useState<PartItem | null>(null);
  const [moveType, setMoveType] = useState<'restock' | 'transfer' | 'damage' | 'return'>('restock');
  const [moveQty, setMoveQty] = useState('1');
  const [moveLoc, setMoveLoc] = useState('');
  const [moveNotes, setMoveNotes] = useState('');
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [qrPart, setQrPart] = useState<PartItem | null>(null);
  const [editPart, setEditPart] = useState<PartItem | null>(null);
  const [editForm, setEditForm] = useState({
    code: '',
    altCodes: '',
    name: '',
    brand: '',
    compatibleVehicle: '',
    rackLocation: '',
    weightValue: '',
    weightUnit: 'kg' as 'kg' | 'g' | 'L',
    purchasePrice: '',
    retailPrice: '',
    wholesalePrice: '',
    minStockAlert: '5',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadParts = async () => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (lowStockOnly) params.set('lowStock', 'true');
      const data = await erpFetch<PartItem[]>(`/api/parts?${params.toString()}`);
      setParts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load parts.');
    }
  };

  useEffect(() => {
    loadParts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lowStockOnly]);

  const handleAddPart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      await erpFetch('/api/parts', {
        method: 'POST',
        body: JSON.stringify({
          code: form.code,
          name: form.name,
          brand: form.brand,
          compatibleVehicle: form.compatibleVehicle,
          rackLocation: form.rackLocation,
          altCodes: form.altCodes,
          weightValue: Number(form.weightValue) || 0,
          weightUnit: form.weightUnit,
          purchasePrice: Number(form.purchasePrice) || 0,
          retailPrice: Number(form.retailPrice) || 0,
          wholesalePrice: Number(form.wholesalePrice) || 0,
          stockQty: Number(form.stockQty) || 0,
          minStockAlert: Number(form.minStockAlert) || 5,
        }),
      });
      setForm({
        code: '',
        name: '',
        brand: '',
        compatibleVehicle: '',
        rackLocation: '',
        altCodes: '',
        weightValue: '',
        weightUnit: 'kg',
        purchasePrice: '',
        retailPrice: '',
        wholesalePrice: '',
        stockQty: '',
        minStockAlert: '5',
      });
      setShowAdd(false);
      setStatusMsg('Part added to inventory.');
      await loadParts();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add part.');
    }
  };

  const openMovement = async (part: PartItem) => {
    setMovePart(part);
    setMoveLoc(part.rack_location || '');
    setMoveQty('1');
    setMoveNotes('');
    setMoveType('restock');
    try {
      const hist = await erpFetch<StockMovement[]>(`/api/parts/${part.id}/movements`);
      setMovements(hist);
    } catch {
      setMovements([]);
    }
  };

  const handleMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movePart) return;
    setError(null);
    try {
      await erpFetch(`/api/parts/${movePart.id}/movement`, {
        method: 'POST',
        body: JSON.stringify({
          movementType: moveType,
          qty: Number(moveQty) || 0,
          toLocation: moveLoc,
          notes: moveNotes,
        }),
      });
      setMovePart(null);
      setStatusMsg('Stock movement recorded.');
      await loadParts();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Movement failed.');
    }
  };

  const handleDelete = async (part: PartItem) => {
    setError(null);
    try {
      await erpFetch(`/api/parts/${part.id}`, { method: 'DELETE' });
      setStatusMsg(`Deleted ${part.code}.`);
      await loadParts();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const openEditPart = (part: PartItem) => {
    setEditPart(part);
    setEditForm({
      code: part.code,
      altCodes: part.alt_codes || '',
      name: part.name,
      brand: part.brand || '',
      compatibleVehicle: part.compatible_vehicle || '',
      rackLocation: part.rack_location || '',
      weightValue: part.weight_value ? String(part.weight_value) : '',
      weightUnit: part.weight_unit === 'g' ? 'g' : part.weight_unit === 'L' ? 'L' : 'kg',
      purchasePrice: part.purchase_price !== undefined ? String(part.purchase_price) : '',
      retailPrice: String(part.retail_price),
      wholesalePrice: String(part.wholesale_price),
      minStockAlert: String(part.min_stock_alert),
    });
  };

  const handleEditPartSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPart) return;
    setError(null);
    setStatusMsg(null);
    try {
      await erpFetch(`/api/parts/${editPart.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          code: editForm.code,
          altCodes: editForm.altCodes,
          name: editForm.name,
          brand: editForm.brand,
          compatibleVehicle: editForm.compatibleVehicle,
          rackLocation: editForm.rackLocation,
          weightValue: Number(editForm.weightValue) || 0,
          weightUnit: editForm.weightUnit,
          purchasePrice: role === 'owner' && editForm.purchasePrice !== '' ? Number(editForm.purchasePrice) : undefined,
          retailPrice: Number(editForm.retailPrice) || 0,
          wholesalePrice: Number(editForm.wholesalePrice) || 0,
          minStockAlert: Number(editForm.minStockAlert) || 5,
        }),
      });
      setEditPart(null);
      setStatusMsg('Part & SKU updated (previous SKU preserved in Old SKUs).');
      await loadParts();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    try {
      const XLSX = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const res = await erpFetch<{ inserted: number; updated: number }>('/api/parts/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      setStatusMsg(`Excel imported: ${res.inserted} added, ${res.updated} updated.`);
      await loadParts();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel import failed.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadSampleExcel = async () => {
    const XLSX = await import('xlsx');
    const sample = [
      {
        code: 'HT-PAD-001',
        name: 'Corolla Front Brake Pads',
        brand: 'Toyota OEM',
        compatible_vehicle: 'Toyota Corolla 2015-2024',
        rack_location: 'Rack 1 - Bin A - Shelf 2',
        weight_value: 1.5,
        weight_unit: 'kg',
        purchase_price: 6500,
        retail_price: 9200,
        wholesale_price: 8000,
        stock_qty: 12,
        min_stock_alert: 4,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Parts');
    XLSX.writeFile(wb, 'hypertune-parts-template.xlsx');
  };

  const canEdit = role === 'owner' || role === 'cashier';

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
              placeholder="Search part name, code, brand, car, or rack location..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
              lowStockOnly
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            <span>Low Stock Alerts</span>
          </button>
        </div>

        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={downloadSampleExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Template</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Import Excel/CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(!showAdd)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Part</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Add Part Form */}
      {showAdd && canEdit && (
        <form
          onSubmit={handleAddPart}
          className="rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-white">Add New Inventory Part</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              placeholder="Part Code / SKU *"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              required
              placeholder="Part Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              placeholder="Brand / Company"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              placeholder="Compatible Vehicle(s)"
              value={form.compatibleVehicle}
              onChange={(e) => setForm({ ...form, compatibleVehicle: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              placeholder="Location (e.g. Rack 3, Bin B, Shelf 2)"
              value={form.rackLocation}
              onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                step="any"
                min={0}
                placeholder="Weight / Litre"
                value={form.weightValue}
                onChange={(e) => setForm({ ...form, weightValue: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              />
              <select
                aria-label="Weight Unit"
                value={form.weightUnit}
                onChange={(e) => setForm({ ...form, weightUnit: e.target.value as 'kg' | 'g' | 'L' })}
                className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs font-bold text-cyan-400 focus:border-cyan-500 focus:outline-none"
              >
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L (Litre)</option>
              </select>
            </div>
            {role === 'owner' && (
              <input
                type="number"
                placeholder="Purchase Rate (PKR)"
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              />
            )}
            <input
              type="number"
              required
              placeholder="Retail Rate (PKR) *"
              value={form.retailPrice}
              onChange={(e) => setForm({ ...form, retailPrice: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              type="number"
              required
              placeholder="Shopkeeper Wholesale Rate (PKR) *"
              value={form.wholesalePrice}
              onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              type="number"
              required
              placeholder="Opening Stock Qty *"
              value={form.stockQty}
              onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <input
              type="number"
              placeholder="Min Alert Qty (default 5)"
              value={form.minStockAlert}
              onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-400">
              OE / Replacement Part Numbers (Supersession — paste multiple separated by comma or new line)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. 34 10 6 882 418, 34 10 6 884 492, 6 860 019..."
              value={form.altCodes}
              onChange={(e) => setForm({ ...form, altCodes: e.target.value })}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              Save Part
            </button>
          </div>
        </form>
      )}

      {/* Parts List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {parts.map((part) => {
          const isLow = Number(part.stock_qty) <= Number(part.min_stock_alert);
          const matchedOe = findMatchedOeNumber(part, q);
          return (
            <div
              key={part.id}
              className={`rounded-2xl border p-4 ${
                isLow
                  ? 'border-rose-500/40 bg-rose-950/10'
                  : 'border-slate-800 bg-[#070b12]'
              }`}
            >
              {matchedOe && (
                <div className="mb-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
                  Replacement Match: <span className="font-mono text-white">{matchedOe}</span> → In Stock as{' '}
                  <span className="font-mono text-cyan-300">[{part.code}]</span> (Qty: {part.stock_qty})
                </div>
              )}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-cyan-400">{part.code}</span>
                    {isLow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        <AlertTriangle className="h-3 w-3" />
                        Stock Low
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-white">{part.name}</h4>
                  <p className="text-xs text-slate-400">
                    {part.brand || 'OEM'} • {part.compatible_vehicle || 'Universal'}
                  </p>
                  {part.alt_codes && (
                    <p className="mt-1 line-clamp-2 text-[10px] text-slate-500" title={part.alt_codes}>
                      OE / Replacement #s: <span className="font-mono text-slate-400">{part.alt_codes}</span>
                    </p>
                  )}
                </div>

                <div className="text-right shrink-0">
                  <p className={`font-display text-xl font-extrabold ${isLow ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {part.stock_qty}
                  </p>
                  <p className="text-[10px] text-slate-500">Min: {part.min_stock_alert}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px]">
                  <MapPin className="h-3 w-3 text-cyan-400" />
                  {part.rack_location || 'Unassigned'}
                </span>
                {Number(part.weight_value || 0) > 0 && (
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                    {part.weight_unit === 'L' ? 'Volume' : 'Weight'}: {part.weight_value} {part.weight_unit || 'kg'}
                  </span>
                )}
                <span>Retail: <strong className="text-white">PKR {Number(part.retail_price).toLocaleString()}</strong></span>
                <span>Shopkeeper: <strong className="text-cyan-400">PKR {Number(part.wholesale_price).toLocaleString()}</strong></span>
                {role === 'owner' && part.purchase_price !== undefined && (
                  <span>Cost: <strong className="text-amber-400">PKR {Number(part.purchase_price).toLocaleString()}</strong></span>
                )}
              </div>

              {canEdit && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditPart(part)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:border-cyan-500 cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit / SKU</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrPart(part)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5 text-cyan-400" />
                    <span>QR Label</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openMovement(part)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Stock / Transfer</span>
                  </button>
                  {role === 'owner' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(part)}
                      aria-label="Delete part"
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {qrPart && <QrLabelModal part={qrPart} onClose={() => setQrPart(null)} />}

      {/* Edit Part / SKU Modal */}
      {editPart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          onClick={() => setEditPart(null)}
        >
          <form
            onSubmit={handleEditPartSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto space-y-3 rounded-3xl border border-slate-800 bg-[#070b12] p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">Edit Part &amp; Update SKU</h3>
              <button type="button" onClick={() => setEditPart(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">Current Part Code / SKU *</label>
              <input
                required
                value={editForm.code}
                onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                OE / Replacement Part Numbers (comma or new line)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. 34 10 6 882 418, 34 10 6 884 492..."
                value={editForm.altCodes}
                onChange={(e) => setEditForm({ ...editForm, altCodes: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">Part Name *</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Brand</label>
                <input
                  value={editForm.brand}
                  onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Compatible Vehicle</label>
                <input
                  value={editForm.compatibleVehicle}
                  onChange={(e) => setEditForm({ ...editForm, compatibleVehicle: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Rack Location</label>
                <input
                  value={editForm.rackLocation}
                  onChange={(e) => setEditForm({ ...editForm, rackLocation: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Weight / Volume</label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={editForm.weightValue}
                    onChange={(e) => setEditForm({ ...editForm, weightValue: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                  <select
                    value={editForm.weightUnit}
                    onChange={(e) => setEditForm({ ...editForm, weightUnit: e.target.value as 'kg' | 'g' | 'L' })}
                    className="rounded-xl border border-slate-800 bg-slate-900 px-2 py-2 text-xs font-bold text-cyan-400"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="L">L</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {role === 'owner' && (
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">Cost (PKR)</label>
                  <input
                    type="number"
                    value={editForm.purchasePrice}
                    onChange={(e) => setEditForm({ ...editForm, purchasePrice: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Retail (PKR)</label>
                <input
                  type="number"
                  required
                  value={editForm.retailPrice}
                  onChange={(e) => setEditForm({ ...editForm, retailPrice: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Wholesale</label>
                <input
                  type="number"
                  required
                  value={editForm.wholesalePrice}
                  onChange={(e) => setEditForm({ ...editForm, wholesalePrice: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">Min Alert</label>
                <input
                  type="number"
                  value={editForm.minStockAlert}
                  onChange={(e) => setEditForm({ ...editForm, minStockAlert: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditPart(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Movement Modal */}
      {movePart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          onClick={() => setMovePart(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-800 bg-[#070b12] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-white">
              Stock Movement — {movePart.code}
            </h3>
            <p className="text-xs text-slate-400">{movePart.name} (Current Qty: {movePart.stock_qty})</p>

            <form onSubmit={handleMovementSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(['restock', 'transfer', 'damage', 'return'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMoveType(t)}
                    className={`rounded-xl border py-2 text-xs font-bold capitalize cursor-pointer ${
                      moveType === t
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                        : 'border-slate-800 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {moveType !== 'transfer' && (
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Quantity"
                  value={moveQty}
                  onChange={(e) => setMoveQty(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              )}

              {moveType === 'transfer' && (
                <input
                  required
                  placeholder="New Rack / Shelf Location"
                  value={moveLoc}
                  onChange={(e) => setMoveLoc(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              )}

              <input
                placeholder="Notes (optional)"
                value={moveNotes}
                onChange={(e) => setMoveNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMovePart(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer"
                >
                  Save Movement
                </button>
              </div>
            </form>

            {movements.length > 0 && (
              <div className="mt-5 border-t border-slate-800 pt-4">
                <p className="mb-2 text-xs font-bold uppercase text-slate-400">Recent Movements</p>
                <div className="space-y-1.5 text-[11px] text-slate-300">
                  {movements.slice(0, 6).map((m) => (
                    <div key={m.id} className="flex justify-between rounded-lg bg-slate-900/70 px-3 py-1.5">
                      <span>
                        <strong className="uppercase text-cyan-400">{m.movement_type}</strong> ({m.qty_change >= 0 ? `+${m.qty_change}` : m.qty_change})
                        {m.to_location ? ` → ${m.to_location}` : ''}
                      </span>
                      <span className="text-slate-500">{m.created_by}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
