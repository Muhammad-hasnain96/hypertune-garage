import { useEffect, useState } from 'react';
import { Award, Calendar, CalendarRange, Download, Edit2, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { StaffProfile, UserRole, erpFetch } from './ErpTypes';

interface StaffAttendanceTabProps {
  role: UserRole;
}

interface AttendanceReportRow {
  id: number;
  name: string;
  role_title: string;
  phone: string;
  present: number;
  half_day: number;
  leave: number;
  absent: number;
  total_marked: number;
}

const ATTENDANCE_OPTIONS = [
  { id: 'present', label: 'Present', activeClass: 'bg-emerald-500 text-slate-950 border-emerald-400' },
  { id: 'half_day', label: 'Half Day', activeClass: 'bg-amber-500 text-slate-950 border-amber-400' },
  { id: 'leave', label: 'Leave', activeClass: 'bg-cyan-500 text-slate-950 border-cyan-400' },
  { id: 'absent', label: 'Absent', activeClass: 'bg-rose-500 text-white border-rose-400' },
] as const;

export function StaffAttendanceTab({ role }: StaffAttendanceTabProps) {
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [date, setDate] = useState(today);
  const [staffSearch, setStaffSearch] = useState('');
  const [attendanceList, setAttendanceList] = useState<StaffProfile[]>([]);
  const [performanceList, setPerformanceList] = useState<StaffProfile[]>([]);

  // Report filter state
  const [reportFrom, setReportFrom] = useState(monthStart);
  const [reportTo, setReportTo] = useState(today);
  const [reportRows, setReportRows] = useState<AttendanceReportRow[]>([]);

  // Add Staff state
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    roleTitle: 'Mechanic',
    baseSalary: '',
    commissionPercent: '10',
  });

  // Edit Staff Modal state
  const [editStaff, setEditStaff] = useState<StaffProfile | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    roleTitle: '',
    baseSalary: '0',
    commissionPercent: '0',
  });

  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [att, perf, rep] = await Promise.all([
        erpFetch<StaffProfile[]>(`/api/staff/attendance?date=${date}`),
        erpFetch<StaffProfile[]>('/api/staff/performance'),
        erpFetch<{ summary: AttendanceReportRow[] }>(
          `/api/staff/attendance/report?from=${reportFrom}&to=${reportTo}`
        ),
      ]);
      setAttendanceList(att);
      setPerformanceList(perf);
      setReportRows(rep.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff data.');
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, reportFrom, reportTo]);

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
    setMsg(null);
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
      setMsg('Staff member enrolled.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add staff.');
    }
  };

  const openEditModal = (st: StaffProfile) => {
    setEditStaff(st);
    setEditForm({
      name: st.name,
      phone: st.phone || '',
      roleTitle: st.role_title || 'Mechanic',
      baseSalary: String(st.base_salary ?? 0),
      commissionPercent: String(st.commission_percent ?? 0),
    });
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStaff) return;
    setError(null);
    setMsg(null);
    try {
      await erpFetch(`/api/staff/${editStaff.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editForm.name,
          phone: editForm.phone,
          roleTitle: editForm.roleTitle,
          baseSalary: Number(editForm.baseSalary) || 0,
          commissionPercent: Number(editForm.commissionPercent) || 0,
        }),
      });
      setEditStaff(null);
      setMsg('Staff profile updated.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update staff.');
    }
  };

  const handleDeleteStaff = async (id: number, name: string) => {
    setError(null);
    setMsg(null);
    try {
      await erpFetch(`/api/staff/${id}`, { method: 'DELETE' });
      setEditStaff(null);
      setMsg(`Removed ${name} from active staff.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete staff.');
    }
  };

  const setPresetWeek = () => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    setReportFrom(d.toISOString().slice(0, 10));
    setReportTo(today);
  };

  const setPresetMonth = () => {
    setReportFrom(monthStart);
    setReportTo(today);
  };

  const exportAttendanceExcel = async () => {
    const XLSX = await import('xlsx');
    const sheetData = reportRows.map((r) => ({
      'Staff Name': r.name,
      Role: r.role_title,
      Phone: r.phone,
      'Present Days': r.present,
      'Half Days': r.half_day,
      Leaves: r.leave,
      Absents: r.absent,
      'Total Marked': r.total_marked,
    }));
    const ws = XLSX.utils.json_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    XLSX.writeFile(wb, `hypertune-attendance-${reportFrom}-to-${reportTo}.xlsx`);
  };

  const matchesStaffSearch = (s: { name: string; role_title: string; phone?: string }) => {
    const sq = staffSearch.trim().toLowerCase();
    if (!sq) return true;
    return (
      s.name.toLowerCase().includes(sq) ||
      (s.role_title || '').toLowerCase().includes(sq) ||
      (s.phone || '').toLowerCase().includes(sq)
    );
  };

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={staffSearch}
          onChange={(e) => setStaffSearch(e.target.value)}
          placeholder="Search staff by name, role/trade, or phone..."
          className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pl-10 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>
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
          <form onSubmit={handleAddStaff} className="grid grid-cols-1 gap-3 rounded-xl border border-cyan-500/30 bg-slate-900/60 p-4 sm:grid-cols-6">
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-400">Staff Name *</label>
              <input
                required
                placeholder="e.g. Ustad Ali"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-400">Phone</label>
              <input
                placeholder="03XX XXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-400">Role / Trade</label>
              <input
                placeholder="e.g. Electrician"
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-400">Base Salary (PKR)</label>
              <input
                type="number"
                min={0}
                placeholder="45000"
                value={form.baseSalary}
                onChange={(e) => setForm({ ...form, baseSalary: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-400">Commission % (on Labor)</label>
              <input
                type="number"
                min={0}
                max={100}
                placeholder="0 - 100"
                value={form.commissionPercent}
                onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex items-end">
              <button type="submit" className="w-full rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer">
                Save Staff
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5 text-xs">
          {attendanceList.filter(matchesStaffSearch).map((st) => (
            <div
              key={st.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-bold text-white">{st.name}</p>
                <p className="text-slate-400">{st.role_title} • {st.phone || 'No phone'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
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
                {role === 'owner' && (
                  <button
                    type="button"
                    onClick={() => openEditModal(st)}
                    title="Edit Staff"
                    className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:border-cyan-500 cursor-pointer"
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly / Monthly Attendance Report */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
            <CalendarRange className="h-4 w-4 text-cyan-400" />
            Weekly / Monthly Attendance Record
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={setPresetWeek}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={setPresetMonth}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:border-cyan-500 cursor-pointer"
            >
              This Month
            </button>
            <input
              type="date"
              value={reportFrom}
              onChange={(e) => setReportFrom(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={reportTo}
              onChange={(e) => setReportTo(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white"
            />
            <button
              type="button"
              onClick={exportAttendanceExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-bold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-3">Staff Name</th>
                <th className="py-2.5 px-3 text-center text-emerald-400">Present</th>
                <th className="py-2.5 px-3 text-center text-amber-400">Half Day</th>
                <th className="py-2.5 px-3 text-center text-cyan-400">Leave</th>
                <th className="py-2.5 px-3 text-center text-rose-400">Absent</th>
                <th className="py-2.5 pl-3 text-right">Total Marked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {reportRows.filter(matchesStaffSearch).map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-white">{r.name}</p>
                    <p className="text-[10px] text-slate-400">{r.role_title}</p>
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-emerald-400">{r.present}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-amber-400">{r.half_day}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-cyan-400">{r.leave}</td>
                  <td className="py-2.5 px-3 text-center font-bold text-rose-400">{r.absent}</td>
                  <td className="py-2.5 pl-3 text-right font-bold text-white">{r.total_marked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mechanic Work & Commission Summary */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <Award className="h-4 w-4 text-cyan-400" />
          Mechanic Work, Salary &amp; Commission Summary
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {performanceList.filter(matchesStaffSearch).map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <strong className="text-sm text-white">{p.name}</strong>
                <div className="flex items-center gap-2">
                  {role === 'owner' && (
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="text-cyan-400 hover:text-cyan-300 cursor-pointer"
                      title="Edit Staff"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <Users className="h-4 w-4 text-cyan-400" />
                </div>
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

      {/* Edit Staff Modal */}
      {editStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          onClick={() => setEditStaff(null)}
        >
          <form
            onSubmit={handleUpdateStaff}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-3xl border border-slate-800 bg-[#070b12] p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">Edit Staff Profile</h3>
              <button type="button" onClick={() => setEditStaff(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Staff Name *</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Phone</label>
                <input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Role / Trade</label>
                <input
                  value={editForm.roleTitle}
                  onChange={(e) => setEditForm({ ...editForm, roleTitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Base Salary (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={editForm.baseSalary}
                  onChange={(e) => setEditForm({ ...editForm, baseSalary: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Commission %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editForm.commissionPercent}
                  onChange={(e) => setEditForm({ ...editForm, commissionPercent: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                onClick={() => handleDeleteStaff(editStaff.id, editStaff.name)}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditStaff(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
