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
## Production Investigation Update (2026-12-21)

### Current live baseline supplied for this audit

| Metric | Live baseline | Target |
|---|---:|---:|
| Performance | 37 | 90+ |
| Accessibility | 100 | 100 |
| Best Practices | 92 | 92+ |
| SEO | 100 | 100 |
| FCP | 0.4 s | — |
| LCP | 10.4 s | < 2.5 s |
| TBT | 950 ms | < 200 ms |
| CLS | 0.038 | < 0.1 |
| Speed Index | 5.3 s | — |
| Total network payload | 12,718 KB | Reduce materially |

A fresh PageSpeed Insights request was rate-limited (HTTP 429), so these are the supplied live values, not a new measurement. A direct live document fetch returned HTTP 200, approximately 0.77 s total on one request. Critically, the response contained Vite's development client (`@vite/client`) and `/src/main.jsx` instead of a built `/assets/index-*.js` entry. This is a production delivery configuration issue: the live host is serving the development server. The repository cannot change Caddy or the running host, but it now has a production preview start script on the existing frontend port.

### Bundle findings from the local production build

- 152 JavaScript chunks: 2,086.9 KB total raw across all routes; 39 CSS chunks: 258.6 KB raw.
- Initial JS entry: 510.4 KB raw / 173.37 KB gzip (Vite display: 522.62 KB / 173.37 KB). This remains a sizeable entry and Vite retains its >500 KB advisory.
- Largest deferred chunks include delivery-partner location (353.2 KB), admin workspace (296.2 KB), and Leaflet (144.8 KB). Admin and delivery modules are not pulled into the home route's initial bundle because route splitting is already present.
- The Lighthouse estimate of 8,567 KB minification savings does not match the actual generated JavaScript size. It was not used as a basis for deleting dependencies or features.

### Changes in this audit

- `scripts/preview.js`, `package.json`, `vite.config.js`: added a production start command that launches Vite preview plus the existing local payment helper, serves the built app on `127.0.0.1:55174`, and retains the current service proxy configuration. No Caddy or production host files were changed.
- `src/components/CampaignCarousel/CampaignCarousel.jsx`: renders the existing desktop banner URL by default and uses the existing mobile URL only below 768 px when distinct. This avoids requesting the mobile asset on desktop; first-banner eager loading and high fetch priority remain.
- `src/pages/Home/Home.jsx`: removed automatic geolocation/reverse-geocoding on page entry. The existing user-initiated location picker remains available.
- `index.html`: makes the existing Poppins stylesheet non-render-blocking and includes a no-JavaScript stylesheet fallback. The URL is unchanged.
- `src/components/NotificationHistoryPanel/NotificationHistoryPanel.jsx`: corrected the notification loader callback dependencies found by the full lint run.

### Validation and remaining limits

- `npm run build`: passed; 1,879 modules transformed.
- `npm run lint`: passed with no diagnostics.
- `git diff --check`: passed.
- Production preview smoke check: `/home` and `/admin/dashboard` both returned HTTP 200; response HTML referenced a built JS asset and did not contain `@vite/client`.
- No new mobile or desktop Lighthouse run was possible in this local environment. The PSI API was rate-limited and a local Lighthouse browser executable was unavailable. Therefore no post-change performance scores, LCP, main-thread, or network-waterfall improvements are claimed.
- The live 725 KB banner API response embeds a base64 image and took about 2.18 s in a direct request; the products API took about 4.29 s. These are backend/API delivery bottlenecks and cannot be fixed safely by changing frontend URLs or image storage under the stated constraints.
- Browser QA of authenticated customer/admin flows was not performed in this pass. Their code and API contracts were not changed. The production preview smoke check validates only static route fallback/entry delivery.
- Existing canonical, API, payment, integration, product, and banner URLs were not edited; Google Drive and existing banner URL handling remain in place.

### Manual production switch (after deploying this repository)

On the server, in the frontend checkout, build the static bundle and replace the PM2 development process with the production start script:

```bash
npm ci
npm run build
pm2 delete ahaara-frontend
pm2 start npm --name ahaara-frontend -- start
pm2 save
```

This script binds the preview app to `127.0.0.1:55174`, the existing local payment helper to port 3001, and uses the existing Vite proxy configuration for backend routes. Keep the current Caddy routing unchanged. Confirm the Caddy upstream still points to port 55174, then verify the live HTML references `/assets/index-*.js` and no longer contains `@vite/client`. This is a deployment instruction only; no server was changed by this audit.

## Final Audit Update (2026-12-21)

### Scope and live baseline

The supplied live baseline for this update is Performance 89, Accessibility 100, Best Practices 96, SEO 100, FCP 0.3 s, LCP 1.3 s, TBT 0 ms, CLS 0.041, and Speed Index 3.2 s. The frontend changes below were made and measured only in the local repository. They have not been deployed, so no post-change live PageSpeed score is available and the 95+ target is not yet verified.

### Issues found and changes

