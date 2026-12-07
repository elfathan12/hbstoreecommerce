import { useEffect, useState } from 'react'
import { listMessages, updateMessageStatus } from '../../services/messageService'
import { formatDateTime } from '../../utils/format'
import { useToastStore } from '../../stores/cartStore'

export default function AdminMessagesPage() {
  const push = useToastStore((s)=>s.push)
  const [items, setItems] = useState([])
  const load = async ()=>{ const r = await listMessages(); setItems(r.data||[]) }
  useEffect(()=>{ load() }, [])

  const mark = async (id, status) => { await updateMessageStatus(id, status); push({tone:'success', message:'Status pesan diperbarui.'}); load() }

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold tracking-tight text-[var(--color-ink)]">Pesan Masuk</h1><p className="mt-1 text-sm text-[var(--color-ink-muted)]">Pesan dari formulir kontak.</p></div>
      <div className="space-y-4">
        {items.map((m)=>(
          <div key={m.id} className="card-surface p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{m.name}</p>
                  <span className={`badge ${m.status==='new'?'badge-warning':'badge-muted'}`}>{m.status === 'new' ? 'Baru' : 'Sudah dibaca'}</span>
                </div>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{m.contact_info} · {formatDateTime(m.created_at)}</p>
                <p className="mt-3 text-sm font-medium text-[var(--color-ink)]">{m.subject}</p>
                <p className="mt-2 text-sm leading-7 text-[var(--color-ink-muted)] whitespace-pre-line">{m.message}</p>
              </div>
              <div className="flex gap-2">
                {m.status === 'new' && <button onClick={()=>mark(m.id,'read')} className="btn btn-outline btn-sm">Tandai Dibaca</button>}
              </div>
            </div>
          </div>
        ))}
        {!items.length && <div className="card-surface p-10 text-center text-sm text-[var(--color-ink-muted)]">Belum ada pesan masuk.</div>}
      </div>
    </div>
  )
}
