import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatCurrency,
  slugify,
  getDiscountPercent,
  getEffectivePrice,
  calcCartTotals,
  truncate,
} from '../src/utils/format.js'
import { loginSchema, registerSchema, productSchema } from '../src/schemas/index.js'
import {
  normalizeBuyNowItem,
  saveBuyNowItem,
  loadBuyNowItem,
  clearBuyNowItem,
  BUY_NOW_STORAGE_KEY,
} from '../src/utils/directCheckout.js'

test('slugify formats product names cleanly', () => {
  assert.equal(slugify('iPhone 16 Pro Max 256GB!'), 'iphone-16-pro-max-256gb')
  assert.equal(slugify('  MacBook Air   M3 '), 'macbook-air-m3')
})

test('discount and effective price helpers handle sale vs base price', () => {
  assert.equal(getDiscountPercent(20000000, 18000000), 10)
  assert.equal(getDiscountPercent(20000000, 21000000), 0)
  assert.equal(getEffectivePrice({ base_price: 20000000, sale_price: 17500000 }), 17500000)
  assert.equal(getEffectivePrice({ base_price: 20000000, sale_price: null }), 20000000)
})

test('calcCartTotals clamps discount to subtotal and adds shipping', () => {
  const res = calcCartTotals(
    [
      { price: 1000000, quantity: 2 },
      { price: 500000, quantity: 1 },
    ],
    3000000,
    25000,
  )
  assert.equal(res.subtotal, 2500000)
  assert.equal(res.discount, 2500000)
  assert.equal(res.shipping, 25000)
  assert.equal(res.total, 25000)
})

test('formatCurrency and truncate work as expected', () => {
  const idr = formatCurrency(1500000)
  assert.match(idr, /1\.500\.000/)
  assert.equal(truncate('Hello world', 5), 'Hello...')
})

test('auth and product Zod schemas validate required constraints', () => {
  assert.equal(loginSchema.safeParse({ username: 'budi_99', password: 'secret12' }).success, true)
  assert.equal(loginSchema.safeParse({ username: 'ab', password: '123' }).success, false)

  assert.equal(
    registerSchema.safeParse({
      full_name: 'Budi Santoso',
      username: 'budi_99',
      password: 'Password1',
      confirm_password: 'Password1',
    }).success,
    true,
  )
  assert.equal(
    registerSchema.safeParse({
      full_name: 'Budi Santoso',
      username: 'budi_99',
      password: 'passwordonly',
      confirm_password: 'passwordonly',
    }).success,
    false,
  )

  assert.equal(
    productSchema.safeParse({
      name: 'iPhone 16 Pro',
      slug: 'iphone-16-pro',
      base_price: 20999000,
      stock: 5,
    }).success,
    true,
  )
})

test('direct checkout helper normalizes, saves, loads, and clears buyNowItem cleanly', () => {
  const map = new Map()
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }

  assert.equal(normalizeBuyNowItem(null), null)
  const saved = saveBuyNowItem(
    {
      product_id: 'prod-1',
      name: 'iPhone 16 Pro',
      price: 20999000,
      quantity: 5,
      stock: 3,
      slug: 'iphone-16-pro',
    },
    storage,
  )
  assert.equal(saved.quantity, 3)
  assert.equal(saved.variant_id, null)
  assert.equal(map.has(BUY_NOW_STORAGE_KEY), true)
  assert.equal(map.has('hbstore_guest_cart'), false)

  const loaded = loadBuyNowItem(storage)
  assert.equal(loaded?.product_id, 'prod-1')
  assert.equal(loaded?.quantity, 3)

  clearBuyNowItem(storage)
  assert.equal(loadBuyNowItem(storage), null)
})
