import { z } from 'zod'

export const loginSchema = z.object({
  username: z.string().trim().min(3, 'Username minimal 3 karakter.').max(30, 'Username maksimal 30 karakter.').regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, underscore, atau strip.'),
  password: z.string().min(6, 'Password minimal 6 karakter.'),
})

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(80, 'Nama terlalu panjang.'),
  username: z.string().trim().min(3, 'Username minimal 3 karakter.').max(30, 'Username maksimal 30 karakter.').regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, underscore, atau strip.'),
  password: z.string().min(8, 'Password minimal 8 karakter.').regex(/[A-Za-z]/, 'Password harus mengandung huruf.').regex(/[0-9]/, 'Password harus mengandung angka.'),
  confirm_password: z.string().min(1, 'Konfirmasi password wajib diisi.'),
}).refine((d) => d.password === d.confirm_password, { message: 'Konfirmasi password tidak sama.', path: ['confirm_password'] })

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
})

export const passwordSchema = z.object({
  new_password: z.string().min(8, 'Password minimal 8 karakter.').regex(/[A-Za-z]/, 'Harus mengandung huruf.').regex(/[0-9]/, 'Harus mengandung angka.'),
  confirm_password: z.string().min(1, 'Konfirmasi password wajib diisi.'),
}).refine((d) => d.new_password === d.confirm_password, { message: 'Konfirmasi password tidak sama.', path: ['confirm_password'] })

export const addressSchema = z.object({
  label: z.string().trim().min(2, 'Label alamat wajib diisi.'),
  recipient_name: z.string().trim().min(2, 'Nama penerima wajib diisi.'),
  phone: z.string().trim().min(8, 'Nomor telepon wajib diisi.'),
  address_line: z.string().trim().min(8, 'Alamat lengkap wajib diisi.'),
  city: z.string().trim().min(2, 'Kota wajib diisi.'),
  province: z.string().trim().min(2, 'Provinsi wajib diisi.'),
  postal_code: z.string().trim().min(4, 'Kode pos wajib diisi.'),
  is_default: z.boolean().optional(),
})

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Nama wajib diisi.'),
  contact_info: z.string().trim().min(3, 'Kontak (email/WhatsApp) wajib diisi.'),
  subject: z.string().trim().min(3, 'Subjek wajib diisi.'),
  message: z.string().trim().min(10, 'Pesan minimal 10 karakter.'),
})

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nama kategori wajib diisi.'),
  slug: z.string().trim().min(2, 'Slug wajib diisi.'),
  description: z.string().trim().optional().or(z.literal('')),
  image_url: z.string().trim().optional().or(z.literal('')),
  sort_order: z.coerce.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
})

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Nama produk wajib diisi.'),
  slug: z.string().trim().min(2, 'Slug wajib diisi.'),
  category_id: z.string().trim().optional().or(z.literal('')),
  short_description: z.string().trim().optional().or(z.literal('')),
  description: z.string().trim().optional().or(z.literal('')),
  base_price: z.coerce.number().min(0, 'Harga tidak valid.'),
  sale_price: z.coerce.number().min(0).optional().or(z.literal('')),
  sku: z.string().trim().optional().or(z.literal('')),
  stock: z.coerce.number().int().min(0, 'Stok tidak valid.').default(0),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_new: z.boolean().default(false),
  warranty_info: z.string().trim().optional().or(z.literal('')),
  main_image_url: z.string().trim().optional().or(z.literal('')),
  specifications: z.string().trim().optional().or(z.literal('')),
})
