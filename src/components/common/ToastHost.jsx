import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { useToastStore } from '../../stores/cartStore'

const icons = { success: CheckCircle2, error: AlertCircle, info: Info }
// Permukaan kaca semi-transparan dengan tint sesuai tone; teks tetap kontras tinggi.
const tones = {
  success: 'border-white/80 bg-[linear-gradient(135deg,rgba(242,252,246,0.86),rgba(232,248,238,0.74))] text-[#1B633C]',
  error: 'border-white/80 bg-[linear-gradient(135deg,rgba(254,245,245,0.88),rgba(252,235,235,0.76))] text-[#A33E3E]',
  info: 'border-white/80 bg-[linear-gradient(135deg,rgba(247,244,254,0.88),rgba(238,233,253,0.75))] text-[#463392]',
}

export default function ToastHost() {
  const toasts = useToastStore((s) => s.toasts)
  const remove = useToastStore((s) => s.remove)
  if (!toasts.length) return null
  return (
    <div className="fixed top-4 right-4 z-[100] flex w-[min(360px,calc(100vw-32px))] flex-col gap-3" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = icons[t.tone] || icons.info
        return (
          <div key={t.id} data-state={t.leaving ? 'leaving' : 'open'} className={`toast-glass flex items-start gap-3 rounded-2xl border px-4 py-3 ${tones[t.tone] || tones.info}`}>
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium leading-6">{t.message}</p>
            <button onClick={() => remove(t.id)} className="shrink-0 rounded-full p-0.5 opacity-70 transition-[opacity,scale] duration-150 hover:opacity-100 active:scale-90" aria-label="Tutup"><X size={16} /></button>
          </div>
        )
      })}
    </div>
  )
}