- **Render blocking:** A fresh Lighthouse run against the local production preview found no render-blocking requests after moving the existing global reset, app shell, and brand-loader styles into the HTML head. These rules were previously split across three small CSS files imported by the initial React entry. Route-specific CSS remains split and is loaded with its route chunks. The existing font stylesheet URL and its non-blocking loading behavior were preserved.
- **ARD manifest:** A live request to `/.well-known/ard.json` returned the SPA HTML document with `Content-Type: text/html`, which explains Lighthouse's malformed JSON error. Added `public/.well-known/ard.json` with the project's supported, truthful empty `entries` list. The local production preview now returns HTTP 200, `Content-Type: application/json`, and valid JSON; Lighthouse's ARD audit passes. The live Caddy route must be checked after deployment because Caddy configuration is not present in this repository.
- **Images:** Existing responsive catalog image selection and image URL handling were left intact. No Google Drive URL, banner behavior, storage, or API URL was changed. In the local Lighthouse run, the image-delivery audit passed; however, the local backend was unavailable, so this does not measure the live image payload. The supplied live estimate of 87 KiB therefore remains unverified after this change.
- **JavaScript:** The production entry remains 522.62 KB raw / 173.35 KB gzip and Lighthouse estimates about 82 KiB unused on the local home route. Existing route splitting is already present. The audit provides no safe source-level attribution for this coverage, and code is shared with other routes; no components, integrations, or dependencies were removed based on the aggregate estimate.
- **Console:** The local Lighthouse console audit saw five catalog requests return 502 (`categories`, `banners`, `products`, `stores`, and `public/store-products`) because no local backend services were running. These are visible network errors, not suppressed. Authenticated customer/admin workflows and API-backed homepage flows require the local services and credentials and were not claimed as passing.
- **Checkout message:** Updated the generic checkout service failure text to identify possible service unavailability. This preserves behavior and provides a clearer retry message.

### Local validation results

| Check | Result |
|---|---|
| `npm run build` | Passed; 1,877 modules transformed. No initial `index-*.css` asset was emitted. Vite still reports the existing large-chunk advisory. |
| `npm run lint` | Passed with no diagnostics. |
| `node --test` | Passed: 290 tests, 0 failures. |
| `git diff --check` | Passed. |
| ARD HTTP preview check | Passed: 200, `application/json`, valid JSON. |
| Lighthouse local desktop | Performance 43, Accessibility 100, Best Practices 96, SEO 100, Agentic Browsing 100; ARD and render-blocking audits pass. |
| Lighthouse local mobile | Performance 35; FCP 0.7 s, LCP 4.9 s, TBT 1.31 s, CLS 0.607, Speed Index 2.4 s. |
| Lighthouse local desktop metrics | FCP 0.6 s, LCP 4.7 s, TBT 1.29 s, CLS 0, Speed Index 2.3 s. |

The local Lighthouse scores are not comparable to the supplied production scores: the local preview could not reach its backend and logged the 502 responses listed above. The local audits confirm the static delivery and manifest fixes, but do not establish a 95+ production performance score. A same-location live Lighthouse run after deployment is still required to compare performance fairly and validate LCP, image savings, console health, and customer/admin workflows.

### URLs and deployment boundary

No existing route, API, payment callback, domain, redirect, Google Drive image, or banner URL was edited. The new manifest is a static JSON file at the existing ARD well-known path. No Caddy, backend, database, or production files were changed.

After the usual frontend deployment, verify:

```bash
curl -i https://ahaara.co/.well-known/ard.json
```

It must return HTTP 200 with JSON content (not the SPA HTML). Then run mobile and desktop Lighthouse against the deployed homepage and verify the major workflows with the backend available. Do not treat the production performance target as met until those measurements and workflows pass.

## Follow-up Fixes (2026-12-21)

- Added 384 px WebP candidates for the seven existing catalog product images. The existing 160, 256, and 512 px variants and the 512 px fallback URLs remain unchanged. Lighthouse's three sampled product images total 102,342 bytes at 512 px; the corresponding 384 px variants total 47,502 bytes, a 54,840-byte reduction if those candidates are selected. The existing Drive-backed image URL and its response size remain unchanged because resizing it would require changing the image service/storage behavior.
- Added `src/utils/responsiveImage.test.js` to check candidate URLs, query preservation, and that non-catalog Drive URLs are not rewritten.
- A fresh read-only Lighthouse CLI run against the current live site reported mobile Performance 54 (FCP 2.5 s, LCP 7.8 s, TBT 510 ms, CLS 0.004, Speed Index 6.0 s) and desktop Performance 33 (FCP 1.6 s, LCP 7.5 s, TBT 960 ms, CLS 0.045, Speed Index 4.4 s). These differ from the supplied PSI score of 89; Lighthouse CLI and PSI runs are not directly comparable, and the live site has not received these local changes.
- The current live mobile run still identifies render-blocking CSS and unused JS; this local change removes the shared CSS request in the built output, but a new live measurement is needed after deployment. The aggregate unused-JS coverage did not map to safe deletions, and shared routes/integrations were kept intact.
- Final local checks: build passed (1,877 modules), lint passed, and `node --test` passed 292/292 tests. The local production preview's ARD manifest and no-render-blocking checks pass. Authenticated workflows and API-backed visual checks remain unverified locally because the backend was not running.
