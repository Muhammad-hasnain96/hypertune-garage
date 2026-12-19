import { useEffect, useState } from 'react';
import { BarChart3, DollarSign, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { ExpenseItem, FinancialReport, UserRole, erpFetch } from './ErpTypes';

interface AccountsReportsTabProps {
  role: UserRole;
  onChanged: () => void;
}

const EXPENSE_CATEGORIES = ['Rent', 'Electricity', 'Salary', 'Tea / Refreshments', 'Tools', 'Misc'];

export function AccountsReportsTab({ role, onChanged }: AccountsReportsTabProps) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [expForm, setExpForm] = useState({
    category: 'Misc',
    description: '',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'cash',
  });

  const loadAll = async () => {
    try {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const [rep, exps] = await Promise.all([
        erpFetch<FinancialReport>(`/api/reports/financial?${params.toString()}`),
        erpFetch<ExpenseItem[]>(`/api/expenses?${params.toString()}`),
      ]);
      setReport(rep);
      setExpenses(exps);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial report.');
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await erpFetch('/api/expenses', {
        method: 'POST',
        body: JSON.stringify({
          ...expForm,
          amount: Number(expForm.amount),
        }),
      });
      setExpForm({
        category: 'Misc',
        description: '',
        amount: '',
        expenseDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'cash',
      });
      await loadAll();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add expense.');
    }
  };

  const handleDeleteExpense = async (id: number) => {
    await erpFetch(`/api/expenses/${id}`, { method: 'DELETE' });
    await loadAll();
    onChanged();
  };

  return (
    <div className="space-y-6">
      {/* Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#070b12] p-4">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <BarChart3 className="h-4 w-4 text-cyan-400" />
          Accounts, P&amp;L &amp; Stock Analytics
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-white"
          />
          <span className="text-slate-500">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-white"
          />
          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-slate-300 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Financial Summary Cards */}
      {report && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <p className="text-[11px] text-slate-400">Total Sales ({report.invoiceCount})</p>
            <p className="mt-1 font-display text-lg font-extrabold text-white">
              PKR {Number(report.totalSales).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <p className="text-[11px] text-slate-400">Cash / Bank Collected</p>
            <p className="mt-1 font-display text-lg font-extrabold text-emerald-400">
              PKR {Number(report.totalCollected).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <p className="text-[11px] text-slate-400">Total Expenses</p>
            <p className="mt-1 font-display text-lg font-extrabold text-rose-400">
              PKR {Number(report.totalExpenses).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <p className="text-[11px] text-slate-400">Customer Udhaar (Lena)</p>
            <p className="mt-1 font-display text-lg font-extrabold text-amber-400">
              PKR {Number(report.totalReceivables).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <p className="text-[11px] text-slate-400">Supplier Payable (Dena)</p>
            <p className="mt-1 font-display text-lg font-extrabold text-rose-300">
              PKR {Number(report.totalPayables).toLocaleString()}
            </p>
          </div>
          {role === 'owner' && report.netProfit !== undefined && (
            <div className="rounded-2xl border border-cyan-500/40 bg-cyan-950/20 p-4">
              <p className="text-[11px] text-cyan-300">Owner Net Profit / Loss</p>
              <p className={`mt-1 font-display text-lg font-extrabold ${report.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                PKR {Number(report.netProfit).toLocaleString()}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Daily Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddExpense}
          className="space-y-3 rounded-2xl border border-slate-800 bg-[#070b12] p-5 lg:col-span-5"
        >
          <h4 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <DollarSign className="h-4 w-4 text-cyan-400" />
            Record Daily Expense
          </h4>
          <select
            value={expForm.category}
            onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            required
            placeholder="Description (e.g. IESCO Electricity Bill) *"
            value={expForm.description}
            onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              required
              placeholder="Amount (PKR) *"
              value={expForm.amount}
              onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              required
              value={expForm.expenseDate}
              onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </button>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 lg:col-span-7">
          <h4 className="font-display text-base font-bold text-white">Recent Expenses ({expenses.length})</h4>
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto text-xs">
            {expenses.length === 0 ? (
              <p className="text-slate-500">No expenses recorded in this period.</p>
            ) : (
              expenses.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between rounded-xl bg-slate-900/60 px-3.5 py-2.5">
                  <div>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-cyan-400">
                      {ex.category}
                    </span>{' '}
                    <strong className="text-white">{ex.description}</strong>
                    <p className="text-[10px] text-slate-500">{ex.expense_date} • by {ex.created_by}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-rose-400">PKR {Number(ex.amount).toLocaleString()}</span>
                    {role === 'owner' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(ex.id)}
                        className="text-rose-400 hover:text-rose-300 cursor-pointer"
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
      </div>

      {/* Fast-Moving vs Dead-Stock Parts */}
      {report && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5">
            <h4 className="flex items-center gap-2 font-display text-sm font-bold text-emerald-400">
              <TrendingUp className="h-4 w-4" />
              Fast-Moving Parts (Top Sellers)
            </h4>
            <div className="mt-3 space-y-1.5 text-xs">
              {report.fastMovingParts.length === 0 ? (
                <p className="text-slate-500">No sales recorded yet.</p>
              ) : (
                report.fastMovingParts.map((p) => (
                  <div key={p.part_id} className="flex justify-between rounded-xl bg-slate-900/60 px-3 py-2">
                    <span className="truncate text-white">
                      <strong className="font-mono text-cyan-400">{p.code}</strong> — {p.name}
                    </span>
                    <span className="shrink-0 font-bold text-emerald-400">{p.total_sold} sold</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5">
            <h4 className="flex items-center gap-2 font-display text-sm font-bold text-amber-400">
              <TrendingDown className="h-4 w-4" />
              Dead-Stock Parts (Zero Sales)
            </h4>
            <div className="mt-3 space-y-1.5 text-xs">
              {report.deadStockParts.length === 0 ? (
                <p className="text-slate-500">All stocked parts have active sales.</p>
              ) : (
                report.deadStockParts.map((p) => (
                  <div key={p.id} className="flex justify-between rounded-xl bg-slate-900/60 px-3 py-2">
                    <span className="truncate text-white">
                      <strong className="font-mono text-cyan-400">{p.code}</strong> — {p.name}
                    </span>
                    <span className="shrink-0 text-amber-400">{p.stock_qty} in stock</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
