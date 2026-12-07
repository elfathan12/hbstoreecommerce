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
