import { useEffect, useMemo, useState } from 'react';
import { Printer, Receipt, RotateCcw, Search, ShoppingCart, Trash2 } from 'lucide-react';
import {
  CustomerItem,
  InvoiceRecord,
  JobCardItem,
  PartItem,
  erpFetch,
  findMatchedOeNumber,
  normalizeSkuText,
} from './ErpTypes';
import { InvoicePrintModal } from './InvoicePrintModal';

interface PosBillingTabProps {
  preselectedJobCardId: number | null;
  onClearPreselectedJobCard: () => void;
  onChanged: () => void;
}

interface CartRow {
  partId: number;
  code: string;
  name: string;
  qty: number;
  unitPrice: number;
  maxQty: number;
}

export function PosBillingTab({
  preselectedJobCardId,
  onClearPreselectedJobCard,
  onChanged,
}: PosBillingTabProps) {
  const [mode, setMode] = useState<'counter_sale' | 'service_bill'>(
    preselectedJobCardId ? 'service_bill' : 'counter_sale'
  );
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [parts, setParts] = useState<PartItem[]>([]);
  const [unbilledJobs, setUnbilledJobs] = useState<JobCardItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [selectedJobCardId, setSelectedJobCardId] = useState<string>(
    preselectedJobCardId ? String(preselectedJobCardId) : ''
  );
  const [cart, setCart] = useState<CartRow[]>([]);
  const [partSearch, setPartSearch] = useState('');

  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank' | 'easypaisa_jazzcash' | 'udhaar'>('cash');
  const [paidAmount, setPaidAmount] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [printInvoiceId, setPrintInvoiceId] = useState<number | null>(null);

  // Sales Return modal
  const [returnInv, setReturnInv] = useState<InvoiceRecord | null>(null);
  const [returnPartId, setReturnPartId] = useState('');
  const [returnPartName, setReturnPartName] = useState('');
  const [returnQty, setReturnQty] = useState('1');
  const [returnAmount, setReturnAmount] = useState('');
  const [returnReason, setReturnReason] = useState('Customer return');

  const loadAll = async () => {
    try {
      const [custs, pts, jcs, invs] = await Promise.all([
        erpFetch<CustomerItem[]>('/api/customers'),
        erpFetch<PartItem[]>('/api/parts'),
        erpFetch<JobCardItem[]>('/api/job-cards'),
        erpFetch<InvoiceRecord[]>('/api/invoices'),
      ]);
      setCustomers(custs);
      setParts(pts);
      setUnbilledJobs(jcs.filter((j) => !j.invoice_id));
      setInvoices(invs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load POS data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (preselectedJobCardId) {
      setMode('service_bill');
      setSelectedJobCardId(String(preselectedJobCardId));
    }
  }, [preselectedJobCardId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const selectedJobCard = useMemo(
    () => unbilledJobs.find((j) => String(j.id) === selectedJobCardId) || null,
    [unbilledJobs, selectedJobCardId]
  );

  // Re-price cart automatically if customer switches between Retail and Shopkeeper
  useEffect(() => {
    if (cart.length === 0) return;
    const isShop = selectedCustomer?.type === 'shopkeeper';
    setCart((prev) =>
      prev.map((row) => {
        const p = parts.find((x) => x.id === row.partId);
        if (!p) return row;
        return {
          ...row,
          unitPrice: isShop ? Number(p.wholesale_price) : Number(p.retail_price),
        };
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCustomerId]);

  const addToCart = (part: PartItem) => {
    const isShop = selectedCustomer?.type === 'shopkeeper';
    const price = isShop ? Number(part.wholesale_price) : Number(part.retail_price);
    setCart((prev) => {
      const existing = prev.find((c) => c.partId === part.id);
      if (existing) {
        return prev.map((c) =>
          c.partId === part.id ? { ...c, qty: Math.min(c.maxQty, c.qty + 1) } : c
        );
      }
      return [
        ...prev,
        {
          partId: part.id,
          code: part.code,
          name: part.name,
          qty: 1,
          unitPrice: price,
          maxQty: Number(part.stock_qty),
        },
      ];
    });
  };

  const subtotal = useMemo(() => {
    if (mode === 'service_bill') {
      return selectedJobCard ? Number(selectedJobCard.grand_total) : 0;
    }
    return cart.reduce((s, r) => s + r.qty * r.unitPrice, 0);
  }, [mode, selectedJobCard, cart]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal - (Number(discount) || 0) + (Number(tax) || 0));
  }, [subtotal, discount, tax]);

  const effectivePaid =
    paymentMethod === 'udhaar'
      ? 0
      : paidAmount === ''
      ? grandTotal
      : Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));

  const dueAmount = Math.max(0, grandTotal - effectivePaid);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const created = await erpFetch<InvoiceRecord>('/api/invoices', {
        method: 'POST',
        body: JSON.stringify({
          invoiceType: mode,
          jobCardId: mode === 'service_bill' ? Number(selectedJobCardId) : null,
          customerId: mode === 'counter_sale' && selectedCustomerId ? Number(selectedCustomerId) : null,
          items: mode === 'counter_sale' ? cart.map((c) => ({ partId: c.partId, qty: c.qty, unitPrice: c.unitPrice })) : [],
          discountAmount: Number(discount) || 0,
          taxAmount: Number(tax) || 0,
          paidAmount: effectivePaid,
          paymentMethod,
        }),
      });
      setCart([]);
      setDiscount('0');
      setTax('0');
      setPaidAmount('');
      setSelectedJobCardId('');
      onClearPreselectedJobCard();
      setStatusMsg(`Invoice ${created.invoice_number} created!`);
      setPrintInvoiceId(created.id);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnInv) return;
    setError(null);
    try {
      await erpFetch(`/api/invoices/${returnInv.id}/return`, {
        method: 'POST',
        body: JSON.stringify({
          partId: returnPartId ? Number(returnPartId) : null,
          partName: returnPartName,
          qty: Number(returnQty) || 1,
          refundAmount: Number(returnAmount) || 0,
          reason: returnReason,
        }),
      });
      setReturnInv(null);
      setStatusMsg('Sales Return / Credit Note recorded and stock/ledger updated.');
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Return failed.');
    }
  };

  const filteredParts = parts.filter(
    (p) =>
      Number(p.stock_qty) > 0 &&
      (!partSearch.trim() ||
        p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
        normalizeSkuText(p.code).includes(normalizeSkuText(partSearch)) ||
        normalizeSkuText(p.alt_codes || '').includes(normalizeSkuText(partSearch)))
  );

  return (
    <div className="space-y-6">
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

      {/* POS Builder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#070b12] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
              <ShoppingCart className="h-4 w-4 text-cyan-400" />
              POS Billing &amp; Counter Sale
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setMode('counter_sale')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  mode === 'counter_sale'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-800'
                }`}
              >
                Counter Sale
              </button>
              <button
                type="button"
                onClick={() => setMode('service_bill')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  mode === 'service_bill'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-800'
                }`}
              >
                Job Card Bill ({unbilledJobs.length})
              </button>
            </div>
          </div>

          {mode === 'service_bill' ? (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-300">
                Select Unbilled Job Card
              </label>
              <select
                value={selectedJobCardId}
                onChange={(e) => setSelectedJobCardId(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-xs text-white"
              >
                <option value="">Choose a Job Card...</option>
                {unbilledJobs.map((jc) => (
                  <option key={jc.id} value={jc.id}>
                    {jc.job_number} — {jc.customer_name} ({jc.plate_number || 'No Plate'}) • PKR{' '}
                    {Number(jc.grand_total).toLocaleString()}
                  </option>
                ))}
              </select>
              {selectedJobCard && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs space-y-1">
                  <p className="font-bold text-white">{selectedJobCard.customer_name}</p>
                  <p className="text-slate-400">Complaint: {selectedJobCard.complaint}</p>
                  <p className="text-cyan-400">
                    Parts: PKR {Number(selectedJobCard.parts_total).toLocaleString()} + Labor: PKR{' '}
                    {Number(selectedJobCard.labor_charges).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-xs text-white"
              >
                <option value="">Walk-in Customer (Retail Rate)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type === 'shopkeeper' ? 'Shopkeeper Wholesale' : 'Retail'})
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={partSearch}
                  onChange={(e) => setPartSearch(e.target.value)}
                  placeholder="Search part to add to bill..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white"
                />
              </div>

              <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                {filteredParts.map((p) => {
                  const price =
                    selectedCustomer?.type === 'shopkeeper' ? p.wholesale_price : p.retail_price;
                  const matchedOe = findMatchedOeNumber(p, partSearch);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToCart(p)}
                      className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 text-left hover:border-cyan-500/60 cursor-pointer"
                    >
                      <div className="flex justify-between text-[11px]">
                        <span className="font-mono text-cyan-400">{p.code}</span>
                        <span className="text-slate-400">Stock: {p.stock_qty}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-white">{p.name}</p>
                      {matchedOe && (
                        <p className="truncate text-[10px] font-bold text-emerald-400">
                          ↳ OE Match: {matchedOe}
                        </p>
                      )}
                      <p className="text-[11px] font-semibold text-emerald-400">
                        PKR {Number(price).toLocaleString()}
                      </p>
                    </button>
                  );
                })}
              </div>

              {cart.length > 0 && (
                <div className="space-y-1.5 border-t border-slate-800 pt-3 text-xs">
                  {cart.map((row) => (
                    <div key={row.partId} className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-white">{row.name}</p>
                        <p className="text-[10px] text-slate-400">PKR {row.unitPrice.toLocaleString()} each</p>
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={row.maxQty}
                        value={row.qty}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(row.maxQty, Number(e.target.value) || 1));
                          setCart((prev) => prev.map((c) => (c.partId === row.partId ? { ...c, qty: val } : c)));
                        }}
                        className="w-14 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center text-white"
                      />
                      <span className="w-24 text-right font-bold text-cyan-400">
                        PKR {(row.qty * row.unitPrice).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((c) => c.partId !== row.partId))}
                        className="text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Checkout Card */}
        <form
          onSubmit={handleCheckout}
          className="flex flex-col justify-between rounded-2xl border border-cyan-500/30 bg-[#070b12] p-5 lg:col-span-5"
        >
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-white">Payment &amp; Totals</h3>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Discount (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Tax (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'bank' | 'easypaisa_jazzcash' | 'udhaar')}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white"
                >
                  <option value="cash">Cash</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="easypaisa_jazzcash">EasyPaisa / JazzCash</option>
                  <option value="udhaar">Full Udhaar</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Paid Amount (PKR)</label>
                <input
                  type="number"
                  min={0}
                  disabled={paymentMethod === 'udhaar'}
                  placeholder={String(grandTotal)}
                  value={paymentMethod === 'udhaar' ? '0' : paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span>PKR {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-cyan-400">
                <span>Grand Total:</span>
                <span>PKR {grandTotal.toLocaleString()}</span>
              </div>
              {dueAmount > 0 && (
                <div className="flex justify-between font-bold text-rose-400">
                  <span>Udhaar Added:</span>
                  <span>PKR {dueAmount.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={grandTotal <= 0}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
          >
            <Receipt className="h-4 w-4" />
            <span>Generate Invoice &amp; Print</span>
          </button>
        </form>
      </div>

      {/* Recent Invoices */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5">
        <h3 className="font-display text-base font-bold text-white">Recent Invoices &amp; Returns</h3>
        <div className="mt-3 space-y-2 text-xs">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-cyan-400">{inv.invoice_number}</span>
                  <span className="font-bold text-white">{inv.customer_name}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                    {inv.payment_method}
                  </span>
                </div>
                <p className="mt-1 text-slate-400">
                  Total: <strong className="text-white">PKR {Number(inv.grand_total).toLocaleString()}</strong> • Paid:{' '}
                  <strong className="text-emerald-400">PKR {Number(inv.paid_amount).toLocaleString()}</strong>
                  {Number(inv.due_amount) > 0 && (
                    <span className="text-rose-400"> • Due: PKR {Number(inv.due_amount).toLocaleString()}</span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPrintInvoiceId(inv.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print (EN / اردو)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReturnInv(inv);
                    setReturnPartId('');
                    setReturnPartName('');
                    setReturnAmount('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Return</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Print Modal */}
      {printInvoiceId && (
        <InvoicePrintModal invoiceId={printInvoiceId} onClose={() => setPrintInvoiceId(null)} />
      )}

      {/* Sales Return Modal */}
      {returnInv && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          onClick={() => setReturnInv(null)}
        >
          <form
            onSubmit={handleReturnSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-3xl border border-slate-800 bg-[#070b12] p-6"
          >
            <h3 className="font-display text-lg font-bold text-white">
              Sales Return / Credit Note — {returnInv.invoice_number}
            </h3>
            <select
              value={returnPartId}
              onChange={(e) => {
                setReturnPartId(e.target.value);
                const p = parts.find((x) => String(x.id) === e.target.value);
                if (p) setReturnPartName(p.name);
              }}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="">Select Inventory Part (Restores Stock)</option>
              {parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Part / Item Name *"
              value={returnPartName}
              onChange={(e) => setReturnPartName(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                placeholder="Qty"
                value={returnQty}
                onChange={(e) => setReturnQty(e.target.value)}
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Refund Amount (PKR) *"
                value={returnAmount}
                onChange={(e) => setReturnAmount(e.target.value)}
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              placeholder="Return Reason"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReturnInv(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 cursor-pointer"
              >
                Issue Credit Note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
