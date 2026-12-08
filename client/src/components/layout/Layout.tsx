// Live app shell (docs/_spec/11-misc.md §M.4): <div class="flex flex-col min-h-screen">
// → <Header/> (header + #studio-menu drawer) → <main class="flex-grow"><Suspense fallback={spinner}>…</Suspense></main>
// → <Footer/> → <PopupBanner/>. No body/background classes: page sections set their own backgrounds, as on live.
// OWNER: Public-frontend dev.
import { Suspense } from 'react';
import { Outlet } from 'react-router';
import PageLoader from '@/components/PageLoader';
import PopupBanner from '@/components/PopupBanner';
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';

export default function Layout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <PopupBanner />
    </div>
  );
}
