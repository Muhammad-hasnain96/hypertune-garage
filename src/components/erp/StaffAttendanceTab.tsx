import { useEffect, useState } from 'react';
import { Award, Calendar, Plus, Users } from 'lucide-react';
import { StaffProfile, UserRole, erpFetch } from './ErpTypes';

interface StaffAttendanceTabProps {
  role: UserRole;
}

const ATTENDANCE_OPTIONS = [
  { id: 'present', label: 'Present', activeClass: 'bg-emerald-500 text-slate-950 border-emerald-400' },
  { id: 'half_day', label: 'Half Day', activeClass: 'bg-amber-500 text-slate-950 border-amber-400' },
  { id: 'leave', label: 'Leave', activeClass: 'bg-cyan-500 text-slate-950 border-cyan-400' },
  { id: 'absent', label: 'Absent', activeClass: 'bg-rose-500 text-white border-rose-400' },
] as const;

export function StaffAttendanceTab({ role }: StaffAttendanceTabProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendanceList, setAttendanceList] = useState<StaffProfile[]>([]);
  const [performanceList, setPerformanceList] = useState<StaffProfile[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    roleTitle: 'Mechanic',
    baseSalary: '',
    commissionPercent: '10',
  });
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [att, perf] = await Promise.all([
        erpFetch<StaffProfile[]>(`/api/staff/attendance?date=${date}`),
        erpFetch<StaffProfile[]>('/api/staff/performance'),
      ]);
      setAttendanceList(att);
      setPerformanceList(perf);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff data.');
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const markAttendance = async (staffId: number, status: string) => {
    await erpFetch('/api/staff/attendance', {
      method: 'POST',
      body: JSON.stringify({ staffId, date, status }),
    });
    await loadAll();
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await erpFetch('/api/staff', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          roleTitle: form.roleTitle,
          baseSalary: Number(form.baseSalary) || 0,
          commissionPercent: Number(form.commissionPercent) || 0,
        }),
      });
      setForm({ name: '', phone: '', roleTitle: 'Mechanic', baseSalary: '', commissionPercent: '10' });
      setShowAdd(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add staff.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Daily Attendance */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <Calendar className="h-4 w-4 text-cyan-400" />
            Daily Staff Attendance
          </h3>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-white"
            />
            {role === 'owner' && (
              <button
                type="button"
                onClick={() => setShowAdd(!showAdd)}
                className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Staff</span>
              </button>
            )}
          </div>
        </div>

        {showAdd && role === 'owner' && (
          <form onSubmit={handleAddStaff} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-6">
            <input
              required
              placeholder="Staff Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Role (e.g. Electrician)"
              value={form.roleTitle}
              onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Base Salary (PKR)"
              value={form.baseSalary}
              onChange={(e) => setForm({ ...form, baseSalary: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              placeholder="Commission %"
              value={form.commissionPercent}
              onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })}
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">
              Save Staff
            </button>
          </form>
        )}

        <div className="space-y-2.5 text-xs">
          {attendanceList.map((st) => (
            <div
              key={st.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-bold text-white">{st.name}</p>
                <p className="text-slate-400">{st.role_title} • {st.phone || 'No phone'}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ATTENDANCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => markAttendance(st.id, opt.id)}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                      st.attendance_status === opt.id
                        ? opt.activeClass
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mechanic Work & Commission Summary */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <Award className="h-4 w-4 text-cyan-400" />
          Mechanic Work, Salary &amp; Commission Summary
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {performanceList.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <strong className="text-sm text-white">{p.name}</strong>
                <Users className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="text-slate-400">{p.role_title}</p>
              <div className="border-t border-slate-800 pt-2 space-y-1">
                <p className="flex justify-between">
                  <span className="text-slate-400">Completed Job Cards:</span>
                  <strong className="text-white">{p.completed_jobs ?? 0}</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Labor Generated:</span>
                  <strong className="text-white">PKR {Number(p.total_labor ?? 0).toLocaleString()}</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Base Salary:</span>
                  <strong className="text-slate-200">PKR {Number(p.base_salary).toLocaleString()}</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-slate-400">Commission ({p.commission_percent}%):</span>
                  <strong className="text-emerald-400">PKR {Number(p.commission_earned ?? 0).toLocaleString()}</strong>
                </p>
                <p className="flex justify-between border-t border-slate-800 pt-1 text-sm font-extrabold text-cyan-400">
                  <span>Est. Payout:</span>
                  <span>PKR {Number(p.estimated_payout ?? 0).toLocaleString()}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
