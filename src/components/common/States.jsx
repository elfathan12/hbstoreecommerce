export function PageLoading() {
  return (
    <div className="container-page py-20 flex items-center justify-center">
      <div className="flex items-center gap-3 text-[var(--color-ink-muted)]">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#D9D9DD] border-t-[var(--color-accent)]" />
        <span className="text-sm font-medium">Memuat...</span>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-surface px-6 py-14 text-center">
      {Icon && <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]"><Icon size={24} /></div>}
      <h3 className="text-lg font-semibold text-[var(--color-ink)]">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[var(--color-ink-muted)]">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}
