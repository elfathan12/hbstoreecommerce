import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'

const faqs = [
  { q: 'Apakah HBSTORE menjual produk selain Apple?', a: 'HBSTORE berfokus pada produk Apple dan aksesoris pendukung yang relevan dengan ekosistem Apple.' },
  { q: 'Bagaimana cara melakukan pemesanan?', a: 'Pilih produk, tambahkan ke keranjang, lanjut checkout, pilih alamat serta metode pengiriman, lalu buat pesanan dan selesaikan pembayaran online secara instan.' },
  { q: 'Metode pembayaran apa yang tersedia?', a: 'Kami mendukung pembayaran online aman dengan verifikasi otomatis melalui QRIS, Virtual Account berbagai bank, E-Wallet, dan Kartu Kredit/Debit.' },
  { q: 'Bagaimana cara melacak pesanan?', a: 'Masuk ke akun Anda, buka menu Pesanan Saya, lalu pilih pesanan untuk melihat detail dan timeline status.' },
  { q: 'Apakah saya bisa mengubah alamat setelah pesanan dibuat?', a: 'Alamat pengiriman mengikuti data alamat yang dipilih saat checkout. Jika terdapat kekeliruan, segera hubungi admin melalui halaman Kontak.' },
  { q: 'Bagaimana jika stok produk habis?', a: 'Produk dengan stok habis tidak dapat ditambahkan ke checkout. Anda bisa menunggu admin memperbarui stok.' },
]

export default function FaqPage() {
  const [open, setOpen] = useState(0)
  return (
    <div>
      <section className="ambient-band border-b border-[rgba(23,23,23,0.07)]">
        <div className="container-page py-12 sm:py-16 stagger-appear">
          <span className="section-kicker">FAQ</span>
          <h1 className="heading-1 text-[var(--color-ink)]">Pertanyaan yang sering diajukan</h1>
          <p className="mt-3 max-w-2xl body-text">Jawaban singkat untuk membantu Anda berbelanja di HBSTORE.</p>
        </div>
      </section>
      <div className="container-page section-pad">
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((item, idx) => (
            <div key={item.q} data-reveal className={`card-surface overflow-hidden transition-[border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open === idx ? 'border-[rgba(91,60,196,0.28)] shadow-[var(--shadow-soft)]' : 'hover:border-[#D5D0E4]'}`}>
              <button onClick={()=>setOpen(open===idx?-1:idx)} aria-expanded={open === idx} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                <span className="text-sm font-semibold text-[var(--color-ink)]">{item.q}</span>
                <ChevronDown size={18} className={`shrink-0 text-[var(--color-ink-muted)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open===idx?'rotate-180':''}`} />
              </button>
              <div className="accordion-grid" data-open={open === idx ? 'true' : 'false'} aria-hidden={open !== idx}>
                <div className="accordion-inner">
                  <div className="accordion-content px-5 pb-5 text-sm leading-7 text-[var(--color-ink-muted)]">{item.a}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div data-reveal className="glass-subtle mx-auto mt-10 max-w-3xl rounded-2xl p-6 text-center">
          <p className="text-sm font-medium text-[var(--color-ink)]">Masih butuh bantuan?</p>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)]">Tim HBSTORE siap membantu melalui halaman kontak.</p>
          <Link to="/contact" className="btn btn-primary btn-sm mt-4">Hubungi Kami</Link>
        </div>
      </div>
    </div>
  )
}
