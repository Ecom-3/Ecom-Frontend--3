/* Route definitions combine lazy components and the router object, so they are not Fast Refresh component exports. */
/* eslint react-refresh/only-export-components: off */
import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import App from "./App";
const Register = lazy(() => import("./pages/Register/Register"));
const OTPVerification = lazy(() => import("./components/OTPVerification/OTPVerification"));
const Login = lazy(() => import("./pages/Login/Login"));
const Home = lazy(() => import("./pages/Home/Home"));
const BannerPage = lazy(() => import("./pages/BannerPage"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const CartPage = lazy(() => import("./pages/CartPage/CartPage"));
const ProductInfo = lazy(() => import("./components/ProductInfo/ProductInfo"));
const PaymentOptions = lazy(() => import("./pages/PaymentOptions/PaymentOptions"));
const CheckoutGroupPage = lazy(() => import("./pages/CheckoutGroupPage"));
const OrderPage = lazy(() => import("./pages/OrderPage/OrderPage"));
const SearchPage = lazy(() => import("./pages/SearchPage/SearchPage"));
const AddressMapPage = lazy(() => import("./pages/AddressMapPage/AddressMapPage"));
const AddressSearchPage = lazy(() => import("./pages/AddressSearchPage/AddressSearchPage"));
const AddressFormPage = lazy(() => import("./pages/AddressFormPage/AddressFormPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage/WishlistPage"));
const SavedForLaterPage = lazy(() => import("./pages/SavedForLaterPage/SavedForLaterPage"));
const OrdersListPage = lazy(() => import("./pages/OrdersListPage/OrdersListPage"));
const OrderDetailViewPage = lazy(() => import("./pages/OrderDetailViewPage/OrderDetailViewPage"));
const OrderReviewPage = lazy(() => import("./pages/OrderReviewPage/OrderReviewPage"));
const SavedAddressesPage = lazy(() => import("./pages/SavedAddressesPage/SavedAddressesPage"));
const HelpCenterPage = lazy(() => import("./pages/HelpCenterPage/HelpCenterPage"));
const DeleteAccountPage = lazy(() => import("./pages/DeleteAccountPage/DeleteAccountPage"));
const LegalPolicyPage = lazy(() => import("./pages/LegalPolicyPage/LegalPolicyPage"));
const CategoriesPage = lazy(() => import("./pages/CategoriesPage/CategoriesPage"));
const CustomerFeaturePage = lazy(() => import("./pages/CustomerFeaturePage/CustomerFeaturePage"));
const AdminWorkspace = lazy(() => import("./pages/AdminWorkspace/AdminWorkspace"));
const DeliveryWorkspace = lazy(() => import("./pages/DeliveryWorkspace/DeliveryWorkspace"));
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import RouteLoadError from "./components/RouteLoadError/RouteLoadError";
const StatusPage = lazy(() => import("./pages/StatusPage/StatusPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage/CheckoutPage"));
const RoleLoginPage = lazy(() => import("./pages/RoleLoginPage/RoleLoginPage"));
const DeliveryNavigationPage = lazy(() => import("./pages/DeliveryNavigationPage/DeliveryNavigationPage"));
const LanguageSelectionPage = lazy(() => import("./pages/LanguageSelectionPage/LanguageSelectionPage"));
const StorePage = lazy(() => import("./pages/StorePage/StorePage"));
const StoresListPage = lazy(() => import("./pages/StoresListPage/StoresListPage"));
const StoreManagerPortal = lazy(() => import("./pages/StoreManager/StoreManagerPortal"));
const Introduction = lazy(() => import("./pages/Introduction/Introduction"));

import { Navigate } from "react-router-dom";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <RouteLoadError />,
    children: [
      { path: "forgot-password", element: <Login key="forgot" initialMode="forgot" /> },
      { path: "mobile-login", element: <Login key="mobile" initialMode="mobile" /> },
      {
        path: "",
        element: <Navigate to="/home" replace />,
      },
      {
        path: "intro",
        element: <Introduction />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "register-otp",
        element: <OTPVerification />,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "home",
        element: <Home />,
      },
      {
        path: "search",
        element: <SearchPage />,
      },
      { path: "banners/:bannerId", element: <BannerPage /> },
      {
        path: "stores",
        element: <StoresListPage />,
      },
      {
        path: "stores/:storeId",
        element: <StorePage />,
      },
      {
        path: "categories",
        element: <CategoriesPage />,
      },
      {
        path: "product-info/:productId",
        element: <ProductInfo />,
      },
      {
        path: "product-info",
        element: <ProductInfo />,
      },
      {
        path: "cart",
        element: <CartPage />,
      },
      {
        path: "wishlist",
        element: <WishlistPage />,
      },
      {
        path: "saved-for-later",
        element: <SavedForLaterPage />,
      },
      {
        path: "orders",
        element: <OrdersListPage />,
      },
      { path: "checkout-group/:groupId", element: <CheckoutGroupPage /> },
      {
        path: "order-details",
        element: <OrderDetailViewPage />,
      },
      {
        path: "order-details/:orderId/review",
        element: <ProtectedRoute><OrderReviewPage /></ProtectedRoute>,
      },
      {
        path: "order-details/:orderId",
        element: <OrderDetailViewPage />,
      },
      {
        path: "saved-addresses",
        element: <SavedAddressesPage />,
      },
      {
        path: "help-center",
        element: <HelpCenterPage />,
      },
      {
        path: "delete-account",
        element: <DeleteAccountPage />,
      },
      {
        path: "privacy-policy",
        element: <LegalPolicyPage title="Privacy Policy" />,
      },
      {
        path: "terms-conditions",
        element: <LegalPolicyPage title="Terms & Conditions" />,
      },
      {
        path: "terms",
        element: <LegalPolicyPage title="Terms & Conditions" />,
      },
      {
        path: "address-map",
        element: <AddressMapPage />,
      },
      {
        path: "address-search",
        element: <AddressSearchPage />,
      },
      {
        path: "address-form",
        element: <AddressFormPage />,
      },
      {
        path: "payment-options",
        element: <PaymentOptions />,
      },
      { path: "checkout", element: <CheckoutPage /> },
      {
        path: "order",
        element: <OrderPage />,
      },
      {
        path: "order/:orderId",
        element: <OrderPage />,
      },
      {
        path: "profile",
        element: <ProtectedRoute><Profile /></ProtectedRoute>,
      },
      { path: "language", element: <LanguageSelectionPage /> },
      { path: "notifications", element: <CustomerFeaturePage type="notifications" /> },
      { path: "reviews", element: <CustomerFeaturePage type="reviews" /> },
      { path: "rewards", element: <CustomerFeaturePage type="loyalty" /> },
      { path: "settings/language", element: <LanguageSelectionPage /> },
      { path: "tracking", element: <CustomerFeaturePage type="tracking" /> },
      { path: "about-us", element: <CustomerFeaturePage type="about" /> },
      { path: "contact-us", element: <CustomerFeaturePage type="contact" /> },
      { path: "team-login", element: <RoleLoginPage /> },
      { path: "admin/*", element: <ProtectedRoute roles={['super-admin', 'global-admin', 'location-admin', 'store-manager']}><AdminWorkspace /></ProtectedRoute> },
      { path: "store-manager/dashboard", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="dashboard" /></ProtectedRoute> },
      { path: "store-manager/products", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="products" /></ProtectedRoute> },
      { path: "store-manager/profile", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="profile" /></ProtectedRoute> },
      { path: "store-manager/orders", element: <ProtectedRoute roles={['store-manager']}><Navigate to="/admin/orders" replace /></ProtectedRoute> },
      { path: "store-manager/delivery-partners", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="delivery-partners" /></ProtectedRoute> },
      { path: "store-manager/delivery-radius", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="delivery-radius" /></ProtectedRoute> },
      { path: "store-manager/delivery-settings", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="delivery-settings" /></ProtectedRoute> },
      { path: "store-manager/change-password", element: <ProtectedRoute roles={['store-manager']}><StoreManagerPortal page="change-password" /></ProtectedRoute> },
      { path: "delivery", element: <ProtectedRoute roles={['delivery-partner']}><DeliveryWorkspace section="dashboard" /></ProtectedRoute> },
      { path: "delivery/orders", element: <ProtectedRoute roles={['delivery-partner']}><DeliveryWorkspace section="orders" /></ProtectedRoute> },
      { path: "delivery/history", element: <ProtectedRoute roles={['delivery-partner']}><DeliveryWorkspace section="history" /></ProtectedRoute> },
      { path: "delivery/navigation", element: <ProtectedRoute roles={['delivery-partner']}><DeliveryNavigationPage /></ProtectedRoute> },
      { path: "unauthorized", element: <StatusPage title="Access denied" message="Your account does not have permission to open this area." /> },
      { path: "*", element: <StatusPage title="Page not found" message="The page you requested does not exist." /> }
    ],
  },
]);

export default router;
