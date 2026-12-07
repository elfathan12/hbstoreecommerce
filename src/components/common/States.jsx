export function PageLoading() {
  return (
    <div className="container-page py-20 flex items-center justify-center fade-in-delayed" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-[var(--color-ink-muted)]">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#D9D9DD] border-t-[var(--color-accent)]" />
        <span className="text-sm font-medium">Memuat...</span>
      </div>
    </div>
  )
}

export function ProductGridSkeleton({ count = 4, className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-4' }) {
  return (
    <div className={className} role="status" aria-label="Memuat produk">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-surface overflow-hidden animate-fade-up" style={{ animationDelay: `${Math.min(i * 40, 200)}ms` }}>
          <div className="skeleton aspect-[4/4.6]" />
          <div className="space-y-3 p-4">
            <div className="skeleton h-3 w-1/3 rounded-full" />
            <div className="skeleton h-4 w-4/5 rounded-full" />
            <div className="skeleton h-4 w-1/2 rounded-full" />
            <div className="skeleton mt-4 h-3 w-1/4 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-surface px-6 py-14 text-center animate-fade-up">
      {Icon && <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-bg-soft)] text-[var(--color-ink-muted)]"><Icon size={24} /></div>}
      <h3 className="text-lg font-semibold text-[var(--color-ink)]">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-[var(--color-ink-muted)]">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}
