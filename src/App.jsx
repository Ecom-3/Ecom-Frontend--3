import { lazy, Suspense, useContext, useEffect } from 'react';
import { Outlet, useLocation } from "react-router-dom";
import { AppContext } from './context/AppContext';
import "./App.css";

const LocationSelectionModal = lazy(() => import('./components/LocationSelectionModal/LocationSelectionModal'));
const CartDrawer = lazy(() => import('./components/CartDrawer/CartDrawer'));
const CartAddedPopover = lazy(() => import('./components/CartAddedPopover/CartAddedPopover'));

const routeMetadata = {
  '/home': ['Ahaara | Authentic Pickles, Premium Spices & Traditional Flavours', 'Shop authentic pickles, premium spices and traditional flavours from Ahaara. Browse quality products and order from stores near you.'],
  '/categories': ['Shop Categories | Ahaara', 'Explore Ahaara pickles, spices, masalas, dry fruits and more.'],
  '/stores': ['Stores Near You | Ahaara', 'Find Ahaara stores, delivery options and pickup near your location.'],
  '/about-us': ['About Ahaara', 'Learn about Ahaara and our range of traditional pickles, premium spices and Indian flavours.'],
  '/contact-us': ['Contact Ahaara', 'Get help with Ahaara orders, products and delivery. Contact our support team.'],
  '/privacy-policy': ['Privacy Policy | Ahaara', 'Read the Ahaara privacy policy and learn how account and order information is handled.'],
  '/terms-conditions': ['Terms & Conditions | Ahaara', 'Read the terms and conditions for using Ahaara.'],
};

const setMetaContent = (selector, content, attribute = 'name') => {
  let element = document.head.querySelector(`meta[${attribute}="${selector}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, selector);
    document.head.appendChild(element);
  }
  element.content = content;
};

const DeferredOverlays = ({ shoppingLocation }) => {
  const { showLocationModal, isCartOpen, addedToCartPopup } = useContext(AppContext);
  return <>
    {shoppingLocation && showLocationModal && <Suspense fallback={null}><LocationSelectionModal /></Suspense>}
    {isCartOpen && <Suspense fallback={null}><CartDrawer /></Suspense>}
    {addedToCartPopup?.show && <Suspense fallback={null}><CartAddedPopover /></Suspense>}
  </>;
};

function App() {
  const { pathname } = useLocation();
  const shoppingLocation = pathname === "/home" || pathname === "/search" || pathname === "/stores" || pathname.startsWith("/stores/");
  useEffect(() => {
    const canonicalPath = pathname === '/' ? '/home' : pathname.replace(/\/$/, '') || '/home';
    const [title, description] = routeMetadata[canonicalPath] || [
      `${canonicalPath.split('/').filter(Boolean).at(-1)?.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Shop'} | Ahaara`,
      'Shop authentic pickles, premium spices and traditional flavours from Ahaara.',
    ];
    const canonicalUrl = `https://ahaara.co${canonicalPath}`;
    document.title = title;
    setMetaContent('description', description);
    setMetaContent('og:type', 'website', 'property');
    setMetaContent('og:title', title, 'property');
    setMetaContent('og:description', description, 'property');
    setMetaContent('og:url', canonicalUrl, 'property');
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [pathname]);
  return (
    <div className="app-container">
      <div className="mobile-screen-wrapper">
        <Suspense fallback={
          <div className="route-loading" role="status" aria-live="polite">
            <div className="route-loading__card">
              <span className="route-loading__mark" aria-hidden="true">A</span>
              <span className="route-loading__spinner" aria-hidden="true" />
              <strong className="route-loading__brand">Ahaara</strong>
              <span className="route-loading__message">Getting your page ready</span>
            </div>
          </div>
        }>
          <Outlet />
        </Suspense>
      </div>
      <DeferredOverlays shoppingLocation={shoppingLocation} />
    </div>
  );
}

export default App;
