import { useEffect, useState } from 'react';
import { Download, History, Shield, UserPlus } from 'lucide-react';
import { AuditLogItem, TOKEN_KEY, UserRole, erpFetch } from './ErpTypes';

interface DbUserRow {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  active: number;
  created_at: string;
}

export function UsersAuditTab() {
  const [users, setUsers] = useState<DbUserRow[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    role: 'cashier' as UserRole,
    password: '',
  });

  const load = async () => {
    try {
      const [u, l] = await Promise.all([
        erpFetch<DbUserRow[]>('/api/users'),
        erpFetch<AuditLogItem[]>('/api/audit-logs'),
      ]);
      setUsers(u);
      setLogs(l);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load security data.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await erpFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ username: '', fullName: '', role: 'cashier', password: '' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create user.');
    }
  };

  const toggleActive = async (u: DbUserRow) => {
    await erpFetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: u.active ? 0 : 1 }),
    });
    await load();
  };

  const handleDownloadBackup = async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY) || '';
      const res = await fetch('/api/backup/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Backup download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hypertune-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup failed.');
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* User Management */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Shield className="h-5 w-5 text-cyan-400" />
              Role-Based Staff Logins (Owner / Cashier / Mechanic)
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Only the Owner can view purchase rates, manage users, download backups, or inspect audit logs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Full DB Backup (JSON)</span>
          </button>
        </div>

        <form onSubmit={handleCreateUser} className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-5">
          <input
            required
            placeholder="Username *"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <input
            required
            placeholder="Full Name *"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            <option value="cashier">Cashier</option>
            <option value="mechanic">Mechanic</option>
            <option value="owner">Owner</option>
          </select>
          <input
            required
            type="password"
            placeholder="Password *"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Create User</span>
          </button>
        </form>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
              <div>
                <p className="font-bold text-white">{u.full_name}</p>
                <p className="text-slate-400">@{u.username} • <span className="uppercase text-cyan-400">{u.role}</span></p>
              </div>
              <button
                type="button"
                onClick={() => toggleActive(u)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                  u.active
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {u.active ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-slate-800 bg-[#070b12] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <History className="h-5 w-5 text-cyan-400" />
          System Audit Trail (Every Change Logged)
        </h3>
        <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1 text-xs">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-1 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 sm:flex-row sm:items-center"
            >
              <div>
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-400">
                  {log.action}
                </span>{' '}
                <strong className="text-white">{log.username}</strong>{' '}
                <span className="text-slate-400">({log.role})</span> →{' '}
                <span className="text-slate-200">{log.details}</span>
              </div>
              <span className="shrink-0 text-[10px] text-slate-500">{log.created_at}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
