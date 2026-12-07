import { useEffect, useState } from 'react'
import { Search, KeyRound, ShieldCheck, UserX, UserCheck } from 'lucide-react'
import { listUsersAdmin, adminManageUser } from '../../services/authService'
import { useAuthStore } from '../../stores/authStore'
import { useToastStore } from '../../stores/cartStore'
import { formatDateTime } from '../../utils/format'
import { PageLoading } from '../../components/common/States'

export default function AdminUsersPage() {
  const push = useToastStore((s) => s.push)
  const me = useAuthStore((s) => s.profile)
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    const { data, error } = await listUsersAdmin()
    if (error) push({ tone: 'error', message: error.message || 'Gagal memuat pengguna.' })
    setUsers(data || [])
    if (selected) {
      const fresh = (data || []).find((u) => u.id === selected.id)
      if (fresh) setSelected(fresh)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const toggleActive = async (u) => {
    const next = u.is_active === false
    if (!confirm(`${next ? 'Aktifkan' : 'Nonaktifkan'} akun @${u.username}?`)) return
    setBusy(true)
    const { error } = await adminManageUser({ action: 'toggle_active', user_id: u.id, is_active: next })
    setBusy(false)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: `Akun @${u.username} ${next ? 'diaktifkan' : 'dinonaktifkan'}.` })
    load()
  }

  const changeRole = async (u, nextRole) => {
    if (!confirm(`Ubah role @${u.username} menjadi ${nextRole}?`)) return
    setBusy(true)
    const { error } = await adminManageUser({ action: 'set_role', user_id: u.id, role: nextRole })
    setBusy(false)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: `Role @${u.username} diubah menjadi ${nextRole}.` })
    load()
  }

  const resetPassword = async (e) => {
    e.preventDefault()
    if (!selected) return
    setBusy(true)
    const { error } = await adminManageUser({ action: 'reset_password', user_id: selected.id, new_password: newPassword })
    setBusy(false)
    if (error) { push({ tone: 'error', message: error.message }); return }
    push({ tone: 'success', message: `Password untuk @${selected.username} berhasil direset.` })
    setNewPassword('')
  }

  const filtered = users.filter((u) => [u.username, u.full_name, u.phone, u.role].join(' ').toLowerCase().includes(q.toLowerCase()))

  if (loading) return <PageLoading />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Pengguna</h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Kelola akun pelanggan, status aktif, kewenangan role, dan pemulihan password akun.</p>
      </div>

      <div className="card-surface p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--color-ink-muted)]">{filtered.length} akun terdaftar</p>
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A8A90]" />
            <input className="input-field pl-9" placeholder="Cari username atau nama..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-left text-[var(--color-ink-muted)]">
                <th className="py-3 pr-4 font-medium">Username</th>
                <th className="py-3 pr-4 font-medium">Nama Lengkap</th>
                <th className="py-3 pr-4 font-medium">Role</th>
                <th className="py-3 pr-4 font-medium">Pesanan</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium">Terdaftar</th>
                <th className="py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line-soft)]">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-[var(--color-ink)]">@{u.username}</td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{u.full_name || '-'}</td>
                  <td className="py-3 pr-4"><span className={`badge ${u.role === 'admin' ? 'badge-accent' : 'badge-muted'}`}>{u.role}</span></td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)]">{u.order_count ?? 0}</td>
                  <td className="py-3 pr-4"><span className={`badge ${u.is_active !== false ? 'badge-success' : 'badge-danger'}`}>{u.is_active !== false ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td className="py-3 pr-4 text-[var(--color-ink-muted)] whitespace-nowrap">{formatDateTime(u.created_at)}</td>
                  <td className="py-3"><button onClick={() => { setSelected(u); setNewPassword('') }} className="text-sm font-semibold text-[var(--color-accent)]">Kelola</button></td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan="7" className="py-10 text-center text-[var(--color-ink-muted)]">Tidak ada pengguna ditemukan.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="card-surface p-6">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--color-line-soft)] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Detail Akun @{selected.username}</h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{selected.full_name || '-'} · Telepon: {selected.phone || '-'} · Total Pesanan: {selected.order_count ?? 0}</p>
            </div>
            <button onClick={() => setSelected(null)} className="btn btn-ghost btn-sm">Tutup</button>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[var(--color-ink)]">Status & Kewenangan</h3>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy || selected.id === me?.id}
                  onClick={() => toggleActive(selected)}
                  className="btn btn-outline btn-sm"
                >
                  {selected.is_active !== false ? <><UserX size={15} /> Nonaktifkan Akun</> : <><UserCheck size={15} /> Aktifkan Akun</>}
                </button>
                <button
                  type="button"
                  disabled={busy || selected.id === me?.id}
                  onClick={() => changeRole(selected, selected.role === 'admin' ? 'user' : 'admin')}
                  className="btn btn-outline btn-sm"
                >
                  <ShieldCheck size={15} /> {selected.role === 'admin' ? 'Jadikan User Biasa' : 'Jadikan Admin'}
                </button>
              </div>
              {selected.id === me?.id && (
                <p className="text-xs text-[var(--color-ink-faint)]">Anda tidak dapat menonaktifkan atau menurunkan role akun Anda sendiri.</p>
              )}
            </div>

            <form onSubmit={resetPassword} className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--color-ink)] flex items-center gap-2"><KeyRound size={15} /> Pemulihan Password (Bantuan Admin)</h3>
              <p className="text-xs leading-6 text-[var(--color-ink-muted)]">Karena akun menggunakan username tanpa email/telepon, admin dapat menetapkan password sementara setelah memverifikasi pemilik akun.</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="password"
                  className="input-field flex-1"
                  placeholder="Password baru (min 8 karakter, huruf + angka)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button type="submit" disabled={busy} className="btn btn-primary shrink-0">{busy ? 'Memproses...' : 'Reset Password'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
