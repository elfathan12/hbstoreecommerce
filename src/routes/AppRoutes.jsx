import { Routes, Route, Navigate } from 'react-router-dom'
import StoreLayout from '../layouts/StoreLayout'
import AdminLayout from '../layouts/AdminLayout'
import { ProtectedRoute, AdminRoute, GuestRoute } from './guards'

import HomePage from '../pages/public/HomePage'
import ProductListPage from '../pages/public/ProductListPage'
import ProductDetailPage from '../pages/public/ProductDetailPage'
import PromoPage from '../pages/public/PromoPage'
import SearchPage from '../pages/public/SearchPage'
import AboutPage from '../pages/public/AboutPage'
import ContactPage from '../pages/public/ContactPage'
import FaqPage from '../pages/public/FaqPage'

import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'

import CartPage from '../pages/user/CartPage'
import CheckoutPage from '../pages/user/CheckoutPage'
import PaymentPage from '../pages/user/PaymentPage'
import PaymentSuccessPage from '../pages/user/PaymentSuccessPage'
import OrderSuccessPage from '../pages/user/OrderSuccessPage'
import TrackingPage from '../pages/user/TrackingPage'
import AccountLayout from '../pages/user/AccountLayout'
import AccountOverviewPage from '../pages/user/AccountOverviewPage'
import AccountOrdersPage from '../pages/user/AccountOrdersPage'
import AccountOrderDetailPage from '../pages/user/AccountOrderDetailPage'
import AccountProfilePage from '../pages/user/AccountProfilePage'
import AccountAddressesPage from '../pages/user/AccountAddressesPage'
import AccountWishlistPage from '../pages/user/AccountWishlistPage'

import AdminOverviewPage from '../pages/admin/AdminOverviewPage'
import AdminProductsPage from '../pages/admin/AdminProductsPage'
import AdminCategoriesPage from '../pages/admin/AdminCategoriesPage'
import AdminOrdersPage from '../pages/admin/AdminOrdersPage'
import AdminPaymentsPage from '../pages/admin/AdminPaymentsPage'
import AdminUsersPage from '../pages/admin/AdminUsersPage'
import AdminBannersPage from '../pages/admin/AdminBannersPage'
import AdminPromotionsPage from '../pages/admin/AdminPromotionsPage'
import AdminReportsPage from '../pages/admin/AdminReportsPage'
import AdminMessagesPage from '../pages/admin/AdminMessagesPage'
import AdminSettingsPage from '../pages/admin/AdminSettingsPage'

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductListPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/promo" element={<PromoPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route path="/cart" element={<CartPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/payment/:orderId" element={<PaymentPage />} />
          <Route path="/payment-success/:orderId" element={<PaymentSuccessPage />} />
          <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
          <Route path="/tracking/:orderId" element={<TrackingPage />} />
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<AccountOverviewPage />} />
            <Route path="orders" element={<AccountOrdersPage />} />
            <Route path="orders/:orderId" element={<AccountOrderDetailPage />} />
            <Route path="profile" element={<AccountProfilePage />} />
            <Route path="addresses" element={<AccountAddressesPage />} />
            <Route path="wishlist" element={<AccountWishlistPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="banners" element={<AdminBannersPage />} />
          <Route path="promotions" element={<AdminPromotionsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="messages" element={<AdminMessagesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
