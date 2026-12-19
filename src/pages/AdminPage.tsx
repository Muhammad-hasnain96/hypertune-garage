import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarCheck,
  ClipboardList,
  Database,
  Lock,
  LogOut,
  Mail,
  Package,
  Receipt,
  RefreshCw,
  Shield,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { ErpSummary, ErpUser, TOKEN_KEY, erpFetch } from '../components/erp/ErpTypes';
import { InventoryTab } from '../components/erp/InventoryTab';
import { CustomersTab } from '../components/erp/CustomersTab';
import { UsersAuditTab } from '../components/erp/UsersAuditTab';
import { JobCardsTab } from '../components/erp/JobCardsTab';
import { PosBillingTab } from '../components/erp/PosBillingTab';
import { SuppliersPurchasesTab } from '../components/erp/SuppliersPurchasesTab';
import { AccountsReportsTab } from '../components/erp/AccountsReportsTab';
import { StaffAttendanceTab } from '../components/erp/StaffAttendanceTab';
import { RemindersTab } from '../components/erp/RemindersTab';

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

type AdminTab =
  | 'job_cards'
  | 'pos'
  | 'inventory'
  | 'customers'
  | 'suppliers'
  | 'accounts'
  | 'staff'
  | 'reminders'
  | 'appointments'
  | 'inquiries'
  | 'security';

