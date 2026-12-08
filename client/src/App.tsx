/**
 * Route table. OWNER: Team Lead — ask before adding/removing routes.
 * Every page is lazy-loaded (one chunk per page, like the live site).
 */
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import Layout from '@/components/layout/Layout';
import PageLoader from '@/components/PageLoader';

// Public
const Home = lazy(() => import('@/pages/public/Home'));
const About = lazy(() => import('@/pages/public/About'));
const Classes = lazy(() => import('@/pages/public/Classes'));
const Blog = lazy(() => import('@/pages/public/Blog'));
const BlogDetail = lazy(() => import('@/pages/public/BlogDetail'));
const ContactUs = lazy(() => import('@/pages/public/ContactUs'));
const Faqs = lazy(() => import('@/pages/public/Faqs'));
const Checkout = lazy(() => import('@/pages/public/Checkout'));
const PayAgreedAmount = lazy(() => import('@/pages/public/PayAgreedAmount'));
const Terms = lazy(() => import('@/pages/public/Terms'));

// Admin
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminTestimonials = lazy(() => import('@/pages/admin/AdminTestimonials'));
const AdminClassSchedule = lazy(() => import('@/pages/admin/AdminClassSchedule'));
const AdminPricingOffers = lazy(() => import('@/pages/admin/AdminPricingOffers'));
const AdminCoupons = lazy(() => import('@/pages/admin/AdminCoupons'));
const AdminPageEditor = lazy(() => import('@/pages/admin/AdminPageEditor'));
const AdminFaqs = lazy(() => import('@/pages/admin/AdminFaqs'));
const AdminBlog = lazy(() => import('@/pages/admin/AdminBlog'));
const AdminPopupBanner = lazy(() => import('@/pages/admin/AdminPopupBanner'));
const AdminEnquiries = lazy(() => import('@/pages/admin/AdminEnquiries'));
const AdminGuide = lazy(() => import('@/pages/admin/AdminGuide'));
const AdminBookings = lazy(() => import('@/pages/admin/AdminBookings'));
const AdminLeads = lazy(() => import('@/pages/admin/AdminLeads'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="classes" element={<Classes />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:id" element={<BlogDetail />} />
          <Route path="contact-us" element={<ContactUs />} />
          <Route path="faqs" element={<Faqs />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="pay-agreed-amount" element={<PayAgreedAmount />} />
          <Route path="terms" element={<Terms />} />
          <Route path="yoga/:slug" element={<Navigate to="/classes" replace />} />
          {/* Live has no 404 page: unknown paths render an empty <main> (home SEO + noindex). */}
          <Route path="*" element={null} />
        </Route>

        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="testimonials" element={<AdminTestimonials />} />
          <Route path="schedule" element={<AdminClassSchedule />} />
          <Route path="pricing" element={<AdminPricingOffers />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="pages" element={<Navigate to="/admin/pages/home" replace />} />
          <Route path="pages/:page" element={<AdminPageEditor />} />
          <Route path="hero-images" element={<Navigate to="/admin/pages/home" replace />} />
          <Route path="instagram" element={<Navigate to="/admin/testimonials" replace />} />
          <Route path="faqs" element={<AdminFaqs />} />
          <Route path="video-gallery" element={<Navigate to="/admin/testimonials" replace />} />
          <Route path="blog" element={<AdminBlog />} />
          <Route path="popup-banner" element={<AdminPopupBanner />} />
          <Route path="enquiries" element={<AdminEnquiries />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="leads" element={<AdminLeads />} />
          <Route path="guide" element={<AdminGuide />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
