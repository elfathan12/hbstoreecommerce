import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { useToastStore } from '../../stores/cartStore'

const icons = { success: CheckCircle2, error: AlertCircle, info: Info }
const tones = {
  success: 'border-[#D7EBDD] bg-[#F5FBF7] text-[#1F6A41]',
  error: 'border-[#F0D8D8] bg-[#FDF7F7] text-[#A94444]',
  info: 'border-[#E4DDF6] bg-[#F8F6FD] text-[#4A3796]',
}

export default function ToastHost() {
  const toasts = useToastStore((s) => s.toasts)
  const remove = useToastStore((s) => s.remove)
  if (!toasts.length) return null
  return (
    <div className="fixed top-4 right-4 z-[100] flex w-[min(360px,calc(100vw-32px))] flex-col gap-3">
      {toasts.map((t) => {
        const Icon = icons[t.tone] || icons.info
        return (
          <div key={t.id} className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-[var(--shadow-soft)] ${tones[t.tone] || tones.info}`}>
            <Icon size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1 text-sm font-medium leading-6">{t.message}</p>
            <button onClick={() => remove(t.id)} className="shrink-0 opacity-70 hover:opacity-100" aria-label="Tutup"><X size={16} /></button>
          </div>
        )
      })}
    </div>
  )
}
