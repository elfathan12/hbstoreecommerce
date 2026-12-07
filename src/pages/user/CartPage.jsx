import { Link, useNavigate } from 'react-router-dom'
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react'
import { useCartStore } from '../../stores/cartStore'
import { formatCurrency } from '../../utils/format'
import { EmptyState } from '../../components/common/States'
import { clearBuyNowItem } from '../../utils/directCheckout'

export default function CartPage() {
  const { items, updateQty, toggleSelect, selectAll, removeItem, subtotal, clearSelected } = useCartStore()
  const navigate = useNavigate()
  const selected = items.filter((i) => i.selected)
  const allSelected = items.length > 0 && selected.length === items.length
  const total = subtotal()

  return (
    <div className="container-page py-8 sm:py-10">
      <span className="section-kicker">Belanja</span>
      <h1 className="heading-2 text-[var(--color-ink)]">Keranjang</h1>
      <p className="mt-2 body-text">Periksa item Anda sebelum melanjutkan ke checkout.</p>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={ShoppingBag} title="Keranjang Anda masih kosong" description="Produk Apple pilihan Anda akan muncul di sini. Mulai jelajahi katalog untuk menemukan perangkat yang tepat." action={<Link to="/products" className="btn btn-primary">Mulai Belanja</Link>} />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="glass-card overflow-hidden animate-fade-up">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--color-line)] px-5 py-4">
              <label className="flex items-center gap-3 text-sm font-medium text-[var(--color-ink)]">
                <input type="checkbox" checked={allSelected} onChange={(e)=>selectAll(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
                Pilih semua ({items.length} item)
              </label>
              {selected.length > 0 && <button onClick={clearSelected} className="text-sm font-medium text-[var(--color-danger)] hover:underline">Hapus terpilih</button>}
            </div>
            <div className="divide-y divide-[var(--color-line-soft)]">
              {items.map((item) => {
                const key = `${item.product_id}__${item.variant_id || 'base'}`
                return (
                  <div key={key} className="group flex gap-4 px-5 py-5 transition-colors duration-150 hover:bg-[var(--color-bg-soft)]/45">
                    <div className="pt-1">
                      <input type="checkbox" checked={!!item.selected} onChange={()=>toggleSelect(key)} className="h-4 w-4 accent-[var(--color-accent)]" />
                    </div>
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--color-line)] bg-[#F7F7F8]">
                      <img src={item.image_url || '/assets/photos/categories/category-iphone.webp'} alt={item.name} className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link to={item.slug ? `/products/${item.slug}` : '/products'} className="text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)] line-clamp-2">{item.name}</Link>
                          {item.variant_name && <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{item.variant_name}</p>}
                          <p className="mt-2 text-sm font-semibold text-[var(--color-ink)]">{formatCurrency(item.price)}</p>
                        </div>
                        <button onClick={()=>removeItem(key)} className="icon-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-[#8A8A90] hover:bg-[var(--color-bg-soft)] hover:text-[var(--color-danger)]" aria-label="Hapus"><Trash2 size={17}/></button>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-4">
                        <span className="text-xs text-[var(--color-ink-faint)]">Stok: {item.stock ?? '-'}</span>
                        <div className="glass-subtle inline-flex items-center rounded-lg">
                          <button className="h-9 w-9 rounded-l-lg text-[var(--color-ink-muted)] transition-[background-color,color,scale] duration-150 hover:bg-white/80 hover:text-[var(--color-ink)] active:scale-[0.96]" onClick={()=>updateQty(key, Number(item.quantity)-1)} aria-label="Kurangi">-</button>
                          <span key={item.quantity} className="animate-pop w-8 text-center text-sm font-medium">{item.quantity}</span>
                          <button className="h-9 w-9 rounded-r-lg text-[var(--color-ink-muted)] transition-[background-color,color,scale] duration-150 hover:bg-white/80 hover:text-[var(--color-ink)] active:scale-[0.96]" onClick={()=>updateQty(key, Number(item.quantity)+1)} aria-label="Tambah">+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="glass-float h-fit p-6 lg:sticky lg:top-24 animate-fade-up">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Ringkasan Belanja</h2>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Item dipilih</span><span className="font-medium text-[var(--color-ink)]">{selected.length} item</span></div>
              <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Subtotal</span><span className="font-medium text-[var(--color-ink)]">{formatCurrency(total)}</span></div>
              <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Pengiriman</span><span className="text-[var(--color-ink-muted)]">Dihitung saat checkout</span></div>
            </div>
            <div className="mt-5 border-t border-[var(--color-line)] pt-4 flex justify-between gap-4">
              <span className="font-semibold text-[var(--color-ink)]">Total</span>
              <span className="text-lg font-bold text-[var(--color-ink)]">{formatCurrency(total)}</span>
            </div>
            <button disabled={selected.length === 0} onClick={() => { clearBuyNowItem(); navigate('/checkout') }} className="btn btn-primary w-full mt-6">Lanjut ke Checkout <ArrowRight size={16}/></button>
            <Link to="/products" className="btn btn-ghost w-full mt-2">Lanjut Belanja</Link>
          </div>
        </div>
      )}
    </div>
  )
}
