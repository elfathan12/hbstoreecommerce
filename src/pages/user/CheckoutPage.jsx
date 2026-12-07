import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { useCartStore, useToastStore } from '../../stores/cartStore'
import { listAddresses } from '../../services/addressService'
import { listShippingMethods } from '../../services/shippingService'
import { createOrder, validateVoucher } from '../../services/orderService'
import { formatCurrency } from '../../utils/format'
import { saveBuyNowItem, loadBuyNowItem, clearBuyNowItem } from '../../utils/directCheckout'

export default function CheckoutPage() {
  const profile = useAuthStore((s) => s.profile)
  const { selectedItems, clearSelected } = useCartStore()
  const cartHydrating = useCartStore((s) => s.hydrating)
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const isDirectCheckout =
    searchParams.get('mode') === 'buy_now' ||
    location.state?.mode === 'buy_now' ||
    Boolean(location.state?.buyNowItem)

  const [buyNowItem, setBuyNowItem] = useState(() => {
    if (!isDirectCheckout) return null
    return location.state?.buyNowItem
      ? saveBuyNowItem(location.state.buyNowItem)
      : loadBuyNowItem()
  })

  useEffect(() => {
    if (!isDirectCheckout) return
    if (location.state?.buyNowItem) {
      setBuyNowItem(saveBuyNowItem(location.state.buyNowItem))
    } else {
      setBuyNowItem((prev) => prev || loadBuyNowItem())
    }
  }, [isDirectCheckout, location.state])

  const cartItems = selectedItems()
  const items = useMemo(
    () => (isDirectCheckout ? (buyNowItem ? [buyNowItem] : []) : cartItems),
    [isDirectCheckout, buyNowItem, cartItems],
  )
  const orderCompletedRef = useRef(false)
  const [addresses, setAddresses] = useState([])
  const [addressId, setAddressId] = useState('')
  const [shippingMethods, setShippingMethods] = useState([])
  const [shippingId, setShippingId] = useState('')
  const [voucherInput, setVoucherInput] = useState('')
  const [appliedVoucher, setAppliedVoucher] = useState(null)
  const [checkingVoucher, setCheckingVoucher] = useState(false)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (profile?.id) {
      listAddresses(profile.id).then((r) => {
        const list = r.data || []
        setAddresses(list)
        const def = list.find((a) => a.is_default) || list[0]
        if (def) setAddressId(def.id)
      })
    }
  }, [profile?.id])

  useEffect(() => {
    listShippingMethods().then((r) => {
      const list = r.data || []
      setShippingMethods(list)
      if (list[0]) setShippingId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (orderCompletedRef.current) return
    if (!isDirectCheckout && cartHydrating) return
    if (!items.length) navigate(isDirectCheckout ? '/products' : '/cart', { replace: true })
  }, [items.length, isDirectCheckout, cartHydrating, navigate])

  const shipping = shippingMethods.find((m) => m.id === shippingId) || shippingMethods[0] || { id: '', code: 'regular', name: 'Reguler', courier: 'Kurir Reguler', cost: 0 }
  const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0)
  const discount = appliedVoucher ? Math.min(Number(appliedVoucher.discount_amount || 0), subtotal) : 0
  const total = Math.max(0, subtotal - discount + Number(shipping.cost || 0))
  const selectedAddress = addresses.find((a) => a.id === addressId) || null

  const applyVoucher = async () => {
    if (!voucherInput.trim()) {
      setAppliedVoucher(null)
      return
    }
    setCheckingVoucher(true)
    const { data, error } = await validateVoucher(voucherInput.trim(), subtotal)
    setCheckingVoucher(false)
    if (error || !data?.valid) {
      setAppliedVoucher(null)
      push({ tone: 'error', message: data?.error || error?.message || 'Kode voucher tidak valid.' })
      return
    }
    setAppliedVoucher(data)
    push({ tone: 'success', message: `Voucher ${data.code} berhasil diterapkan.` })
  }

  const placeOrder = async () => {
    if (!selectedAddress) {
      push({ tone: 'error', message: 'Pilih atau tambahkan alamat pengiriman terlebih dahulu.' })
      return
    }
    if (!shipping?.id) {
      push({ tone: 'error', message: 'Pilih metode pengiriman terlebih dahulu.' })
      return
    }
    if (!items.length) return
    setSubmitting(true)
    const payload = {
      user_id: profile.id,
      items: items.map((i) => ({
        product_id: i.product_id,
        variant_id: i.variant_id || null,
        name: i.name,
        variant_name: i.variant_name || null,
        price: Number(i.price),
        quantity: Number(i.quantity),
        image_url: i.image_url || null,
        sku: i.sku || null,
      })),
      shipping: {
        shipping_method_id: shipping.id,
        code: shipping.code,
        method: shipping.name,
        courier: shipping.courier,
        cost: Number(shipping.cost || 0),
        address: selectedAddress,
      },
      voucher: appliedVoucher ? { code: appliedVoucher.code } : voucherInput.trim() ? { code: voucherInput.trim().toUpperCase() } : null,
      notes,
    }
    const { data, error } = await createOrder({ ...payload, clearCart: !isDirectCheckout })
    setSubmitting(false)
    if (error) {
      push({ tone: 'error', message: error.message || 'Gagal membuat pesanan.' })
      return
    }
    orderCompletedRef.current = true
    if (isDirectCheckout) {
      clearBuyNowItem()
    } else {
      clearSelected()
    }
    push({ tone: 'success', message: 'Pesanan berhasil dibuat.' })
    navigate(`/order-success/${data.id}`, { replace: true })
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <span className="section-kicker">Checkout</span>
      <h1 className="heading-2 text-[var(--color-ink)]">Selesaikan pesanan</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section data-reveal className="glass-card p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Alamat Pengiriman</h2>
              <Link to="/account/addresses" className="text-sm font-semibold text-[var(--color-accent)]">Kelola alamat</Link>
            </div>
            {addresses.length ? (
              <div className="mt-4 space-y-3">
                {addresses.map((a) => (
                  <label key={a.id} className={`chip-interactive flex cursor-pointer gap-3 rounded-xl p-4 ${addressId === a.id ? 'glass-chip-active text-[var(--color-ink)]' : 'glass-subtle hover:bg-white/80'}`}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 accent-[var(--color-accent)]" />
                    <div className="text-sm">
                      <p className="font-semibold text-[var(--color-ink)]">{a.label} {a.is_default && <span className="ml-2 badge badge-muted">Utama</span>}</p>
                      <p className="mt-1 text-[var(--color-ink)]">{a.recipient_name} · {a.phone}</p>
                      <p className="mt-1 leading-6 text-[var(--color-ink-muted)]">{a.address_line}, {a.city}, {a.province} {a.postal_code}</p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="glass-subtle mt-4 rounded-xl border border-dashed border-[#D7D7DB] p-5 text-sm text-[var(--color-ink-muted)]">
                Belum ada alamat. <Link to="/account/addresses" className="font-semibold text-[var(--color-accent)]">Tambah alamat</Link> dulu agar pesanan bisa diproses.
              </div>
            )}
          </section>

          <section data-reveal className="glass-card p-6">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Metode Pengiriman</h2>
            <div className="mt-4 space-y-3">
              {shippingMethods.map((m) => (
                <label key={m.id} className={`chip-interactive flex cursor-pointer items-center justify-between gap-4 rounded-xl p-4 ${shippingId === m.id ? 'glass-chip-active text-[var(--color-ink)]' : 'glass-subtle hover:bg-white/80'}`}>
                  <div className="flex gap-3">
                    <input type="radio" name="shipping" checked={shippingId === m.id} onChange={() => setShippingId(m.id)} className="mt-1 accent-[var(--color-accent)]" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-ink)]">{m.name}</p>
                      <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{[m.courier, m.eta].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-[var(--color-ink)]">{Number(m.cost) === 0 ? 'Gratis' : formatCurrency(m.cost)}</span>
                </label>
              ))}
              {!shippingMethods.length && (
                <p className="text-sm text-[var(--color-ink-muted)]">Metode pengiriman belum tersedia. Hubungi admin.</p>
              )}
            </div>
          </section>

          <section data-reveal className="glass-card p-6">
            <h2 className="text-lg font-semibold text-[var(--color-ink)]">Catatan & Voucher</h2>
            <div className="mt-4 grid gap-4">
              <div>
                <label className="field-label">Kode Voucher (opsional)</label>
                <div className="flex gap-2">
                  <input className="input-field flex-1" value={voucherInput} onChange={(e) => { setVoucherInput(e.target.value.toUpperCase()); setAppliedVoucher(null) }} placeholder="Masukkan kode voucher" />
                  <button type="button" onClick={applyVoucher} disabled={checkingVoucher} className="btn btn-outline shrink-0">
                    {checkingVoucher ? 'Cek...' : 'Pakai Voucher'}
                  </button>
                </div>
                {appliedVoucher && (
                  <p className="mt-2 text-xs font-medium text-[#257A4A]">Voucher {appliedVoucher.code} aktif: potongan {formatCurrency(appliedVoucher.discount_amount)}.</p>
                )}
              </div>
              <div>
                <label className="field-label">Catatan Pesanan</label>
                <textarea className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Catatan untuk penjual (opsional)" />
              </div>
            </div>
          </section>
        </div>

        <div className="glass-float h-fit p-6 lg:sticky lg:top-24 animate-fade-up">
          <h2 className="text-lg font-semibold text-[var(--color-ink)]">Ringkasan Pesanan</h2>
          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <div key={`${item.product_id}-${item.variant_id || 'base'}`} className="flex gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--color-line)] bg-[#F7F7F8]"><img src={item.image_url || '/assets/photos/categories/category-iphone.webp'} alt={item.name} className="h-full w-full object-cover" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--color-ink)] line-clamp-2">{item.name}</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{item.variant_name ? `${item.variant_name} · ` : ''}Qty {item.quantity}</p>
                </div>
                <p className="text-sm font-medium text-[var(--color-ink)]">{formatCurrency(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-[var(--color-line)] pt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Pengiriman</span><span>{Number(shipping.cost || 0) === 0 ? 'Gratis' : formatCurrency(shipping.cost)}</span></div>
            <div className="flex justify-between gap-4"><span className="text-[var(--color-ink-muted)]">Diskon</span><span>{discount ? `- ${formatCurrency(discount)}` : '-'}</span></div>
          </div>
          <div className="mt-4 border-t border-[var(--color-line)] pt-4 flex justify-between gap-4">
            <span className="font-semibold text-[var(--color-ink)]">Total</span>
            <span className="text-xl font-bold text-[var(--color-ink)]">{formatCurrency(total)}</span>
          </div>
          <button onClick={placeOrder} disabled={submitting || !items.length} className="btn btn-primary w-full mt-6">{submitting ? 'Memproses...' : 'Buat Pesanan'}</button>
          <p className="mt-3 text-xs leading-6 text-[var(--color-ink-faint)]">Setelah pesanan dibuat, Anda dapat langsung menyelesaikan pembayaran online yang aman (QRIS, Virtual Account, E-Wallet &amp; Kartu). Total akhir divalidasi oleh sistem.</p>
        </div>
      </div>
    </div>
  )
}