export function AdminPage() {
  const [user, setUser] = useState<ErpUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [dbType, setDbType] = useState<string>('checking...');
  const [summary, setSummary] = useState<ErpSummary | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [tab, setTab] = useState<AdminTab>('job_cards');
  const [posJobCardId, setPosJobCardId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadErpData = async () => {
    setLoading(true);
    try {
      const [hRes, sumData, aData, iData] = await Promise.all([
        fetch('/api/health').then((r) => r.json()),
        erpFetch<ErpSummary>('/api/erp/summary'),
        erpFetch<Appointment[]>('/api/appointments'),
        erpFetch<Inquiry[]>('/api/inquiries'),
      ]);
      setDbType(hRes.database || 'sqlite');
      setSummary(sumData);
      setAppointments(aData);
      setInquiries(iData);
    } catch {
      // handled silently if session expired
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setAuthChecking(false);
      return;
    }
    erpFetch<{ user: ErpUser }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        return loadErpData();
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await erpFetch<{ token: string; user: ErpUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      localStorage.setItem(TOKEN_KEY, res.token);
      setUser(res.user);
      setTab('job_cards');
      await loadErpData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setSummary(null);
    setAppointments([]);
    setInquiries([]);
  };

  const updateApptStatus = async (id: number, status: string) => {
    const updated = await erpFetch<Appointment>(`/api/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    loadErpData();
  };

  const deleteAppt = async (id: number) => {
    await erpFetch(`/api/appointments/${id}`, { method: 'DELETE' });
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    loadErpData();
  };

  const updateInquiryStatus = async (id: number, status: string) => {
    const updated = await erpFetch<Inquiry>(`/api/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
  };

  const convertBookingToJob = async (id: number) => {
    await erpFetch(`/api/appointments/${id}/convert-to-job`, { method: 'POST' });
    await loadErpData();
    setTab('job_cards');
  };

  if (authChecking) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-400">
        Checking ERP session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <Breadcrumb items={[{ label: 'Workshop ERP Login' }]} />
        <div className="rounded-3xl border border-slate-800 bg-[#070b12] p-6 sm:p-8 shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-center font-display text-2xl font-extrabold text-white">
            HyperTune ERP Login
          </h1>
          <p className="mt-1 text-center text-xs text-slate-400">
            Role-based access for Owner, Cashier &amp; Mechanic
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="erp-username" className="mb-1 block text-xs font-semibold text-slate-300">
                Username
              </label>
              <input
                id="erp-username"
                name="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="owner / cashier / mechanic"
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="erp-password" className="mb-1 block text-xs font-semibold text-slate-300">
                Password
              </label>
              <input
                id="erp-password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-cyan-500 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In to Workshop ERP'}
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-6 border-t border-slate-800 pt-4">
            <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quick Demo Role Fill
            </p>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {[
                { u: 'owner', p: 'owner123', label: 'Owner' },
                { u: 'cashier', p: 'cashier123', label: 'Cashier' },
                { u: 'mechanic', p: 'mechanic123', label: 'Mechanic' },
              ].map((demo) => (
                <button
                  key={demo.u}
                  type="button"
                  onClick={() => {
                    setUsername(demo.u);
                    setPassword(demo.p);
                  }}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 py-2 font-semibold text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400 cursor-pointer"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ label: 'Workshop ERP Portal' }]} />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
            <Database className="h-3.5 w-3.5" />
            DB: {dbType} • Signed in as {user.fullName} ({user.role})
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            HyperTune Workshop ERP &amp; Inventory
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadErpData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-cyan-500 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      {summary && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Active Job Cards</span>
              <ClipboardList className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">{summary.activeJobCards ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Today&apos;s Sales</span>
              <Receipt className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-lg font-extrabold text-emerald-400">
              PKR {Number(summary.todaySales ?? 0).toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Inventory Parts</span>
              <Package className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">{summary.totalParts}</p>
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/10 p-4">
            <div className="flex items-center justify-between text-xs text-rose-300">
              <span>Low Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-rose-400">{summary.lowStockCount}</p>
          </div>

          <div className="col-span-2 rounded-2xl border border-slate-800 bg-[#070b12] p-4 sm:col-span-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Udhaar</span>
              <Wallet className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-lg font-extrabold text-amber-400">
              PKR {Number(summary.totalReceivables).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
        <button
          type="button"
          onClick={() => setTab('job_cards')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'job_cards'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          <span>Job Cards</span>
        </button>

        {(user.role === 'owner' || user.role === 'cashier') && (
          <button
            type="button"
            onClick={() => setTab('pos')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
              tab === 'pos'
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-800 bg-slate-900 text-slate-300'
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>POS &amp; Billing</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'inventory'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>Stock / Inventory</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('customers')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'customers'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Customers &amp; Udhaar</span>
        </button>

        {(user.role === 'owner' || user.role === 'cashier') && (
          <>
            <button
              type="button"
              onClick={() => setTab('suppliers')}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                tab === 'suppliers'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300'
              }`}
            >
              <Truck className="h-4 w-4" />
              <span>Suppliers &amp; Purchases</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('accounts')}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                tab === 'accounts'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Accounts &amp; P&amp;L</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('staff')}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
                tab === 'staff'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-slate-800 bg-slate-900 text-slate-300'
              }`}
            >
              <UserCheck className="h-4 w-4" />
              <span>Staff &amp; Attendance</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setTab('reminders')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'reminders'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Bell className="h-4 w-4" />
          <span>Reminders</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'appointments'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <CalendarCheck className="h-4 w-4" />
          <span>Bookings ({appointments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
            tab === 'inquiries'
              ? 'bg-cyan-500 text-slate-950'
              : 'border border-slate-800 bg-slate-900 text-slate-300'
          }`}
        >
          <Mail className="h-4 w-4" />
          <span>Inquiries ({inquiries.length})</span>
        </button>

        {user.role === 'owner' && (
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer ${
              tab === 'security'
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-800 bg-slate-900 text-slate-300'
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Users &amp; Audit Logs</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'job_cards' && (
          <JobCardsTab
            role={user.role}
            onChanged={loadErpData}
            onOpenPosForJobCard={(jcId) => {
              setPosJobCardId(jcId);
              setTab('pos');
            }}
          />
        )}
        {tab === 'pos' && (user.role === 'owner' || user.role === 'cashier') && (
          <PosBillingTab
            preselectedJobCardId={posJobCardId}
            onClearPreselectedJobCard={() => setPosJobCardId(null)}
            onChanged={loadErpData}
          />
        )}
        {tab === 'inventory' && <InventoryTab role={user.role} onChanged={loadErpData} />}
        {tab === 'customers' && <CustomersTab role={user.role} onChanged={loadErpData} />}
        {tab === 'suppliers' && (user.role === 'owner' || user.role === 'cashier') && (
          <SuppliersPurchasesTab role={user.role} onChanged={loadErpData} />
        )}
        {tab === 'accounts' && (user.role === 'owner' || user.role === 'cashier') && (
          <AccountsReportsTab role={user.role} onChanged={loadErpData} />
        )}
        {tab === 'staff' && (user.role === 'owner' || user.role === 'cashier') && (
          <StaffAttendanceTab role={user.role} />
        )}
        {tab === 'reminders' && <RemindersTab role={user.role} />}
        {tab === 'security' && user.role === 'owner' && <UsersAuditTab />}

        {tab === 'appointments' && (
          <div className="space-y-4">
            {appointments.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-10 text-center text-sm text-slate-400">
                No appointments booked yet.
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => convertBookingToJob(a.id)}
                      className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                    >
                      Convert to Job Card
                    </button>
                    <select
                      aria-label="Booking Status"
                      value={a.status}
                      onChange={(e) => updateApptStatus(a.id, e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    {(user.role === 'owner' || user.role === 'cashier') && (
                      <button
                        type="button"
                        onClick={() => deleteAppt(a.id)}
                        aria-label="Delete Appointment"
                        className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'inquiries' && (
          <div className="space-y-4">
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
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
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
    </div>
  );
}
