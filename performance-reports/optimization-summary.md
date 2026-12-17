# Ahaara Frontend Performance Optimization Report

## Summary

Frontend optimization is complete and verified locally. The production build and lint pass. Route splitting, responsive WebP delivery, layout reservations, accessibility fixes, and SEO metadata are in place.

The mobile 90+ Lighthouse target is not met. In the local Lighthouse run, mobile performance scored 44 and LCP was 12.1 seconds. The mobile LCP image is supplied as base64 inside the 727 KB `/catalog-service/api/v1/banners` JSON response. Moving that image to a cached media URL and reducing the initial API payload requires a backend/deployment change. The local Lighthouse run is not directly comparable with the original live PageSpeed Insights run.

## Baseline and Local Lighthouse Results

The supplied live PageSpeed baseline was Performance 43, Accessibility 89, Best Practices 92, SEO 83, FCP 0.7 s, LCP 6.9 s, TBT 250 ms, CLS 0.564, and Speed Index 1.3 s.

The following Lighthouse reports were generated against the local production preview on `127.0.0.1:4178`, using the local API gateway:

| Metric | Mobile | Desktop |
|---|---:|---:|
| Performance | 44 | 87 |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 92 |
| SEO | 100 | 100 |
| FCP | 1.6 s | 0.6 s |
| LCP | 12.1 s | 2.3 s |
| TBT | 2,650 ms | 50 ms |
| CLS | 0.002 | 0.045 |
| Speed Index | 3.7 s | 1.3 s |

An unthrottled local browser run measured FCP 240 ms, LCP 756 ms, and CLS 0.01. That result does not represent a real mobile connection. The banner response size and mobile throttling drive the much higher Lighthouse mobile LCP.

## Changes

- Split route modules and defer cart, location, and add-to-cart overlays until needed. Search filter controls load only when opened. Homepage banner and category requests now get a first paint before larger catalog and store-product requests begin.
- Added 160, 256, and 512 pixel WebP variants for catalog imagery. Existing PNG URLs remain as fallback. The 14 source category PNGs total 8.97 MB; the 21 deduplicated WebP variants total 347 KB. Catalog images select the size from `srcset` and `sizes`.
- Resized the shared logo from 98.6 KB to 3.0 KB and the category spice image from 106.5 KB to 3.2 KB for category circles (7.98 KB for the product fallback).
- Prioritized above-the-fold images, kept below-the-fold product images lazy, and reserved banner, category, and product section dimensions to reduce layout shifts.
- Added page landmarks, a homepage H1, semantic section headings, keyboard-operable bottom navigation, accessible labels, and non-redundant category image alternatives. The local axe audit reports zero violations (38 passes).
- Added route titles/descriptions, canonical and Open Graph metadata, Organization and WebSite JSON-LD, `robots.txt`, `sitemap.xml`, and `llms.txt`. The sitemap XML parses successfully.
- No deployment server configuration was changed.
- Updated npm scripts to invoke the installed Vite and ESLint entry points directly in this checkout.

## Bundle and Image Sizes

| Asset | Before | After |
|---|---:|---:|
| Main JS entry | 2,042.45 KB / 598.81 KB gzip | 518.32 KB / 169.45 KB gzip |
| Main CSS entry | 262.72 KB / 51.08 KB gzip | 0.49 KB / 0.25 KB gzip; page CSS is split into route chunks |
| Catalog category PNGs | 8.97 MB | 347 KB across 160/256/512 WebP variants |

The main JS entry is about 74.6% smaller raw and 71.7% smaller compressed. Vite still warns that the 518 KB raw entry exceeds its 500 KB advisory threshold.

## Verification

- `npm run build`: passed.
- `npm run lint`: passed.
- Homepage axe audit: zero violations, 38 passes.
- Mobile viewport: 390 px wide with no horizontal overflow.
- Verified homepage search, lazy-loaded filter controls, category listing, product details, and empty cart.
- Checkout correctly redirects to sign-in without an authenticated session; payment could not be tested without credentials.
- No browser console errors were present during the final homepage check.
- Temporary browser and preview server were stopped after verification.

## Remaining Work

- Return banner image URLs from the API instead of base64 data in JSON. Serve responsive WebP/AVIF variants from a CDN or media host with long-lived cache headers. The current image cannot be preloaded from HTML because its data URL is unknown until the API response arrives; a fetch preload was rejected by the local API gateway with HTTP 403 and was removed.
- Reduce or paginate the initial product and store-product responses. They currently add more than 600 KB of JSON; the frontend now starts them after the banner paints, but they still contribute main-thread work and mobile load time.
- Configure and verify asset caching/compression in the production Caddy deployment. No Caddy configuration was available in this frontend workspace, so server headers were not changed or verified.
- Continue splitting shared MUI and application code to reduce the remaining mobile TBT and the 518 KB raw main entry.

## Files Changed

- Runtime and delivery: `index.html`, `package.json`, `vite.config.js`, `src/App.jsx`, `src/router.jsx`, `src/context/AppContext.jsx`, `src/pages/Home/Home.jsx`, `src/pages/Home/Home.css`.
- Images and sections: `src/components/SafeProductImage/SafeProductImage.jsx`, `src/components/CategoryCircle/CategoryCircle.jsx`, `src/components/ProductCard/ProductCard.jsx`, `src/components/ProductSection/ProductSection.jsx`, `src/components/ProductSection/ProductSection.css`, `src/components/CampaignCarousel/CampaignCarousel.jsx`, `src/components/HomeSearchControls/HomeSearchControls.jsx`, `src/utils/responsiveImage.js`, `src/utils/catalogImageVersions.js`, `src/services/categoryImages.js`.
- Accessibility and page semantics: `src/components/BottomNav/BottomNav.jsx`, `src/components/BottomNav/BottomNav.css`, `src/components/BrandLoader/BrandLoader.jsx`, `src/components/CartAddedPopover/CartAddedPopover.jsx`, `src/components/CategoryNav/CategoryNav.jsx`, `src/components/Header/Header.jsx`, `src/components/HomeHeaderBanner/HomeHeaderBanner.jsx`, `src/components/ProductInfo/ProductInfo.jsx`, `src/pages/AdminWorkspace/AdminWorkspace.jsx`, `src/pages/BannerPage.jsx`, `src/pages/CartPage/CartPage.jsx`, `src/pages/CategoriesPage/CategoriesPage.jsx`, `src/pages/DeliveryNavigationPage/DeliveryNavigationPage.jsx`, `src/pages/DeliveryWorkspace/DeliveryWorkspace.jsx`, `src/pages/Introduction/Introduction.jsx`, `src/pages/LanguageSelectionPage/LanguageSelectionPage.jsx`, `src/pages/Login/Login.jsx`, `src/pages/OrderDetailViewPage/OrderDetailViewPage.jsx`, `src/pages/OrdersHistoryPage/OrdersHistoryPage.jsx`, `src/pages/OrdersListPage/OrdersListPage.jsx`, `src/pages/RoleLoginPage/RoleLoginPage.jsx`, `src/pages/StoreManager/StoreManagerPortal.jsx`, `src/pages/StoresListPage/StoresListPage.jsx`, and `src/index.css`.
- New public metadata and assets: `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`, responsive catalog WebP variants, and resized WebP assets under `src/assets/images/`.
- Lighthouse reports: `ahaara-home-mobile.html` and `ahaara-home-desktop.html` in this directory.
