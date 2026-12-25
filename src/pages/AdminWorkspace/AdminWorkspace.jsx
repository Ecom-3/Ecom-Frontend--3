import { storeManagerNavItems } from '../../config/storeManagerNavigation';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Autocomplete, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputBase, InputLabel, MenuItem, Select, TextField, Tooltip, Typography } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleAltOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import StarOutlineIcon from '@mui/icons-material/StarOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppContext } from '../../context/AppContext';
import { collectionStore, notificationStore, orderStore, staffProfileStore, subscribeToLocalData } from '../../services/localDataService';
import { createBanner, createCategory, createCoupon, createImage, createLocation, createLocationProduct, createProduct, createStore, createStoreDeliveryZone, createStoreProduct, createVariant, deleteBanner, deleteCategory, deleteCoupon, deleteImage, deleteLocation, deleteLocationProduct, deleteProduct, deleteStore, deleteStoreDeliveryZone, deleteStoreProduct, deleteVariant, getBanners, getCategories, getCoupons, getLocations, getLocationProducts, getProductImages, getProducts, getProductVariants, getStoreDeliveryZones, getStores, getStoreProducts, setBannerStatus, setCouponStatus, setLocationProductAvailability, updateBanner, updateCategory, updateCoupon, updateImage, updateLocation, updateLocationProduct, updateProduct, updateStore, updateStoreDeliveryZone, updateStoreProduct, updateVariant } from '../../services/catalogApi';
import { adaptStoreProductList, adaptLocation, adaptLocationList } from '../../services/catalogAdapter';
import { createInventory, findInventoryForItem, getAllInventories, getInventories, getInventory, increaseStock, decreaseStock, reserveStock, releaseStock, updateInventory } from '../../services/inventoryApi';
import { adaptInventory, adaptInventoryList, toInventoryCreatePayload, toInventoryUpdatePayload, toStockOperationPayload } from '../../services/inventoryAdapter';
import { filterInventoryRecords, paginateInventoryRecords } from '../../utils/inventoryList.js';
import AdminInventoryPage from './AdminInventoryPage.jsx';
import AdminDashboardPage from './AdminDashboardPage.jsx';
import AdminLocationsPage from './AdminLocationsPage.jsx';
import AdminUsersPage from './AdminUsersPage.jsx';
import AdminCustomerDetails from './AdminCustomerDetails.jsx';
import AdminStoresPage from './AdminStoresPage.jsx';
import AdminProductsPage from './AdminProductsPage.jsx';
import AdminCategoriesPage from './AdminCategoriesPage.jsx';
import AdminBannersPage from './AdminBannersPage.jsx';
import AdminOrdersPage from './AdminOrdersPage.jsx';
import { orgAccessService } from '../../services/orgAccessService';
import { getAllCustomers, getCustomerAddresses, getCustomerTotal } from '../../services/adminCustomerApi.js';
import { getAuditLogs } from '../../services/adminAuditApi.js';
import { formatAdminOrderDetailValue } from './adminOrderDetail.js';
import { notificationDetailFields } from './notificationDetails.js';
import { validateStaffPasswordChange } from '../../utils/staffPasswordValidation.js';
import { isValidIndianMobile } from '../../utils/phoneValidation.js';
import { applyStatusFilterChange } from './adminWorkspaceFilters.js';
import { staffUsernameFrom } from './staffAccountForm.js';
import { ORDER_STATUSES, cancelOrder, getOrder, getOrderItems, getOrders, normalizeOrder, updateOrderStatus } from '../../services/orderApi';
import { runOrderServiceWorkflow } from '../../services/orderServiceWorkflow';
import { workflowActionForOrderStatus } from '../../services/orderWorkflowRouting.js';
import { getFulfillmentByOrderId, getShipmentByOrderId, getTrackingEvents } from '../../services/fulfillmentApi';
import { createNotificationBroadcast, getAllNotificationHistory, getNotificationsByOrder } from '../../services/notificationApi';
import { getAdminCustomerReviews } from '../../services/reviewApi.js';
import { getAdminPayments, recordManualPendingPayment } from '../../services/paymentApi';
import { openStreetMapEmbedUrl } from '../../services/openStreetMapService';
import { DELIVERY_MODE_OPTIONS, GLOBAL_STORE_LISTING, isGlobalStore } from '../../utils/storeDelivery';
import { bannerImageFor, categoryImageFor, productImageFor } from '../../services/categoryImages';
import logo from '../../assets/images/logo-128.webp';
import BrandLoader from '../../components/BrandLoader/BrandLoader';
import SafeProductImage from '../../components/SafeProductImage/SafeProductImage';
import LocationMapPicker from '../../components/LocationMapPicker/LocationMapPicker';
import PasswordField from '../../components/PasswordField.jsx';
import { normalizeImageUrl, isValidImageUrl } from '../../utils/imageUrl.js';
import AdminReports from './AdminReports';
import { loadReportOrders, loadStoreManagerReportOrders, orderTotal } from './adminReportData.js';
import GlobalStoreAssignment from './GlobalStoreAssignment';
import DeliveryPartnerAssignment from './DeliveryPartnerAssignment';
import AdminDeliveryPartners from './AdminDeliveryPartners.jsx';
import { orderAssignmentPath } from '../../utils/orderAssignmentRoute.js';
import { toCouponPayload } from './adminCoupon.js';
import { toBannerPayload } from './adminBanner.js';
import { productImageForForm } from './adminProductData.js';
import { canAccessModule, MANAGEABLE_ROLES, ROLE_LABELS, scopeRecords, STAFF_FORM_ROLES } from '../../config/accessControl';
import AdminReviewsPanel from './AdminReviewsPanel';
import './AdminWorkspace.css';
import './AdminWorkspaceFinish.css';
import './AdminFormFixes.css';
import { adminLocationLookupOptions } from './adminLocationOptions.js';

const modules = ['dashboard','locations','users','categories','stores','products','banners','inventory','orders','payments','delivery','notifications','customers','reviews','coupons','reports','security','audit-logs'];
const AdminImagePreview = ({ src, alt }) => {
  const [fallback, setFallback] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  if (!src) return null;
  let fallbackSrc = '';
  try {
    const url = new URL(src, window.location.origin);
    if (['drive.google.com', 'www.drive.google.com'].includes(url.hostname) && url.pathname === '/thumbnail') {
      url.pathname = '/uc';
      url.searchParams.set('export', 'view');
      fallbackSrc = url.href;
    }
  } catch { /* The URL validator reports malformed links elsewhere. */ }
  if (unavailable) return <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Could not load this preview. Check that the Drive file allows viewer access, or confirm the link points to an image. You can still save the URL.</Typography>;
  return <img src={fallback ? fallbackSrc : src} alt={alt} onError={() => { if (!fallback && fallbackSrc) setFallback(true); else setUnavailable(true); }} style={{ width: 120, height: 80, objectFit: 'cover', display: 'block', marginTop: 8, borderRadius: 6 }} />;
};
const normalizeBannerTargetUrl = (value) => {
  const target = String(value || '').trim().replace(/[\\/\s]+$/, '');
  if (!target) return '';
  if (/^https?:\/\//i.test(target)) {
    try {
      const parsed = new URL(target);
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.toString() : '';
    } catch { return ''; }
  }
  return `/${target.replace(/^\/+/, '')}`;
};
const isValidBannerTargetUrl = (value) => {
  const target = normalizeBannerTargetUrl(value);
  return !target || target.startsWith('/') || /^https?:\/\//i.test(target);
};
const titles = Object.fromEntries(modules.map((name) => [name, name.split('-').map((word) => word[0].toUpperCase()+word.slice(1)).join(' ')]));
const navIcons = { dashboard:<DashboardOutlinedIcon/>,locations:<LocationOnOutlinedIcon/>,users:<PeopleOutlineIcon/>,categories:<CategoryOutlinedIcon/>,stores:<StorefrontOutlinedIcon/>,products:<Inventory2OutlinedIcon/>,banners:<ImageOutlinedIcon/>,inventory:<Inventory2OutlinedIcon/>,orders:<ShoppingBagOutlinedIcon/>,payments:<AccountBalanceWalletOutlinedIcon/>,delivery:<LocalShippingOutlinedIcon/>,notifications:<NotificationsNoneOutlinedIcon/>,customers:<PeopleOutlineIcon/>,reviews:<StarOutlineIcon/>,coupons:<LocalOfferOutlinedIcon/>,reports:<AssessmentOutlinedIcon/>,cms:<DescriptionOutlinedIcon/>,security:<SecurityOutlinedIcon/>,'audit-logs':<HistoryOutlinedIcon/>,settings:<SettingsOutlinedIcon/> };
const navGroups = [['Main',['dashboard']],['Management',['locations','users','stores','products','categories','banners','inventory']],['Orders & Payments',['orders','payments','delivery']],['Customer',['customers','reviews','coupons','notifications']],['Analytics',['reports']],['System',['security','audit-logs']]];
const schemas = {
  locations: [['name','Location name','text',true],['address','Address','textarea',true],['city','City','text',true],['state','State'],['pincode','Pincode'],['mapPicker','Location map','locationMap'],['phone','Contact number','text',true],['email','Email','email',true],['status','Status','select',true,['Active','Inactive']]],
  users: [['name','Name','text',true],['username','Login username','text'],['email','Email','email',true],['mobile','Mobile','text',true],['role','Role','select',true,['global-admin','location-admin','store-manager']],['location','Location','lookup'],['store','Store','lookup'],['storeName','New store name','text'],['storeLocation','New store location','osmLocation'],['storeAddress','New store address','textarea'],['password','Password','password',true],['status','Status','select',true,['Active','Blocked']]],
  categories: [['name','Category name','text',true],['description','Description','textarea'],['thumbnailUrl','Thumbnail image URL','image'],['status','Status','select',true,['Active','Inactive']]],
  payments: [['orderId','Order ID','text',true],['customerId','Customer ID','text',true],['amount','Amount','number',true],['currency','Currency','text',true],['paymentMethod','Payment method','select',true,['DEMO_CARD','DEMO_UPI','DEMO_COD']]],
  stores: [['name','Store name','text',true],['storeCode','Store code','text'],['description','Store description','textarea'],['adminName','Store manager name','text'],['location','Assign under location','lookup',true],['storeLocation','Verify location on map','osmLocation'],['address','Address','textarea'],['doorNumber','Door number','text'],['streetName','Street / road name','text'],['area','Area','text'],['landmark','Landmark','text'],['city','City','text'],['district','District','text'],['state','State','text'],['pincode','Pincode','text'],['phone','Store mobile number','text',true],['alternatePhone','Alternate mobile number','text'],['email','Store email','email',true],['gstNumber','GST number','text'],['storeRating','Store rating','number'],['logoUrl','Store logo/image URL','image'],['delivery','Delivery available','select',false,['Yes','No']],['pickup','Pickup available','select',false,['Yes','No']],['status','Store status','select',true,['Active','Inactive','Temporarily Closed']],['currentPassword','Current password','password'],['newPassword','New password','password']],
  // Subcategory is intentionally omitted from the shared product form for every admin role.
  products: [['name','Product name','text',true],['sku','Master SKU','text',true],['category','Category','lookup',true],['description','Description','textarea',true],['brand','Brand','suggest'],['ingredients','Nutrition','textarea'],['specifications','Specifications','textarea'],['pack','Pack','suggest'],['type','Type','suggest'],['shelfLife','Shelf life','suggest'],['tags','Tags','suggest'],['highlights','Highlights','textarea'],['aboutSource','About the Source','textarea'],['variants','Variants (one per line: Label | SKU | Price)','textarea'],['price','Default price','number',true],['image','Main image URL','image'],['featured','Featured product','select',false,['Yes','No']],['special','Special product','select',false,['Yes','No']],['newArrival','New arrival','select',false,['Yes','No']],['bestSeller','Best seller','select',false,['Yes','No']],['status','Status','select',true,['Active','Inactive','Draft']]],
  banners: [['name','Banner title','text',true],['description','Description','textarea'],['image','Desktop image','image',true],['mobileImage','Mobile image','image'],['startDate','Start date','date'],['endDate','End date','date'],['location','Location','lookup'],['store','Store','lookup'],['sortOrder','Sort order','number'],['targetUrl','Target URL','url'],['status','Status','select',true,['Active','Scheduled','Inactive']]],
  inventory: [['productId','Product ID','lookup',true],['variantId','Variant ID','select',false,[]],['storeId','Store','select',true,[]],['availableQuantity','Current stock','number',true],['reservedQuantity','Reserved stock','number'],['reorderLevel','Low-stock threshold','number'],['status','Availability','select',true,['ACTIVE','INACTIVE','OUT_OF_STOCK']]],
  delivery: [['name','Partner name','text',true],['phone','Mobile number','text',true],['email','Email','email'],['vehicleNumber','Vehicle number','text',true],['vehicleType','Vehicle type','select',true,['Bike','Scooter','Electric Bike','Van']],['address','Full address','textarea',true],['location','Location','text',true],['emergencyContact','Emergency contact'],['licenseNumber','Driving licence number'],['password','Temporary password','password',true],['status','Status','select',true,['Active','Inactive','On Delivery']]],
  notifications: [['name','Title','text',true],['message','Message','textarea',true],['recipientGroups','Whom to send','notificationAudienceSelect',true],['schedule','Schedule','datetime-local']],
  customers: [['name','Name','text',true],['phone','Mobile','text',true],['email','Email','email'],['location','Location'],['spending','Total spending','number'],['notes','Customer notes','textarea'],['status','Status','select',true,['Active','Blocked']]],
  reviews: [['name','Customer','text',true],['product','Product','text',true],['text','Review','textarea',true],['rating','Rating (1-5)','number',true],['location','Location'],['status','Approval status','select',true,['Pending','Approved','Rejected']],['reply','Admin reply','textarea'],['image','Primary review image','image'],['images','Review images','images']],
  coupons: [['name','Coupon code','text',true],['couponName','Coupon name','text',true],['description','Description','textarea'],['discountType','Discount type','select',true,['Percentage','Fixed']],['discount','Discount value','number',true],['minimumOrder','Minimum order','number'],['maximumDiscount','Maximum discount','number'],['startDate','Start date','date',true],['expiry','Expiry date','date',true],['usageLimit','Usage limit','number',true],['perUserLimit','Per-user limit','number'],['location','Location','lookup'],['store','Store','lookup'],['product','Product','lookup'],['category','Category','lookup'],['eligibility','Customer eligibility','select',true,['All customers','New customers','Returning customers','VIP customers','First order only','Selected customers']],['status','Status','select',true,['Active','Inactive']]],
  cms: [['name','Page','select',true,['About Us','Privacy Policy','Terms & Conditions','Contact Us','FAQ','Support']],['content','Content','textarea',true],['status','Status','select',true,['Published','Draft']]],
  security: [['name','Setting name','text',true],['description','Description','textarea'],['type','Type','select',true,['RBAC','2FA','Session','IP Restriction']],['value','Value'],['status','Status','select',true,['Enabled','Disabled']]],
  settings: [['name','Setting name','text',true],['description','Description','textarea'],['value','Value','text',true],['status','Status','select',true,['Enabled','Disabled']]],
  'audit-logs': [],
};

schemas.coupons.splice(2,0,['scope','Coupon scope','select',true,['Global','Location','Store']]);
schemas.banners.splice(2,0,['scope','Banner scope','select',true,['Global','Location','Store']]);
schemas.banners=schemas.banners.filter(([key])=>!['scope','location','store'].includes(key));
const baseBannerSchema=[...schemas.banners];
const fullCouponSchema=[...schemas.coupons];
const baseDeliverySchema=[...schemas.delivery];
const storeManagerDeliverySchema = [
  ['minRadiusKm','Minimum distance KM','number',true],
  ['maxRadiusKm','Maximum distance KM','number',true],
  ['estimatedDeliveryMin','Min delivery minutes','number'],
  ['estimatedDeliveryMax','Max delivery minutes','number'],
  ['deliveryCharge','Delivery charge','number',true],
  ['freeDeliveryAbove','Free delivery above','number'],
  ['minimumOrder','Minimum order value','number'],
  ['methods','Delivery methods','checks',true,DELIVERY_MODE_OPTIONS],
  ['status','Status','select',true,['Active','Inactive']],
  ['radiusMap','Radius map','radiusMap'],
];

const slugify = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTIFICATION_RECIPIENT_GROUPS = [
  { id: 'ALL_CUSTOMERS', name: 'All customers' },
  { id: 'ORDER_CONFIRMED', name: 'Confirmed orders' },
  { id: 'ORDER_CANCELLED', name: 'Cancelled orders' },
  { id: 'ORDER_DELIVERED', name: 'Delivered orders' },
];
const groupNotificationCampaigns = (notifications) => {
  const rows = [];
  const campaigns = [];
  for (const notification of notifications || []) {
    if (notification.notificationType !== 'PROMOTION' || notification.orderId) {
      rows.push(notification);
      continue;
    }
    const createdAt = Date.parse(notification.createdAt || '');
    const campaign = campaigns.find((candidate) => candidate.subject === notification.subject
      && candidate.message === notification.message
      && candidate.scheduledAt === (notification.scheduledAt || '')
      && Number.isFinite(createdAt)
      && Math.abs(candidate.firstCreatedAt - createdAt) <= 15000);
    if (campaign) campaign.notifications.push(notification);
    else campaigns.push({ subject: notification.subject, message: notification.message,
      scheduledAt: notification.scheduledAt || '', firstCreatedAt: createdAt,
      notifications: [notification] });
  }
  for (const campaign of campaigns) {
    const first = campaign.notifications[0];
    const customers = new Set(campaign.notifications.map((item) => item.customerId).filter(Boolean));
    const failed = campaign.notifications.filter((item) => item.status === 'FAILED').length;
    const pending = campaign.notifications.filter((item) => item.status === 'PENDING').length;
    const channels = [...new Set(campaign.notifications.map((item) => item.channel).filter(Boolean))];
    rows.push({ ...first, name: campaign.subject || 'Customer notification',
      title: campaign.subject || 'Customer notification',
      recipient: null, recipientAddress: null, email: null, phone: null,
      channel: channels.map((channel) => channel.toLowerCase()).join(' + ') || 'broadcast',
      type: `${customers.size || campaign.notifications.length} customers · ${channels.length > 1 ? 'app and email' : (channels[0] || 'notification').toLowerCase()}`,
      status: failed ? 'FAILED' : pending ? 'PENDING' : 'SENT',
      recipientCount: customers.size || campaign.notifications.length,
      deliverySummary: `${campaign.notifications.length} delivery records · ${failed} failed · ${pending} pending` });
  }
  return rows.sort((left, right) => Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0));
};
const storeIdFromName = (name) => `store-${slugify(name) || Date.now()}`;
const adminCategory = (item) => ({ ...item, image:item.thumbnailUrl || item.image || item.imageUrl || categoryImageFor(item), status:item.active ? 'Active' : 'Inactive' });
const BANNER_STATUS_FROM_API = { ACTIVE:'Active', SCHEDULED:'Scheduled', INACTIVE:'Inactive' };
const BANNER_SCOPE_FROM_API = { GLOBAL:'Global', LOCATION:'Location', STORE:'Store' };
const adminCoupon = (item) => ({
  ...item,
  _databaseRecord:true,
  name:item.code || item.name || '',
  couponName:item.couponName || item.code || item.name || '',
  discountType:String(item.discountType || 'PERCENTAGE').toUpperCase()==='FIXED'?'Fixed':'Percentage',
  scope:BANNER_SCOPE_FROM_API[String(item.scope || 'GLOBAL').toUpperCase()] || item.scope || 'Global',
  status:String(item.status || (item.active===false?'INACTIVE':'ACTIVE')).toUpperCase()==='INACTIVE'?'Inactive':'Active',
  startDate:item.startDate || '',
  expiry:item.expiry || '',
});
const adminBanner = (item) => ({
  ...item,
  name:item.title || item.name || '',
  image:item.imageUrl || item.image || bannerImageFor(item),
  mobileImage:item.mobileImageUrl || item.mobileImage || item.imageUrl || item.image || bannerImageFor(item),
  startDate:item.startsOn || item.startDate || '',
  endDate:item.endsOn || item.endDate || '',
  sortOrder:item.sortOrder ?? 0,
  targetUrl:item.targetUrl || '',
  scope:BANNER_SCOPE_FROM_API[item.scope] || item.scope || 'Global',
  location:item.locationId || item.location || '',
  store:item.storeId || item.store || '',
  status:BANNER_STATUS_FROM_API[item.status] || item.status || 'Active',
});
const adminProduct = (item) => ({
  ...item,
  category:item.categoryName,
  status:item.ownerLocation&&item.locationAvailable!=null?(item.locationAvailable?'Active':'Inactive'):item.status === 'ACTIVE' ? 'Active' : item.status === 'INACTIVE' ? 'Inactive' : 'Draft',
  featured:(item.featured ?? item.is_featured) ? 'Yes' : 'No',
  special:(item.special ?? item.is_special) ? 'Yes' : 'No',
  newArrival:(item.newArrival ?? item.new_arrival) ? 'Yes' : 'No',
  bestSeller:(item.bestSeller ?? item.best_seller) ? 'Yes' : 'No',
  price:item.variants?.[0]?.price ?? 0,
  variants:(item.variants || []).map((variant) => `${variant.name} | ${variant.sku} | ${variant.price}`).join('\n'),
  _variantSnapshot:(item.variants || []).map(({id,name,sku})=>({id,name,sku})),
  image:productImageForForm(item),
});
const looksLikeGlobalStoreRef = (value) => /india[\s-]?wide|global[\s-]?store/i.test(String(value || ''));
const adminOrder = (order, stores = []) => {
  const store = stores.find((item)=>item.id === order.storeId || item.name === order.storeId);
  // An order that belongs to a physical store is owned by that store's manager, even when the
  // customer picked long-distance (5-7 day / "global") delivery. Only orders for the India-wide
  // Global Store are managed by the global admin.
  const globalOrder = store
    ? isGlobalStore(store)
    : order.fulfillmentType === 'global'
      || String(order.deliveryMethod || '').toLowerCase() === 'global'
      || looksLikeGlobalStoreRef(order.storeId);
  return {
    ...order,
    fulfillmentType: globalOrder ? 'global' : (order.fulfillmentType === 'global' ? 'nearby' : order.fulfillmentType),
    globalApproval: globalOrder ? order.globalApproval || 'Pending' : order.globalApproval || 'Not Required',
    deliveryLabel: globalOrder ? order.deliveryLabel || '7-10 days delivery' : order.deliveryLabel,
    estimatedDelivery: globalOrder ? order.estimatedDelivery || '7-10 days' : order.estimatedDelivery,
    store:store?.name || order.store || order.storeId,
    sourceStore:store?.name || order.sourceStore || order.storeId,
    location:store?.location || order.location || '',
    sourceLocation:store?.location || order.sourceLocation || '',
  };
};
const sameText = (left, right) => String(left || '').trim().toLowerCase() === String(right || '').trim().toLowerCase();
// Trust the fulfilment type resolved by adminOrder(): a bare deliveryMethod of "global" on a
// physical-store order does not make it a global-admin order.
const isGlobalOrder = (order = {}) => order.fulfillmentType === 'global';
const ORDER_STATUS_FLOW = ['CREATED', 'CONFIRMED', 'ASSIGNED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const getOrderStatus = (order = {}) => String(order.status || '').toUpperCase();
const refreshBackendRecord = async (record, stores = []) => UUID_PATTERN.test(record?.id) ? fetchBackendOrder(record.id, stores) : record;
const updateBackendOrderStatusSafely = async (orderId, targetStatus, currentStatus) => {
  if (targetStatus === 'CANCELLED') return cancelOrder(orderId);
  const latest = await getOrder(orderId).catch(() => null);
  const fromStatus = latest?.status || currentStatus;
  if (fromStatus === targetStatus) return latest;
  const fromIndex = ORDER_STATUS_FLOW.indexOf(fromStatus);
  const targetIndex = ORDER_STATUS_FLOW.indexOf(targetStatus);
  if (fromIndex === -1 || targetIndex === -1 || targetIndex < fromIndex) {
    throw new Error(`Invalid order status transition from ${fromStatus} to ${targetStatus}`);
  }
  let updated = latest;
  for (const nextStatus of ORDER_STATUS_FLOW.slice(fromIndex + 1, targetIndex + 1)) {
    updated = await updateOrderStatus(orderId, nextStatus);
  }
  return updated;
};
const orderBelongsToStore = (order, storeId, storeName) =>
  sameText(order.storeId, storeId)
  || sameText(order.sourceStoreId, storeId)
  || sameText(order.assignedStoreId, storeId)
  || sameText(order.store, storeName)
  || sameText(order.sourceStore, storeName)
  || (order.items || []).some((item) =>
    sameText(item.storeId, storeId)
    || sameText(item.sourceStoreId, storeId)
    || sameText(item.store, storeName)
    || sameText(item.sourceStore, storeName)
  );
const fetchBackendOrder = async (orderId, stores = []) => {
  const [orderResponse, itemsResponse] = await Promise.all([getOrder(orderId), getOrderItems(orderId).catch(() => null)]);
  const items = Array.isArray(itemsResponse) ? itemsResponse : itemsResponse?.items;
  const order = adminOrder(normalizeOrder(items ? { ...orderResponse, items } : orderResponse), stores);
  const [fulfillment, shipment, notificationPayload] = await Promise.all([
    getFulfillmentByOrderId(orderId).catch(() => null),
    getShipmentByOrderId(orderId).catch(() => null),
    getNotificationsByOrder(orderId).catch(() => null),
  ]);
  const trackingEvents = shipment?.id ? await getTrackingEvents(shipment.id).catch(() => []) : [];
  const notifications = Array.isArray(notificationPayload)
    ? notificationPayload
    : notificationPayload?.content || notificationPayload?.items || [];
  const trackingHistory = trackingEvents.map((event) =>
    [event.status, event.location, event.description, event.eventTime].filter(Boolean).join(' | '));
  const notificationHistory = notifications.map((notification) =>
    [notification.notificationType, notification.status, notification.subject, notification.createdAt].filter(Boolean).join(' | '));
  return { ...order, fulfillment, shipment, deliveryPartnerId:shipment?.deliveryPartnerId || '', deliveryPartner:shipment?.deliveryPartnerId ? {id:shipment.deliveryPartnerId,name:shipment.deliveryPartnerName,vehicleNumber:shipment.deliveryPartnerVehicleNumber} : null, trackingHistory, notificationHistory };
};
// eslint-disable-next-line no-unused-vars
const OrderOperationsSummary = ({ order }) => (
  <Box sx={{ gridColumn: '1 / -1', display: 'grid', gap: 1.25, mb: 1 }}>
    <Typography variant="h6">Service status</Typography>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1 }}>
      <Box sx={{ border: '1px solid #dfe8e3', p: 1.25, borderRadius: 1 }}><Typography variant="caption">Order Service</Typography><Typography fontWeight={700}>{order.status}</Typography></Box>
      <Box sx={{ border: '1px solid #dfe8e3', p: 1.25, borderRadius: 1 }}><Typography variant="caption">Fulfillment Service</Typography><Typography fontWeight={700}>{order.fulfillment?.status || 'Not created'}</Typography></Box>
      <Box sx={{ border: '1px solid #dfe8e3', p: 1.25, borderRadius: 1 }}><Typography variant="caption">Shipment</Typography><Typography fontWeight={700}>{order.shipment?.status || 'Not created'}</Typography></Box>
    </Box>
    <Typography variant="body2" color="text.secondary">
      Tracking events: {order.trackingEvents?.length || 0} | Notifications in DB: {order.notifications?.length || 0}
    </Typography>
  </Box>
);
const variantRows = (value, fallbackSku, fallbackPrice) => {
  const rows=String(value || '').split(/\r?\n/).map((line)=>line.trim()).filter(Boolean).map((line)=>{const [name,sku,price]=line.split('|').map((part)=>part.trim());return { name:name || 'Default',sku:sku || fallbackSku,price:Number(price || fallbackPrice),compareAtPrice:Number(price || fallbackPrice),attributes:JSON.stringify({ label:name || 'Default' }),active:true };});
  return rows.length ? rows : [{ name:'Default',sku:fallbackSku,price:Number(fallbackPrice),compareAtPrice:Number(fallbackPrice),attributes:JSON.stringify({ label:'Default' }),active:true }];
};
const inventoryFormRecord = (record) => ({
  ...record,
  productId: record.productId ?? null,
  variantId: record.variantId ?? null,
  storeId: record.storeId ?? null,
  availableQuantity: record.availableQuantity ?? record.stock ?? 0,
  reservedQuantity: record.reservedQuantity ?? record.reserved ?? 0,
  reorderLevel: record.reorderLevel ?? record.lowStockAt ?? 0,
  status: record.status || 'ACTIVE',
});

const AdminWorkspace = () => {
  const navigate = useNavigate(); const location = useLocation(); const { user, setUser, logout, catalogCategories, catalogProducts, catalogStoreProducts, catalogLoading, catalogStores: backendStores, updateCatalogStore, removeCatalogStore, loadCatalog } = useContext(AppContext);
  // Role-specific form descriptors are refreshed for the currently authenticated portal.
  schemas.banners=user?.role==='location-admin'?[...baseBannerSchema,['targetStore','Specific store (optional)','lookup']]:baseBannerSchema;
  // Location Admin store targeting is constrained to the assigned location by the API.
  schemas.coupons=user?.role==='location-admin'
    ? [...fullCouponSchema.filter(([key])=>!['scope','location','store'].includes(key)),['targetStore','Target store (optional)','lookup']]
    : user?.role==='store-manager'
      ? fullCouponSchema.filter(([key])=>!['scope','location','store'].includes(key))
    : fullCouponSchema;
  schemas.delivery=user?.role==='store-manager'?storeManagerDeliverySchema:baseDeliverySchema;
  const pathModule = location.pathname.split('/')[2] || 'dashboard';
  const active = modules.includes(pathModule) ? pathModule : 'dashboard';
  const visibleModules = modules.filter((name) => canAccessModule(user?.role,name));
  const canViewCustomerMetrics = canAccessModule(user?.role, 'customers');
  const [records,setRecords] = useState([]); const [query,setQuery] = useState(''); const [statusFilter,setStatusFilter] = useState('All'); const [sort,setSort] = useState('newest'); const [page,setPage] = useState(1);
  const [categoryCountProducts,setCategoryCountProducts] = useState(null);
  const [adminLocationOptions,setAdminLocationOptions] = useState(() => collectionStore.list('locations'));
  const [notificationCustomers,setNotificationCustomers] = useState([]);
  const [notificationCustomersLoading,setNotificationCustomersLoading] = useState(false);
  const [dialog,setDialog] = useState(null); const [form,setForm] = useState({}); const [errors,setErrors] = useState({}); const [message,setMessage] = useState(''); const [saving,setSaving] = useState(false); const [stockBusy,setStockBusy] = useState(''); const [confirm,setConfirm] = useState(null); const [passwordResetTarget,setPasswordResetTarget] = useState(null); const [resetPassword,setResetPassword] = useState(''); const [resetPasswordConfirm,setResetPasswordConfirm] = useState(''); const [passwordResetError,setPasswordResetError] = useState('');
  const [collapsed,setCollapsed] = useState(false); const [loading,setLoading] = useState(true); const [profileOpen,setProfileOpen] = useState(false); const [profileDialog,setProfileDialog] = useState(false); const [profileForm,setProfileForm] = useState({}); const [profileErrors,setProfileErrors] = useState({});
  const [assignment,setAssignmentState]=useState(null); const [partnerId,setPartnerId]=useState('');
  const [workflowBusy,setWorkflowBusy]=useState('');
  const [inventoryRecords,setInventoryRecords] = useState([]);
  const inventoryLoadSequence = useRef(0);
  const activeLoadSequence = useRef(0);
  const [customerLoadError,setCustomerLoadError] = useState('');
  const [customerDetailOrders,setCustomerDetailOrders] = useState([]);
  const [customerDetailAddresses,setCustomerDetailAddresses] = useState([]);
  const [customerDetailReviews,setCustomerDetailReviews] = useState([]);
  const [customerDetailLoading,setCustomerDetailLoading] = useState(false);
  const [customerDetailError,setCustomerDetailError] = useState('');
  const [customerAddressError,setCustomerAddressError] = useState('');
  const [customerReviewsError,setCustomerReviewsError] = useState('');
  const [reportOrdersError,setReportOrdersError] = useState('');
  const [dashboardOrdersError,setDashboardOrdersError] = useState('');
  const [dashboardLocations,setDashboardLocations] = useState(null);
  const [dashboardMetricsLoaded,setDashboardMetricsLoaded] = useState(false);
  const [dashboardCustomerTotal,setDashboardCustomerTotal] = useState(null);
  const [dashboardCustomerError,setDashboardCustomerError] = useState('');
  const [dashboardInventoryError,setDashboardInventoryError] = useState('');
  const [auditTotalPages,setAuditTotalPages] = useState(0);
  const [orphanInventoryProductCount,setOrphanInventoryProductCount] = useState(0);
  const [productMappings,setProductMappings] = useState([]);
  const [productMappingStoreIds,setProductMappingStoreIds] = useState([]);
  const [productMappingEdits,setProductMappingEdits] = useState({});
  const [productMappingsLoading,setProductMappingsLoading] = useState(false);
  const [productMappingsError,setProductMappingsError] = useState('');
  const [mappingProductId,setMappingProductId] = useState('');
  const [inventoryStoreLinks,setInventoryStoreLinks] = useState([]);
  const [inventoryStoresLoading,setInventoryStoresLoading] = useState(false);
  const [mapFilledStoreFields,setMapFilledStoreFields] = useState({});
  const pageSize=6;
  const storageName=active === 'audit-logs' ? 'audit logs' : active;
  const knownStores = useCallback(() => {
    const stores = new Map(collectionStore.list('stores').map((store) => [store.id, store]));
    backendStores.forEach((store) => stores.set(store.id, store));
    return [...stores.values()];
  }, [backendStores]);
  const inventoryStoreId = useCallback(() => user?.role === 'store-manager' ? user.storeId || knownStores().find((store) => store.name === user.store || store.id === user.store)?.id || null : null, [user, knownStores]);
  const managerStoreId = () => user?.storeId || knownStores().find((store) => store.name === user?.store || store.id === user?.store)?.id || null;
  const loadInventoryRecords = async ({ allPages = false } = {}) => {
    const requestSequence = ++inventoryLoadSequence.current;
    const stores = knownStores();
    const assignedStoreId = inventoryStoreId();
    if (user?.role === 'store-manager' && !assignedStoreId) {
      if (requestSequence === inventoryLoadSequence.current) setInventoryRecords([]);
      return [];
    }
    const params = { ...(assignedStoreId ? { storeId: assignedStoreId } : {}), status: allPages ? undefined : 'ACTIVE', size: 50 };
    const productParams = { size: 200, ...(assignedStoreId ? { storeId: assignedStoreId } : {}) };
    const [payload, productPayload] = await Promise.all([
      allPages ? getAllInventories(params) : getInventories(params),
      getProducts(productParams, { auth: true }),
    ]);
    const productRows = Array.isArray(productPayload) ? productPayload : productPayload?.content || [];
    const mappedProducts = catalogStoreProducts.map((mapping) => mapping.product || {
      id: mapping.productId,
      productId: mapping.productId,
      name: mapping.productName,
    }).filter((product) => product.id || product.productId);
    const products = [...mappedProducts, ...(productRows.length ? productRows : catalogProducts)];
    const adaptedRecords = adaptInventoryList(payload, { stores, products });
    const records = user?.role === 'global-admin'
      ? adaptedRecords
      : scopeRecords(adaptedRecords, user, stores, products);
    let visibleRecords = records;
    if (['location-admin', 'store-manager', 'super-admin', 'global-admin'].includes(user?.role)) {
      const permittedStores = user.role === 'store-manager'
        ? stores.filter((store) => String(store.id) === String(assignedStoreId))
        : user.role === 'location-admin'
          ? stores.filter((store) => sameText(store.location, user.location))
          : stores;
      const permittedStoreIds = new Set(permittedStores.map((store) => String(store.id)));
      const fetchedMappings = ['location-admin', 'store-manager'].includes(user?.role)
        ? (await Promise.all([...permittedStoreIds].map((storeId) => getStoreProducts(storeId).catch(() => [])))).flat()
        : [];
      const mappingByPair = new Map();
      for (const mapping of [...catalogStoreProducts, ...fetchedMappings]) {
        const key = `${mapping.productId}::${mapping.storeId}`;
        mappingByPair.set(key, mapping);
      }
      const scopedMappings = [...mappingByPair.values()].filter((mapping) => permittedStoreIds.has(String(mapping.storeId)));
      const productById = new Map();
      for (const product of [...catalogProducts, ...products]) {
        if (product.globalProduct === true || product.fulfillmentType === 'global' || product.deliveryMethod === 'global') continue;
        [product.id, product.productId].filter(Boolean).forEach((id) => productById.set(String(id), product));
      }
      const existingPairs = new Set(records.map((record) => `${record.productId}::${record.storeId}`));
      const missingRecords = [];
      for (const mapping of scopedMappings) {
        const storeId = String(mapping.storeId || '');
        const productId = String(mapping.productId || '');
        if (!storeId || !productId) continue;
        const product = productById.get(productId) || { id: productId, productId, name: mapping.productName || 'Catalog product' };
        const key = `${productId}::${storeId}`;
        if (existingPairs.has(key)) continue;
        const store = permittedStores.find((item) => String(item.id) === storeId);
        if (!store) continue;
        missingRecords.push({
          id: null, productId, variantId: null, storeId, availableQuantity: 0, reservedQuantity: 0, reorderLevel: 0,
          status: 'ACTIVE', createdAt: null, updatedAt: null, name: product.name || product.title || mapping.productName || 'Catalog product',
          productImage: product.image || product.images?.find((image) => image.primaryImage || image.isPrimary)?.url || product.images?.[0]?.url || '',
          category: product.categoryName || product.category?.name || product.category || '', sku: product.sku || 'Product-level',
          store: store.name, location: store.location, stock: 0, reserved: 0, lowStockAt: 0, available: 'Out of stock', needsInventory: true,
        });
        existingPairs.add(key);
      }
      visibleRecords = [...records, ...missingRecords];
    }
    if (requestSequence === inventoryLoadSequence.current) setInventoryRecords(visibleRecords);
    return visibleRecords;
  };
  const load = async (requestSequence = ++activeLoadSequence.current) => {
    const setLoadedRecords = (nextRecords) => { if (requestSequence === activeLoadSequence.current) setRecords(nextRecords); };
    if (user && !canAccessModule(user.role, active)) {
      setLoadedRecords([]);
      setMessage('You do not have access to this section.');
      setLoading(false);
      return;
    }
    if(active==='reviews') { setLoadedRecords([]); setMessage(''); setLoading(false); return; }
    if(active==='customers'){
      setLoadedRecords([]);
      setCustomerLoadError('');
      setMessage('');
      setLoading(true);
      try {
        const [customers, orderRows] = await Promise.all([getAllCustomers(), getOrders().catch(() => null)]);
        const orderCounts = new Map();
        if (Array.isArray(orderRows)) orderRows.forEach((order) => { const customerId = order.customerId || order.customer?.id; if (customerId != null) orderCounts.set(String(customerId), (orderCounts.get(String(customerId)) || 0) + 1); });
        setLoadedRecords(customers.map((customer)=>({id:customer.id,name:customer.name,username:customer.username,phone:customer.phone,email:customer.email,createdAt:customer.createdAt,orderCount:Array.isArray(orderRows)?(orderCounts.get(String(customer.id))||0):null})));
      } catch(error) {
        setCustomerLoadError(error.message || 'Unable to load customers.');
        throw error;
      } finally { setLoading(false); }
      return;
    }
    if(active==='audit-logs'){
      setLoadedRecords([]); setMessage(''); setLoading(true);
      try {
        const result=await getAuditLogs({page:page-1,size:pageSize,actor:query,action:statusFilter==='All'?'':statusFilter,sortBy:sort==='name'?'actor':'createdAt',direction:sort==='oldest'?'asc':'desc'});
        if(!Array.isArray(result?.content)||!Number.isInteger(Number(result.totalPages))) throw new Error('Audit service returned an invalid paginated response.');
        setLoadedRecords(result.content); setAuditTotalPages(Number(result.totalPages));
      } finally { setLoading(false); }
      return;
    }
    if(active==='users'){
      setLoadedRecords([]);
      const response=await orgAccessService.listUsers();
      const staffList=Array.isArray(response)?response:response?.content||response?.items||response?.data||[];
      if(!Array.isArray(staffList)) throw new Error('Org Access returned an invalid staff list. Refresh the page or check the Org Access service response.');
      const staffRoles=new Set(['global-admin','location-admin','store-manager','delivery-partner']);
      const users=staffList.map((staff)=>{
        const backendId=staff.id??staff.userId??staff.backendUserId??staff.orgAccessUserId;
        const role=String(staff.role||'').toLowerCase().replace(/_/g,'-');
        return {...staff,id:backendId,orgAccessUserId:backendId,role,name:staff.name||staff.displayName||'',mobile:staff.mobile||staff.phone||'',status:staff.status||'Active'};
      }).filter((staff)=>/^\d+$/.test(String(staff.orgAccessUserId||''))
        && staffRoles.has(staff.role)
        && Boolean(String(staff.username||staff.email||staff.mobile||'').trim()));
      setLoadedRecords(scopeRecords(users,user,knownStores(),collectionStore.list('products')));
      if(users.length<staffList.length)setMessage(`${staffList.length-users.length} invalid or non-staff records were excluded. Refresh the list and check that the Org Access service is returning staff accounts.`);
      return;
    }
    if(active==='categories'){
      const [categoryPayload, productPayload] = await Promise.all([
        getCategories(),
        user?.role === 'location-admin' ? getLocationProducts({size:500}) : getProducts({size:500}),
      ]);
      const categories = (categoryPayload || []).map(adminCategory);
      const categoryProducts = (Array.isArray(productPayload) ? productPayload : productPayload?.content || productPayload?.items || []).map(adminProduct);
      setCategoryCountProducts(categoryProducts);
      if(user?.role==='location-admin'){
        const locationProducts=(Array.isArray(productPayload)?productPayload:productPayload?.content||[]).filter((product)=>product.globalProduct!==true&&product.fulfillmentType!=='global'&&product.deliveryMethod!=='global');
        const categoryIds=new Set();const categoryNames=new Set();
        for(const product of locationProducts){if(product.categoryId!=null)categoryIds.add(String(product.categoryId));if(product.category?.id!=null)categoryIds.add(String(product.category.id));for(const value of [product.categoryName,product.category?.name,typeof product.category==='string'?product.category:''])if(value)categoryNames.add(String(value).trim().toLowerCase());}
        setLoadedRecords(categories.filter((category)=>categoryIds.has(String(category.id))||categoryNames.has(String(category.name||category.title||'').trim().toLowerCase())));
      } else setLoadedRecords(categories);
      return;
    }
    if(active==='payments'){const payments=await getAdminPayments();setLoadedRecords((payments||[]).map((payment)=>({...payment,name:payment.paymentReference||payment.id,type:`${payment.currency||'INR'} ${Number(payment.amount||0).toFixed(2)} | ${payment.paymentMethod||''}`,status:payment.status||'PENDING'})));return;}
    if(active==='banners'){setLoadedRecords(scopeRecords((await getBanners({all:true}, {auth:true})).map(adminBanner),user,knownStores(),collectionStore.list('products')));return;}
    if(active==='coupons'){
      const databaseCoupons=(await getCoupons()).map(adminCoupon);
      if(user?.role==='store-manager'){setLoadedRecords(databaseCoupons);return;}
      const databaseCodes=new Set(databaseCoupons.map((coupon)=>String(coupon.name).toUpperCase()));
      const legacyCoupons=collectionStore.list('coupons').filter((coupon)=>!databaseCodes.has(String(coupon.name||coupon.code||'').toUpperCase()));
      setLoadedRecords(scopeRecords([...databaseCoupons,...legacyCoupons],user,knownStores(),collectionStore.list('products')));
      return;
    }
    if(active==='products'){
      await loadInventoryRecords({allPages:true});
      setOrphanInventoryProductCount(0);
      if(user?.role==='location-admin'){
        const productRows=((await getLocationProducts({size:200})).content || []).map(adminProduct).filter((product)=>product.globalProduct!==true&&product.fulfillmentType!=='global'&&product.deliveryMethod!=='global');
        setLoadedRecords(productRows);
      }else if(user?.role==='store-manager'){
        const storeId=managerStoreId();
        if(!storeId)throw new Error('No store is assigned to this manager.');
        setLoadedRecords(((await getProducts({size:200,storeId},{auth:true})).content || []).map(adminProduct));
      }else {
        const productRows=((await getProducts({size:200})).content || []).map(adminProduct);
        setLoadedRecords(scopeRecords(productRows,user,knownStores(),collectionStore.list('products')));
        if(['super-admin','global-admin'].includes(user?.role)){
          try {
            const inventoryRows=await getAllInventories({size:200});
            const visibleInventory=scopeRecords(inventoryRows,user,knownStores(),productRows);
            const productIds=new Set(scopeRecords(productRows,user,knownStores(),collectionStore.list('products')).map((product)=>String(product.id||product.productId)));
            setOrphanInventoryProductCount(new Set(visibleInventory.map((row)=>String(row.productId||'')).filter((id)=>id&&!productIds.has(id))).size);
          } catch { setOrphanInventoryProductCount(0); }
        }
      }
      return;
    }
    if(active==='inventory'){setLoadedRecords([]);setMessage('');setLoadedRecords(await loadInventoryRecords({allPages:true}));return;}
    if(active==='delivery'&&user?.role==='store-manager'){const storeId=managerStoreId();if(!storeId){setLoadedRecords([]);setMessage('No store is assigned to this manager.');return;}const zones=await getStoreDeliveryZones(storeId,{auth:true});setLoadedRecords((zones||[]).map((zone)=>({...zone,name:`${zone.minRadiusKm}-${zone.maxRadiusKm} KM`,methods:(zone.methods||[]).filter((method)=>method.enabled).map((method)=>method.deliveryType),status:zone.status||'Active'})));return;}
    if(active==='delivery'){setLoadedRecords([]);return;}
    if(active==='stores'){
      const response=await getStores({},user?.role==='store-manager'?{auth:true}:{});
      const stores=(Array.isArray(response)?response:response?.content||response?.items||[]).filter((store)=>!String(store.id||'').startsWith('location-')).map((store)=>({...store,status:store.status|| (store.active?'Active':'Inactive'),delivery:store.deliveryEnabled?'Yes':'No',pickup:store.pickupEnabled?'Yes':'No',admin:store.adminName||store.admin}));
      const withGlobalStore=user?.role==='super-admin'||user?.role==='global-admin'?stores.some((store)=>String(store.id)===GLOBAL_STORE_LISTING.id)?stores:stores.filter((store)=>!isGlobalStore(store)).concat(GLOBAL_STORE_LISTING):stores;
      setLoadedRecords(scopeRecords(withGlobalStore,user,withGlobalStore,collectionStore.list('products')));
      return;
    }
    if(active==='locations'){setLoadedRecords(adaptLocationList(await getLocations({}, {auth:true})));return;}
    if(active==='dashboard'){
      setLoadedRecords([]); setDashboardLocations(null); setDashboardOrdersError(''); setDashboardMetricsLoaded(false); setDashboardCustomerTotal(null); setDashboardCustomerError(''); setDashboardInventoryError('');
      const stores=knownStores();
      const results=await Promise.allSettled([
        user?.role==='store-manager'
          ? loadStoreManagerReportOrders(getOrders,managerStoreId(),(order)=>adminOrder(normalizeOrder(order),stores))
          : loadReportOrders(getOrders,(order)=>adminOrder(normalizeOrder(order),stores)),
        loadInventoryRecords({allPages:true}),
        canViewCustomerMetrics ? getCustomerTotal() : Promise.resolve(null),
        getLocations({}, {auth:true}).then(adaptLocationList),
      ]);
      if(results[0].status==='fulfilled') setLoadedRecords(scopeRecords(results[0].value,user,stores,collectionStore.list('products')));
      else {
        const error=results[0].reason;
        setDashboardOrdersError(error?.status===403
          ? 'Your session is active, but this account is not authorized to load location order data. Ask an administrator to verify the Order Service location permissions.'
          : error?.status===401
            ? 'Your session has expired. Sign in again to load order data.'
            : error?.message||'Unable to load dashboard orders.');
      }
      if(results[1].status==='rejected') {setDashboardInventoryError(results[1].reason?.message||'Incomplete inventory response.');setMessage(`Inventory metric unavailable: ${results[1].reason?.message||'incomplete inventory response'}`);}
      if(canViewCustomerMetrics) {
        if(results[2].status==='fulfilled') setDashboardCustomerTotal(results[2].value);
        else setDashboardCustomerError(results[2].reason?.message||'Unable to load customer total.');
      }
      if(results[3].status==='fulfilled') setDashboardLocations(results[3].value);
      setDashboardMetricsLoaded(true);
      return;
    }
    if(active==='reports'){
      setDashboardInventoryError('');
      try { await loadInventoryRecords({allPages:true}); }
      catch(error) { setDashboardInventoryError(error.message||'Inventory data is incomplete.'); }
    }
    if(active==='reports'){
      setLoadedRecords([]);
      setReportOrdersError('');
      setDashboardCustomerTotal(null);
      setDashboardCustomerError('');
      setMessage('');
      setLoading(true);
      try {
        const stores = knownStores();
        const [ordersResult, customerResult] = await Promise.allSettled([
          user?.role==='store-manager'
            ? loadStoreManagerReportOrders(getOrders, managerStoreId(), (order)=>adminOrder(normalizeOrder(order), stores))
            : loadReportOrders(getOrders, (order)=>adminOrder(normalizeOrder(order), stores)),
          canViewCustomerMetrics ? getCustomerTotal() : Promise.resolve(null),
        ]);
        if (ordersResult.status === 'rejected') throw ordersResult.reason;
        setLoadedRecords(scopeRecords(ordersResult.value,user,stores,collectionStore.list('products')));
        if (canViewCustomerMetrics) {
          if (customerResult.status === 'fulfilled') setDashboardCustomerTotal(customerResult.value);
          else setDashboardCustomerError(customerResult.reason?.message || 'Unable to load customer total.');
        }
      } catch(error) {
        setReportOrdersError(error.message || 'Unable to load report orders.');
        throw error;
      } finally { setLoading(false); }
      return;
    }
    let source = active === 'orders' ? orderStore.list() : active === 'notifications' ? groupNotificationCampaigns(await getAllNotificationHistory()).map((item)=>{
      const recipient = item.recipient || item.recipientAddress || item.email || item.phone || '';
      const audience = item.audience || item.recipientType || (item.customerId ? 'Customer' : recipient ? 'Recipient' : 'Unavailable');
      const audienceTarget = item.storeName || item.store || item.locationName || item.location || item.customerName || recipient || (item.customerId ? 'Customer' : 'Unavailable');
      return {...item,id:item.id,name:item.subject,title:item.subject,audience,audienceTarget,type:item.notificationType};
    }) : collectionStore.list(storageName);
    if(active==='orders'){
      const stores = knownStores();
      const storeId = managerStoreId();
      const storeName = stores.find((store)=>sameText(store.id, storeId) || sameText(store.name, user?.store))?.name || user?.store || '';
      if(user?.role==='store-manager'&&!storeId)throw new Error('No store is assigned to this manager.');
      try {
        const backendOrders = (await getOrders(user?.role==='store-manager'&&storeId?{storeId}:{})).map((order)=>adminOrder(normalizeOrder(order), stores));
        source = backendOrders;
      } catch (error) {
        setMessage(error.message);
      }
      if (user?.role === 'store-manager') {
        setLoadedRecords(source.filter((order)=>orderBelongsToStore(order, storeId, storeName)));
        return;
      }
    }
    setLoadedRecords(scopeRecords(source,user,knownStores(),collectionStore.list('products')));
  };
  const locationProductDependency=user?.role==='location-admin'&&active==='products'?catalogStoreProducts:null;
  const locationProductLoading=user?.role==='location-admin'&&active==='products'&&catalogLoading;
  const workspaceDataDependency=active==='inventory'?catalogStoreProducts:locationProductDependency;
  const workspaceDataLoading=active==='inventory'?catalogLoading:locationProductLoading;
  useEffect(() => { if(location.pathname.includes('/orders/delivery/')||(active==='inventory'&&catalogLoading)) return undefined; const requestSequence=++activeLoadSequence.current; const start=setTimeout(()=>setLoading(true),0); const timer=setTimeout(() => { load(requestSequence).catch((error)=>setMessage(error.message)).finally(()=>{if(requestSequence===activeLoadSequence.current)setLoading(false);}); setQuery(''); setStatusFilter('All'); setPage(1); setMessage(''); },220); return()=>{clearTimeout(start);clearTimeout(timer);if(requestSequence===activeLoadSequence.current)activeLoadSequence.current++;}; },[active,location.pathname,workspaceDataDependency,workspaceDataLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (active !== 'customers' || dialog !== 'view' || !form.id) return undefined;
    let cancelled = false;
    setCustomerDetailLoading(true);
    setCustomerDetailError(''); setCustomerAddressError(''); setCustomerReviewsError('');
    Promise.allSettled([getOrders(), getCustomerAddresses(form.id), getAdminCustomerReviews(form.id)]).then(([orderResult, addressResult, reviewResult]) => {
      if (cancelled) return;
      if (orderResult.status === 'fulfilled') {
        const customerOrders = (Array.isArray(orderResult.value) ? orderResult.value : []).map(normalizeOrder)
          .filter((order) => String(order.customerId || order.customer?.id || '') === String(form.id))
          .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0));
        setCustomerDetailOrders(customerOrders);
      } else { setCustomerDetailOrders([]); setCustomerDetailError(orderResult.reason?.message || 'Order history is unavailable.'); }
      if (addressResult.status === 'fulfilled') setCustomerDetailAddresses(Array.isArray(addressResult.value) ? addressResult.value : []);
      else { setCustomerDetailAddresses([]); setCustomerAddressError(addressResult.reason?.message || 'Saved addresses are unavailable.'); }
      if (reviewResult.status === 'fulfilled') setCustomerDetailReviews(Array.isArray(reviewResult.value) ? reviewResult.value : []);
      else { setCustomerDetailReviews([]); setCustomerReviewsError(reviewResult.reason?.message || 'Reviews are unavailable.'); }
    }).finally(() => { if (!cancelled) setCustomerDetailLoading(false); });
    return () => { cancelled = true; };
  }, [active, dialog, form.id]);
  useEffect(() => { if(active!=='audit-logs') return; load().catch((error)=>setMessage(error.message)); },[active,page,query,statusFilter,sort]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if(active==='stores') return undefined;
    return subscribeToLocalData(({key}) => {
    const expected = active === 'orders' ? 'orders' : active === 'notifications' ? 'notifications' : `local:${storageName}`;
    if (!location.pathname.includes('/orders/delivery/') && (!key || key === expected || (active === 'orders' && key === 'local:orders'))) load().catch(error=>setMessage(error.message));
    });
  }, [active,location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (active !== 'orders' || location.pathname.includes('/orders/delivery/')) return undefined;
    let refreshing=false;
    const refresh = async () => {if(refreshing || document.hidden)return;refreshing=true;try{await load();}catch(error){setMessage(error.message);}finally{refreshing=false;}};
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [active, location.pathname, user?.id, user?.storeId, user?.store]); // eslint-disable-line react-hooks/exhaustive-deps
  const statuses=useMemo(()=>['All',...new Set(records.map((r)=>active==='audit-logs'?r.action:r.status).filter(Boolean))],[active,records]);
  const filtered=useMemo(()=>active==='audit-logs'?records:active==='inventory'
    ? filterInventoryRecords(records,{query,status:statusFilter,sort})
    : records.filter((r)=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())).filter((r)=>statusFilter==='All'||r.status===statusFilter).sort((a,b)=>sort==='name'?String(a.name||a.id).localeCompare(String(b.name||b.id)):sort==='oldest'?String(a.createdAt).localeCompare(String(b.createdAt)):String(b.createdAt).localeCompare(String(a.createdAt))),[active,records,query,statusFilter,sort]);
  const pages=active==='audit-logs'?Math.max(1,auditTotalPages):Math.max(1,Math.ceil(filtered.length/pageSize)); const shown=active==='audit-logs'?records:active==='inventory'?paginateInventoryRecords(filtered,page,pageSize):filtered.slice((page-1)*pageSize,page*pageSize);
  const open=async(mode,record={})=>{if(active==='notifications'&&['view','recipient'].includes(mode)){setDialog(mode);setForm(record);return;}const defaults=mode==='create'?{...(active==='notifications'?{recipientGroups:['ALL_CUSTOMERS']}:{}),location:active==='users'&&user?.role==='super-admin'?'':user?.location||'',store:active==='users'&&user?.role==='super-admin'?'':user?.store||'',...(active==='delivery'&&user?.role==='store-manager'?{minRadiusKm:0,maxRadiusKm:10,estimatedDeliveryMin:20,estimatedDeliveryMax:30,deliveryCharge:35,freeDeliveryAbove:499,minimumOrder:0,methods:['Standard Delivery','Store Pickup'],status:'Active'}:{})}:{};setErrors({});if(active==='stores')setMapFilledStoreFields({});setMessage('');setProductMappingsError('');setProductMappings([]);setProductMappingStoreIds([]);setProductMappingEdits({});try{if(active==='notifications'&&mode==='create'){setNotificationCustomersLoading(true);setNotificationCustomers(await orgAccessService.getAllNotificationRecipients({audience:'CUSTOMER',size:500}));}if((active==='users'&&mode==='create'&&user?.role==='super-admin')||(active==='stores'&&mode!=='view')){const locations=adaptLocationList(await getLocations({}, {auth:true}));setAdminLocationOptions(locations);}if(active==='orders'&&mode==='view'&&UUID_PATTERN.test(record.id)){const local=orderStore.list().find((order)=>sameText(order.id,record.id)||sameText(order.backendOrderId,record.id));setDialog(mode);setForm(local||record);try{const latest=await fetchBackendOrder(record.id,knownStores());setForm(latest);}catch(error){if(!local)setMessage(error.message||'Unable to load order details.');}return;}if(active==='inventory'&&mode!=='create'&&record.id){const latest=await getInventory(record.id);const adapted=adaptInventory(latest,{stores:knownStores(),products:catalogProducts});setDialog(mode);setForm(inventoryFormRecord(adapted));return;}const canEditProductMappings=active==='products'&&mode!=='view'&&((user?.role==='super-admin')||(user?.role==='location-admin'&&record.globalProduct!==true));if(canEditProductMappings){setProductMappingsLoading(true);if(record.id){const links=await getStoreProducts(null,{productId:record.id});if(!Array.isArray(links))throw new Error('Catalog returned an invalid product mapping response.');setProductMappings(links);setProductMappingStoreIds(links.map((link)=>String(link.storeId)));setProductMappingEdits(Object.fromEntries(links.map((link)=>[String(link.storeId),{available:link.available!==false,priceOverride:link.priceOverride??''}])));}else{setProductMappings([]);setProductMappingStoreIds([]);setProductMappingEdits({});}}setDialog(mode);const couponRecord=active==='coupons'&&user?.role==='location-admin'?{...record,targetStore:knownStores().find((store)=>String(store.id)===String(record.store)||sameText(store.name,record.store))?.name||''}:record;const locationProductRecord=active==='products'&&user?.role==='location-admin'?{...record,image:(record.images||[]).find((image)=>image.primaryImage)?.url||record.images?.[0]?.url||''}:record;setForm(active==='notifications'&&record.title?{...defaults,...record,name:record.title}:active==='inventory'?inventoryFormRecord({...defaults,...record}):{...defaults,...(active==='products'&&user?.role==='location-admin'?locationProductRecord:couponRecord),...(active==='products'&&user?.role==='location-admin'&&mode==='create'?{status:'Active'}:{})});}catch(error){setProductMappingsError(error.message);setMessage(error.message);}finally{setNotificationCustomersLoading(false);setProductMappingsLoading(false);}};
  const openProductMappings=async(record)=>{
    setProductMappingsLoading(true);setProductMappingsError('');setProductMappings([]);setProductMappingStoreIds([]);setProductMappingEdits({});
    try{
      const assignedIds=new Set(knownStores().filter((store)=>sameText(store.location,user?.location)).map((store)=>String(store.id)));
      const response=await getStoreProducts(null,{productId:record.id});
      if(!Array.isArray(response))throw new Error('Catalog returned an invalid product mapping response.');
      const mappings=response.filter((mapping)=>assignedIds.has(String(mapping.storeId)));
      setProductMappings(mappings);
      setProductMappingStoreIds(mappings.map((mapping)=>String(mapping.storeId)));
      setProductMappingEdits(Object.fromEntries(mappings.map((mapping)=>[String(mapping.storeId),{available:mapping.available!==false,priceOverride:mapping.priceOverride??''}])));
      setForm(record);setDialog('mapping');
    }catch(error){setProductMappingsError(error.message||'Unable to load store mappings.');setMessage(error.message||'Unable to load store mappings.');}
    finally{setProductMappingsLoading(false);}
  };
  const saveProductMappings=async()=>{
    const assignedIds=new Set(knownStores().filter((store)=>sameText(store.location,user?.location)).map((store)=>String(store.id)));
    const selected=new Set(productMappingStoreIds.map(String));
    if([...selected].some((storeId)=>!assignedIds.has(storeId))){setProductMappingsError('A selected store is outside your assigned location.');return;}
    const existingByStore=new Map(productMappings.map((mapping)=>[String(mapping.storeId),mapping]));
    setSaving(true);setProductMappingsError('');
    try{
      for(const mapping of productMappings){
        const storeId=String(mapping.storeId);
        if(!selected.has(storeId)){await deleteStoreProduct(mapping.id);continue;}
        const edit=productMappingEdits[storeId]||{};
        const priceOverride=edit.priceOverride===''||edit.priceOverride==null?null:Number(edit.priceOverride);
        if((mapping.available!==false)!==(edit.available!==false)||Number(mapping.priceOverride??-1)!==Number(priceOverride??-1))
          await updateStoreProduct(mapping.id,{storeId:mapping.storeId,storeName:mapping.storeName||'',productId:form.id,available:edit.available!==false,priceOverride});
      }
      for(const storeId of selected){
        if(existingByStore.has(storeId))continue;
        const store=knownStores().find((item)=>String(item.id)===storeId);
        await createStoreProduct({storeId,storeName:store?.name||'',productId:form.id,available:true,priceOverride:null});
      }
      setDialog(null);setMessage('Store mappings saved for your assigned location.');
      // Product mappings and inventory are separate catalog resources. Refresh both
      // after saving so the Inventory page immediately reflects the new assignment.
      await loadCatalog();
      await loadInventoryRecords({allPages:true});
      if(active==='products') await load();
    }catch(error){setProductMappingsError(error.message||'Unable to save store mappings.');}
    finally{setSaving(false);}
  };
  const continueProductMapping=()=>{
    const product=catalogProducts.find((item)=>String(item.id)===String(mappingProductId));
    if(!product){setProductMappingsError('Select a Catalog product first.');return;}
    openProductMappings(adminProduct(product));
  };
  const inventoryProductOptions=useMemo(()=>{
    const activeCatalog=catalogProducts.filter((product)=>product.active!==false&&String(product.status||'ACTIVE').toUpperCase()!=='INACTIVE'&&!(user?.role==='location-admin'&&(product.globalProduct===true||product.fulfillmentType==='global'||product.deliveryMethod==='global')));
    if(!user||user.role==='super-admin')return activeCatalog;
    if(user.role==='global-admin')return activeCatalog.filter((product)=>product.globalProduct===true||product.fulfillmentType==='global'||product.deliveryMethod==='global');
    const stores=knownStores();
    const permittedStoreIds=new Set(user.role==='store-manager'
      ? [inventoryStoreId()].filter(Boolean).map(String)
      : stores.filter((store)=>sameText(store.location,user.location)).map((store)=>String(store.id)));
    const mappedProductIds=new Set(catalogStoreProducts.filter((mapping)=>mapping.available!==false&&String(mapping.status||'ACTIVE').toUpperCase()!=='INACTIVE'&&permittedStoreIds.has(String(mapping.storeId))).map((mapping)=>String(mapping.productId)));
    const inventoriedProductIds=new Set(inventoryRecords.filter((record)=>permittedStoreIds.has(String(record.storeId))).map((record)=>String(record.productId)));
    return activeCatalog.filter((product)=>mappedProductIds.has(String(product.productId||product.id))||inventoriedProductIds.has(String(product.productId||product.id)));
  },[catalogProducts,catalogStoreProducts,inventoryRecords,user,knownStores,inventoryStoreId]);
  const selectedInventoryProduct=inventoryProductOptions.find((item)=>String(item.id)===String(form.productId)||String(item.productId)===String(form.productId))||null;
  const selectedInventoryVariants=useMemo(()=>selectedInventoryProduct?.variants || [],[selectedInventoryProduct]);
  const selectedProductIsGlobal=selectedInventoryProduct?.globalProduct===true||selectedInventoryProduct?.fulfillmentType==='global'||selectedInventoryProduct?.deliveryMethod==='global';
  const inventoryStoreOptions=useMemo(()=>{if(user?.role==='global-admin'&&selectedProductIsGlobal)return [{id:'global-store',name:'Global stock'}];const stores=knownStores();const namesById=new Map(inventoryStoreLinks.filter((item)=>item.storeId).map((item)=>[item.storeId,item.storeName]));const ids=[...new Set([...inventoryStoreLinks.map((item)=>item.storeId),...inventoryRecords.filter((item)=>item.productId===form.productId).map((item)=>item.storeId),form.storeId].filter(Boolean))];return ids.map((id)=>stores.find((store)=>store.id===id)||{id,name:namesById.get(id)||'Store '+id,location:''});},[inventoryStoreLinks,inventoryRecords,form.productId,form.storeId,knownStores,user,selectedProductIsGlobal]);
  const chooseInventoryProduct=(product)=>{const variants=product?.variants || [];const firstVariant=variants.find((item)=>item.active!==false) || variants[0];setInventoryStoreLinks([]);setForm((current)=>({...current,productId:product?.productId || product?.id || '',variantId:firstVariant?.variantId || firstVariant?.id || '',storeId:''}));};
  useEffect(()=>{if(active!=='inventory'||!dialog||!form.productId)return;let cancelled=false;Promise.resolve().then(()=>{if(!cancelled)setInventoryStoresLoading(true);if(user?.role==='global-admin'&&selectedProductIsGlobal)return {globalInventory:true};return getStoreProducts(null,{productId:form.productId});}).then((storePayload)=>{if(cancelled)return;if(storePayload?.globalInventory){setInventoryStoreLinks([]);setForm((current)=>({...current,storeId:'global-store'}));return;}const links=adaptStoreProductList(storePayload);const optionIds=[...new Set(links.map((item)=>item.storeId).filter(Boolean))];const managerStoreId=inventoryStoreId();setInventoryStoreLinks(links);setForm((current)=>{if(managerStoreId&&optionIds.includes(managerStoreId))return {...current,storeId:managerStoreId};if(current.storeId&&optionIds.includes(current.storeId))return current;if(optionIds.length===1)return {...current,storeId:optionIds[0]};return {...current,storeId:''};});}).catch((error)=>{if(!cancelled){setInventoryStoreLinks([]);setMessage(error.message);}}).finally(()=>{if(!cancelled)setInventoryStoresLoading(false);});return()=>{cancelled=true;};},[active,dialog,form.productId,user,catalogProducts,selectedProductIsGlobal]); // eslint-disable-line react-hooks/exhaustive-deps
  const toStorePayload=(data)=>({id:data.id || storeIdFromName(data.name),name:String(data.name||data.storeName||'').trim(),storeCode:data.storeCode || null,logoUrl:normalizeImageUrl(data.logoUrl || data.image) || null,description:data.description || null,location:String(data.location||data.storeLocation||data.city||'').trim(),address:String(data.address||data.storeAddress||[data.doorNumber,data.streetName,data.area,data.city,data.state,data.pincode].filter(Boolean).join(', ')||'').trim(),doorNumber:data.doorNumber || null,streetName:data.streetName || null,area:data.area || null,landmark:data.landmark || null,city:data.city || null,district:data.district || null,state:data.state || null,pincode:data.pincode || null,latitude:data.latitude===''||data.latitude==null?null:Number(data.latitude),longitude:data.longitude===''||data.longitude==null?null:Number(data.longitude),provider:data.provider || 'OPENSTREETMAP',providerPlaceId:data.providerPlaceId || null,providerOsmType:data.providerOsmType || null,providerOsmId:data.providerOsmId || null,locationAccuracyMeters:data.locationAccuracyMeters || null,phone:data.phone || data.mobile || null,alternatePhone:data.alternatePhone || null,email:data.email || null,adminName:data.adminName || data.admin || data.name || null,storeRating:data.storeRating===''||data.storeRating==null?null:Number(data.storeRating),gstNumber:data.gstNumber || null,status:data.status || 'Active',deliveryEnabled:data.delivery !== 'No',pickupEnabled:data.pickup !== 'No',deliveryRadiusKm:data.deliveryRadiusKm===""||data.deliveryRadiusKm==null?null:Number(data.deliveryRadiusKm),deliveryEtaMinutes:data.deliveryEtaMinutes===""||data.deliveryEtaMinutes==null?null:Number(data.deliveryEtaMinutes),deliveryCharge:data.deliveryCharge===""||data.deliveryCharge==null?null:Number(data.deliveryCharge),freeDeliveryAbove:data.freeDeliveryAbove===""||data.freeDeliveryAbove==null?null:Number(data.freeDeliveryAbove),deliveryModes:data.deliveryModes==null?null:String(data.deliveryModes).trim(),deliveryNotes:data.deliveryNotes||null,active:data.status !== 'Inactive'});
  const saveStoreRecord=async(data,forceCreate=false)=>{const payload=toStorePayload(data);const saved=forceCreate||!data.id?await createStore(payload):await updateStore(payload.id,payload);const local={...data,...saved,status:saved.status||data.status||(saved.active?'Active':'Inactive'),delivery:saved.deliveryEnabled?'Yes':'No',pickup:saved.pickupEnabled?'Yes':'No',admin:saved.adminName||data.admin};updateCatalogStore(local);return local;};
  const toLocationPayload=(data)=>({
    ...toStorePayload({
      ...data,
      id:data.id||`location-${slugify(data.name)}`,
      name:String(data.name||'').trim(),
      storeCode:String(data.code||slugify(data.name)).trim(),
      location:String(data.name||'').trim(),
      address:String(data.address||'').trim(),
      adminName:data.admin||null,
      status:data.status||'Active',
      delivery:'No',pickup:'No',deliveryRadiusKm:'',deliveryEtaMinutes:'',
      deliveryCharge:'',freeDeliveryAbove:'',deliveryModes:'',deliveryNotes:'',
    }),
    active:data.status!=='Inactive',
    adminName:data.adminName||data.admin||null,
    deliveryEnabled:false,
    pickupEnabled:false,
    deliveryRadiusKm:null,
    deliveryEtaMinutes:null,
    deliveryCharge:null,
    freeDeliveryAbove:null,
    deliveryModes:null,
    deliveryNotes:null,
  });
  const currentManagerStore=()=>knownStores().find((store)=>store.id===managerStoreId()||store.name===user?.store)||{};
  const openProfileDialog=()=>{const store=currentManagerStore();setProfileErrors({});setProfileForm({name:user?.name||'',email:user?.email||'',mobile:user?.mobile||user?.phone||'',location:user?.location||store.location||'',store:store.name||user?.store||'',storeId:store.id||user?.storeId||'',storePhone:store.phone||'',storeEmail:store.email||'',storeAddress:store.address||'',delivery:user?.role==='store-manager'?(store.delivery||'Yes'):'',pickup:user?.role==='store-manager'?(store.pickup||'Yes'):'',currentPassword:'',newPassword:'',confirmPassword:''});setProfileOpen(false);setProfileDialog(true);};
  const saveProfile=async()=>{
    if(user?.role==='super-admin'||user?.role==='global-admin'){
      const name=String(profileForm.name||'').trim();
      if(!name){setProfileErrors({name:'Name is required.'});return;}
      setProfileErrors({});
      setSaving(true);
      try{
        await orgAccessService.updateMyName(name);
        const refreshed=await orgAccessService.me();
        setUser({...user,...refreshed});
        setProfileDialog(false);
        setMessage('Profile settings saved.');
      }catch(error){setProfileErrors({form:error.message});}
      finally{setSaving(false);}
      return;
    }
    const next={};if(!String(profileForm.name||'').trim())next.name='Name is required.';if(profileForm.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email))next.email='Enter a valid email address.';Object.assign(next,validateStaffPasswordChange(profileForm));if(user?.role==='store-manager'){if(!String(profileForm.store||'').trim())next.store='Store name is required.';}setProfileErrors(next);if(Object.keys(next).length)return;setSaving(true);try{const store=currentManagerStore();let savedStore=store;if(user?.role==='store-manager'&&store.id){savedStore=await saveStoreRecord({...store,name:profileForm.store,phone:profileForm.storePhone,email:profileForm.storeEmail,address:profileForm.storeAddress,delivery:profileForm.delivery,pickup:profileForm.pickup,status:store.status||'Active'});}const updated=await staffProfileStore.update({name:profileForm.name,email:profileForm.email,mobile:profileForm.mobile,phone:profileForm.mobile,location:profileForm.location,store:user?.role==='store-manager'?(savedStore.name||profileForm.store):user?.store,storeId:savedStore.id||user?.storeId,currentPassword:profileForm.currentPassword,newPassword:profileForm.newPassword,confirmPassword:profileForm.confirmPassword,storePatch:user?.role==='store-manager'&&savedStore.id?savedStore:null});setUser(updated);setProfileDialog(false);setMessage('Profile settings saved.');await load();}catch(error){setProfileErrors({form:error.message});}finally{setSaving(false);}};
  const toDeliveryZonePayload=(data)=>({minRadiusKm:Number(data.minRadiusKm||0),maxRadiusKm:Number(data.maxRadiusKm||0),estimatedDeliveryMin:data.estimatedDeliveryMin===''||data.estimatedDeliveryMin==null?null:Number(data.estimatedDeliveryMin),estimatedDeliveryMax:data.estimatedDeliveryMax===''||data.estimatedDeliveryMax==null?null:Number(data.estimatedDeliveryMax),deliveryCharge:Number(data.deliveryCharge||0),freeDeliveryAbove:data.freeDeliveryAbove===''||data.freeDeliveryAbove==null?null:Number(data.freeDeliveryAbove),minimumOrder:data.minimumOrder===''||data.minimumOrder==null?null:Number(data.minimumOrder),status:data.status||'Active',methods:(Array.isArray(data.methods)?data.methods:[]).map((method)=>({deliveryType:method,enabled:true,deliveryCharge:Number(data.deliveryCharge||0),estimatedTime:[data.estimatedDeliveryMin,data.estimatedDeliveryMax].filter(Boolean).join('-')+(data.estimatedDeliveryMin||data.estimatedDeliveryMax?' min':''),settingsConfiguration:'{}'}))});
  const applyStoreAddress=(place={})=>{
    const mapped={
      address:place.address||place.subtitle||'',
      doorNumber:place.houseNumber||'',
      streetName:place.street||'',
      area:place.area||place.neighbourhood||place.suburb||place.village||place.title||'',
      landmark:place.landmark||'',
      city:place.city||place.town||'',
      district:place.district||place.county||'',
      state:place.state||'',
      pincode:place.pincode||place.postcode||'',
    };
    setForm((current)=>{
      const next={...current};
      const updatedFields={...mapFilledStoreFields};
      Object.entries(mapped).forEach(([key,value])=>{
        if(value !== undefined){
          next[key]=value;
          updatedFields[key]=true;
        }
      });
      setMapFilledStoreFields(updatedFields);
      return next;
    });
  };
  const applyStoreLocation=(place={})=>setForm((current)=>({...current,storeLocation:place.city||place.title||current.storeLocation||'',latitude:place.lat??place.latitude??current.latitude??'',longitude:place.lng??place.longitude??current.longitude??'',provider:place.provider||current.provider||'OPENSTREETMAP',providerPlaceId:place.providerPlaceId??current.providerPlaceId??'',providerOsmType:place.providerOsmType??current.providerOsmType??'',providerOsmId:place.providerOsmId??current.providerOsmId??'',locationAccuracyMeters:place.locationAccuracyMeters??current.locationAccuracyMeters??''}));
  const renderStoreLocationPicker=()=> <Box sx={{gridColumn:'1 / -1',display:'grid',gap:1.25,p:1.5,border:'1px solid #dce9e3',borderRadius:1,bgcolor:'#f8fafc'}}><Typography fontWeight={700}>Store map location</Typography><LocationMapPicker latitude={form.latitude} longitude={form.longitude} onCoordinatesChange={(latitude,longitude)=>{setForm((current)=>({...current,latitude,longitude}));if(errors.storeLocation)setErrors((current)=>({...current,storeLocation:''}));}} onApplyAddress={(place)=>{applyStoreLocation(place);applyStoreAddress(place);}}/>{errors.storeLocation&&<Typography color="error" variant="body2">{errors.storeLocation}</Typography>}</Box>;
  const renderInventoryDetails=()=>{const store=knownStores().find((item)=>String(item.id)===String(form.storeId));const product=catalogProducts.find((item)=>String(item.productId||item.id)===String(form.productId));const detail=(label,value)=><Box key={label} sx={{p:1.25,border:'1px solid #e2e8f0',borderRadius:1,bgcolor:'#fff'}}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={700} sx={{overflowWrap:'anywhere'}}>{value ?? '-'}</Typography></Box>;const image=form.productImage||product?.image||product?.imageUrl||product?.images?.find((item)=>item.primaryImage)?.url||product?.images?.[0]?.url||'';return <Box sx={{gridColumn:'1 / -1',display:'grid',gap:2}}><Box sx={{display:'flex',alignItems:'center',gap:2,p:2,border:'1px solid #d8e4df',borderRadius:2,bgcolor:'#f8fafc'}}><SafeProductImage src={image} alt={form.name||'Product'} style={{width:96,height:96,objectFit:'cover',borderRadius:10,background:'#fff'}}/><Box><Typography variant="h6" fontWeight={800}>{form.name||'Product details'}</Typography><Typography color="text.secondary">SKU: {form.sku||'â€”'}</Typography></Box></Box><Typography fontWeight={800}>Product and inventory</Typography><Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:1}}>{detail('Product ID',form.productId)}{detail('Variant',form.variantId||'Product level')}{detail('Available quantity',form.availableQuantity)}{detail('Reserved quantity',form.reservedQuantity)}{detail('Reorder level',form.reorderLevel)}{detail('Status',form.status)}</Box><Typography fontWeight={800}>Store assignment</Typography><Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:1}}>{detail('Store',form.store||store?.name||form.storeId)}{detail('Location',form.location||store?.location||(isGlobalStore(store)?'Global':''))}</Box>{form.id&&detail('Inventory record ID',form.id)}</Box>;};
  const renderDeliveryZoneMap=()=>{const store=knownStores().find((item)=>item.id===managerStoreId()||item.name===user?.store);const lat=Number(store?.latitude);const lng=Number(store?.longitude);const hasPoint=Number.isFinite(lat)&&Number.isFinite(lng);const circles=[...records.map((zone)=>Number(zone.maxRadiusKm)),Number(form.maxRadiusKm)].filter((value)=>value>0);const maxCircle=Math.max(...circles,1);return <Box sx={{gridColumn:'1 / -1',display:'grid',gap:1.25,p:1.5,border:'1px solid #dce9e3',borderRadius:1,bgcolor:'#f8fafc'}}><Typography fontWeight={800}>Delivery radius map</Typography>{!hasPoint?<Typography color="text.secondary">Add latitude and longitude in Store Profile to see the radius map.</Typography>:<Box sx={{height:260,border:'1px solid #cbd5e1',borderRadius:1,overflow:'hidden',bgcolor:'#fff',position:'relative'}}><iframe title="Delivery radius map" src={openStreetMapEmbedUrl({lat,lng})} style={{border:0,width:'100%',height:'100%'}} />{circles.map((radius,index)=><Box key={`${radius}-${index}`} component="span" sx={{position:'absolute',left:'50%',top:'50%',width:`${Math.max(18,Math.min(92,(radius/maxCircle)*86))}%`,height:`${Math.max(18,Math.min(92,(radius/maxCircle)*86))}%`,transform:'translate(-50%, -50%)',border:'2px solid #087451',borderRadius:'999px',bgcolor:index===circles.length-1?'rgba(8,116,81,.18)':'rgba(8,116,81,.08)',color:'#064e3b',fontWeight:800,fontSize:12,display:'grid',placeItems:'center',pointerEvents:'none'}}>{radius} km</Box>)}</Box>}</Box>;};
  const renderInventoryField=(key,label,type,required,options)=>{if(dialog==='edit'&&['productId','variantId','storeId'].includes(key))return <TextField fullWidth label={key==='productId'?'Product ID':key==='variantId'?'Variant ID':'Store ID'} value={form[key]||'Not set'} disabled/>;if(key==='productId'&&dialog==='create'&&form.needsInventory)return <TextField fullWidth label="Product" value={form.name||selectedInventoryProduct?.name||selectedInventoryProduct?.title||'Selected product'} disabled helperText="Product selected from the inventory list."/>;if(key==='productId')return <Autocomplete options={inventoryProductOptions} getOptionLabel={(item)=>`${item.name || item.title || item.id} (${item.productId || item.id})`} value={selectedInventoryProduct} onChange={(_,value)=>chooseInventoryProduct(value)} renderInput={(params)=><TextField {...params} label="Product" required={required} error={Boolean(errors.productId)} helperText={errors.productId || 'Product ID fills from the selected catalog product.'}/>}/>;if(key==='variantId')return <TextField fullWidth label="Variant ID" value={form.variantId||'Product-level stock'} disabled helperText="Variant is fixed for an existing inventory record."/>;if(key==='storeId')return <Box><Select fullWidth displayEmpty disabled={!form.productId||inventoryStoresLoading||inventoryStoreOptions.length===0} value={form.storeId||''} onChange={(e)=>setForm({...form,storeId:e.target.value})} error={Boolean(errors.storeId)}><MenuItem value="" disabled>{inventoryStoresLoading?'Loading stores...':form.productId?(user?.role==='global-admin'&&selectedProductIsGlobal?'Select global stock':'Select mapped store'):'Select product first'}</MenuItem>{inventoryStoreOptions.map((store)=><MenuItem key={store.id} value={store.id}>{store.name} ({store.id})</MenuItem>)}</Select>{errors.storeId&&<Typography variant="caption" color="error">{errors.storeId}</Typography>}</Box>;if(type==='password')return renderPasswordField({fullWidth:true,label,required,autoComplete:key==='password'?'new-password':'current-password',value:form[key]||'',onChange:e=>setForm({...form,[key]:e.target.value}),error:Boolean(errors[key]),helperText:errors[key]});if(type==='select')return <Select fullWidth displayEmpty value={form[key]||''} onChange={e=>setForm({...form,[key]:e.target.value})}><MenuItem value="" disabled>{label}</MenuItem>{options.map(option=><MenuItem key={option} value={option}>{option}</MenuItem>)}</Select>;return <TextField fullWidth label={label} required={required} type={type==='textarea'?'text':type} multiline={type==='textarea'} minRows={type==='textarea'?3:undefined} value={form[key]||''} onChange={e=>{setForm({...form,[key]:e.target.value});if(errors[key])setErrors((current)=>({...current,[key]:''}));}} error={Boolean(errors[key])} helperText={errors[key]}/>;};
  const validate=()=>{const next={};visibleFormFields.filter(([key])=>!(active==='inventory'&&dialog==='edit'&&['productId','variantId','storeId'].includes(key))).forEach(([key,label,type,required])=>{const optionalStaffEditMobile=active==='users'&&dialog==='edit'&&key==='mobile';if(required&&!optionalStaffEditMobile&&(type==='checks'?!(form[key]||[]).length:!String(form[key]??'').trim()))next[key]=`${label} is required.`;if(type==='url'&&form[key]&&!isValidBannerTargetUrl(form[key]))next[key]=`${label} must be an in-app path or a valid HTTP(S) URL.`;if(type==='image'&&form[key]&&!isValidImageUrl(form[key]))next[key]=`${label} must be a valid image URL.`;if(type==='images'&&(form[key]||[]).some((imageUrl)=>!isValidImageUrl(imageUrl)))next[key]=`${label} must contain only valid image URLs.`;});if(active==='notifications'&&(!Array.isArray(form.recipientGroups)||form.recipientGroups.length===0))next.recipientGroups='Choose All customers or at least one order group.';if(active==='payments'){if(!UUID_PATTERN.test(String(form.orderId||'')))next.orderId='Enter a valid order ID.';if(!UUID_PATTERN.test(String(form.customerId||'')))next.customerId='Enter a valid customer ID.';if(!Number.isFinite(Number(form.amount))||Number(form.amount)<=0)next.amount='Amount must be greater than zero.';if(!/^[A-Za-z]{3}$/.test(String(form.currency||'').trim()))next.currency='Enter a 3-letter currency code.';}if(active==='stores'){for(const [key,label] of [['name','Store name'],['location','Location'],['address','Address'],['phone','Store mobile number'],['email','Store email']])if(!String(form[key]??'').trim())next[key]=`${label} is required.`;const storeStatus=String(form.status??'').trim();if(!storeStatus)next.status='Store status is required.';else if(!['Active','Inactive','Temporarily Closed'].includes(storeStatus))next.status='Select a valid store status.';if(form.phone&&(!/^[+0-9 ()-]+$/.test(String(form.phone).trim())||!isValidIndianMobile(form.phone)))next.phone='Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.';if(form.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email).trim()))next.email='Enter a valid email address.';}if(active==='locations'){const locationStatus=String(form.status??'').trim();if(!locationStatus)next.status='Status is required.';else if(!['Active','Inactive'].includes(locationStatus))next.status='Select a valid status.';if(form.phone&&(!/^[+0-9 ()-]+$/.test(String(form.phone).trim())||!isValidIndianMobile(form.phone)))next.phone='Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.';if(form.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email).trim()))next.email='Enter a valid email address.';const lat=String(form.latitude??'').trim();const lng=String(form.longitude??'').trim();if(Boolean(lat)!==Boolean(lng)){next.latitude='Enter both latitude and longitude, or leave both blank.';next.longitude='Enter both latitude and longitude, or leave both blank.';}else if(lat&&lng){if(!Number.isFinite(Number(lat))||Number(lat)<-90||Number(lat)>90)next.latitude='Latitude must be between -90 and 90.';if(!Number.isFinite(Number(lng))||Number(lng)<-180||Number(lng)>180)next.longitude='Longitude must be between -180 and 180.';}}if(active==='delivery'&&user?.role==='store-manager'&&Number(form.maxRadiusKm)<=Number(form.minRadiusKm))next.maxRadiusKm='Maximum distance must be greater than minimum distance.';if(active==='users'&&!MANAGEABLE_ROLES[user?.role]?.includes(form.role))next.role='You cannot create or change this role.';if(active==='users'&&form.role==='location-admin'&&!form.location)next.location='Select the location this admin will manage.';if(active==='users'&&form.role==='store-manager'&&!form.store&&!form.storeName)next.store='Select an existing store or enter a new store name.';if(active==='users'&&form.role==='store-manager'&&form.storeName&&!String(form.location||form.storeLocation||'').trim())next.storeLocation='Search and select the new store location.';if(active==='users'&&form.role==='store-manager'&&form.storeName&&!String(form.address||form.storeAddress||'').trim())next.storeAddress='Enter the new store address.';if(active==='users'&&form.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email).trim()))next.email='Enter a valid email address.';if(active==='users'&&form.mobile&&!/^(?:\+?91[\s-]?)?[6-9]\d{9}$/.test(String(form.mobile).trim()))next.mobile='Enter a valid 10-digit Indian mobile number.';if(active==='stores'&&form.newPassword&&!form.currentPassword)next.currentPassword='Enter current password to change it.';if(active==='stores'&&form.newPassword&&String(form.newPassword).length<8)next.newPassword='New password must be at least 8 characters.';if(active==='users'&&user?.role==='location-admin'&&form.location!==user.location)next.location='Staff must belong to your assigned location.';if(active==='coupons'&&form.startDate&&form.expiry&&form.expiry<form.startDate)next.expiry='Expiry must be after the start date.';if(active==='coupons'&&Number(form.discount)<=0)next.discount='Discount must be greater than zero.';if(active==='products'&&Number(form.stock)<0)next.stock='Stock cannot be negative.';if(active==='reviews'&&(Number(form.rating)<1||Number(form.rating)>5))next.rating='Rating must be between 1 and 5.';if(active==='inventory'&&dialog!=='edit'){if(!form.productId||(!selectedInventoryProduct&&!form.needsInventory))next.productId='Select a Catalog product.';if(form.variantId&&selectedInventoryProduct&&!selectedInventoryVariants.some((variant)=>String(variant.variantId||variant.id)===String(form.variantId)))next.variantId='Select a variant from the selected product.';if(form.productId&&!inventoryStoresLoading&&!inventoryStoreOptions.length)next.storeId=selectedProductIsGlobal?'Global stock is unavailable for this product.':'This product is not mapped to any store.';if(form.storeId&&inventoryStoreOptions.length&&!inventoryStoreOptions.some((store)=>store.id===form.storeId))next.storeId=selectedProductIsGlobal?'Select the global stock scope.':'Select a store mapped to this product.';}setErrors(next);return next;};
  const save=async()=>{if(active==='products'&&dialog==='mapping')return saveProductMappings();const validationErrors=validate();if(Object.keys(validationErrors).length){if(active==='users')setMessage(Object.values(validationErrors)[0]);else if(active==='locations')setMessage(validationErrors.status||Object.values(validationErrors)[0]);else if(active==='stores')setMessage(validationErrors.status||`Please complete the required fields: ${Object.keys(validationErrors).map((key)=>({name:'Store name',location:'Location',address:'Address',phone:'Store mobile number',email:'Store email',status:'Store status',storeLocation:'Map location',}[key]||key)).join(', ')}.`);else if(active==='notifications'){setErrors(validationErrors);setMessage(Object.values(validationErrors)[0]||'Complete the required notification fields.');}return;}if(active==='products'&&user?.role==='location-admin'&&['create','edit'].includes(dialog)&&!productMappingStoreIds.length){setMessage('Select at least one store in your assigned location.');return;}setSaving(true);let scopedForm={...form,...(user?.role==='store-manager'&&active!=='stores'?{store:user.store,location:user.location}:{}),...(user?.role==='location-admin'?{location:user.location}:{}),assignedBy:user?.id};try{
    if(active==='categories'){const payload={name:scopedForm.name.trim(),slug:scopedForm.slug || slugify(scopedForm.name),description:scopedForm.description || null,thumbnailUrl:scopedForm.thumbnailUrl || scopedForm.image || null,active:scopedForm.status!=='Inactive'};if(scopedForm.id)await updateCategory(scopedForm.id,payload);else await createCategory(payload);}
    else if(active==='products'){
      const categories=await getCategories();
      const category=categories.find((item)=>item.id===scopedForm.categoryId||item.name===scopedForm.category);
      if(!category)throw new Error('Select an existing Catalog category.');
      const isGlobalCatalogProduct=user?.role==='global-admin'||scopedForm.globalProduct===true||scopedForm.fulfillmentType==='global';
      const payload={categoryId:category.id,name:scopedForm.name.trim(),slug:scopedForm.slug || slugify(scopedForm.name),sku:scopedForm.sku.trim(),description:scopedForm.description,brand:scopedForm.brand || null,ingredients:scopedForm.ingredients || null,specifications:scopedForm.specifications || null,pack:scopedForm.pack || null,type:scopedForm.type || null,shelfLife:scopedForm.shelfLife || null,tags:scopedForm.tags || null,highlights:scopedForm.highlights || null,aboutSource:scopedForm.aboutSource || null,featured:scopedForm.featured==='Yes',special:scopedForm.special==='Yes',newArrival:scopedForm.newArrival==='Yes',bestSeller:scopedForm.bestSeller==='Yes',globalProduct:isGlobalCatalogProduct,fulfillmentType:isGlobalCatalogProduct?'global':scopedForm.fulfillmentType||null,deliveryMethod:isGlobalCatalogProduct?'global':scopedForm.deliveryMethod||null,status:scopedForm.status==='Inactive'?'INACTIVE':scopedForm.status==='Draft'?'DRAFT':'ACTIVE'};
      const locationProductBody={product:payload,storeIds:productMappingStoreIds,available:scopedForm.status!=='Inactive'};const product=user?.role==='location-admin'?(scopedForm.id?await updateLocationProduct(scopedForm.id,locationProductBody):await createLocationProduct(locationProductBody)):(scopedForm.id?await updateProduct(scopedForm.id,payload):await createProduct(payload));
      const desired=variantRows(scopedForm.variants,scopedForm.sku,scopedForm.price);
      const existing=await getProductVariants(product.id);
      const existingById=new Map(existing.map((variant)=>[String(variant.id),variant]));
      const originalVariants=Array.isArray(scopedForm._variantSnapshot)?scopedForm._variantSnapshot:[];
      const matchedVariants=new Array(desired.length).fill(null);
      const usedVariantIds=new Set();
      const findOriginal=(matches)=>{
        for(const original of originalVariants){
          const id=String(original.id||'');
          const current=existingById.get(id);
          if(!id||!current||usedVariantIds.has(id)||!matches(original))continue;
          return current;
        }
        return null;
      };
      // Resolve unchanged rows by their original identity before processing edits or inserts.
      desired.forEach((variant,index)=>{
        const match=findOriginal((original)=>original.sku===variant.sku&&original.name===variant.name)
          ||findOriginal((original)=>original.sku===variant.sku)
          ||findOriginal((original)=>original.name===variant.name);
        if(match){matchedVariants[index]=match;usedVariantIds.add(String(match.id));}
      });
      // Keep the remaining edited rows attached to their prior variant where possible.
      desired.forEach((_,index)=>{
        if(matchedVariants[index])return;
        const originalAtIndex=originalVariants[index];
        const positional=originalAtIndex?existingById.get(String(originalAtIndex.id)):existing[index];
        const match=positional&&!usedVariantIds.has(String(positional.id))
          ? positional
          : (originalVariants.length?originalVariants.map((original)=>existingById.get(String(original.id))):existing).find((candidate)=>candidate&&!usedVariantIds.has(String(candidate.id)));
        if(match){matchedVariants[index]=match;usedVariantIds.add(String(match.id));}
      });
      for(let index=0;index<desired.length;index+=1){
        const existingVariant=matchedVariants[index];
        if(existingVariant){const unchanged=String(existingVariant.name||'')===String(desired[index].name||'')&&String(existingVariant.sku||'')===String(desired[index].sku||'')&&Number(existingVariant.price)===Number(desired[index].price);if(!unchanged)await updateVariant(existingVariant.id,desired[index]);}
        else await createVariant(product.id,desired[index]);
      }
      for(const variant of existing){if(!usedVariantIds.has(String(variant.id)))await deleteVariant(variant.id);}
      const images=await getProductImages(product.id);
      if(scopedForm.image){const imagePayload={url:scopedForm.image,altText:scopedForm.name,displayOrder:0,primaryImage:true};if(images[0]){const current=images[0];const unchanged=String(current.url||'')===String(imagePayload.url||'')&&String(current.altText||'')===String(imagePayload.altText||'')&&Number(current.displayOrder||0)===0&&current.primaryImage===true;if(!unchanged)await updateImage(current.id,imagePayload);}else await createImage(product.id,imagePayload);}
      else for(const image of images)await deleteImage(image.id);
      if(['global-admin','super-admin'].includes(user?.role)){
        const selected=new Set(productMappingStoreIds.map(String));
        const existingByStore=new Map(productMappings.map((mapping)=>[String(mapping.storeId),mapping]));
        try {
          for(const mapping of productMappings){
            const storeId=String(mapping.storeId);
            if(!selected.has(storeId)){await deleteStoreProduct(mapping.id);continue;}
            const edit=productMappingEdits[storeId]||{};
            const priceOverride=edit.priceOverride===''||edit.priceOverride==null?null:Number(edit.priceOverride);
            if((mapping.available!==false)!==(edit.available!==false)||Number(mapping.priceOverride??-1)!==Number(priceOverride??-1))
              await updateStoreProduct(mapping.id,{storeId:mapping.storeId,storeName:mapping.storeName||'',productId:product.id,available:edit.available!==false,priceOverride});
          }
          for(const storeId of selected){if(existingByStore.has(storeId))continue;const store=knownStores().find((item)=>String(item.id)===storeId);await createStoreProduct({storeId,storeName:store?.name||'',productId:product.id,available:true,priceOverride:null});}
        } catch(mappingError){throw new Error(`Product details were saved, but store mappings were only partially saved: ${mappingError.message}`,{cause:mappingError});}
      }
      if(user?.role==='store-manager'){const storeId=managerStoreId();if(storeId){try{await createStoreProduct({storeId,storeName:user.store,productId:product.id,available:true,priceOverride:null});}catch(error){if(!String(error.message||'').toLowerCase().includes('exists'))throw error;}}}
    }
    else if(active==='users'){if(scopedForm.role==='store-manager'&&scopedForm.storeName){const storeName=scopedForm.storeName.trim();const storeRecord=await saveStoreRecord({id:storeIdFromName(storeName),name:storeName,location:scopedForm.storeLocation||scopedForm.location,address:scopedForm.storeAddress||scopedForm.address,latitude:scopedForm.latitude,longitude:scopedForm.longitude,provider:scopedForm.provider,providerPlaceId:scopedForm.providerPlaceId,providerOsmType:scopedForm.providerOsmType,providerOsmId:scopedForm.providerOsmId,locationAccuracyMeters:scopedForm.locationAccuracyMeters,phone:scopedForm.mobile,email:scopedForm.email,admin:scopedForm.name,status:'Active',active:true,delivery:'Yes',pickup:'Yes',},true);scopedForm={...scopedForm,store:storeName,storeId:storeRecord.id,location:storeRecord.location,address:storeRecord.address,storeLocation:storeRecord.location,storeAddress:storeRecord.address};}else if(scopedForm.role==='store-manager'&&scopedForm.store){const matchedStore=knownStores().find((item)=>item.name===scopedForm.store||item.id===scopedForm.store);if(matchedStore)scopedForm={...scopedForm,store:matchedStore.name,storeId:matchedStore.id,storeLocation:matchedStore.location,storeAddress:matchedStore.address,latitude:matchedStore.latitude,longitude:matchedStore.longitude,provider:matchedStore.provider,providerPlaceId:matchedStore.providerPlaceId,providerOsmType:matchedStore.providerOsmType,providerOsmId:matchedStore.providerOsmId,locationAccuracyMeters:matchedStore.locationAccuracyMeters};}const username=staffUsernameFrom(scopedForm);if(scopedForm.id){const backendId=scopedForm.orgAccessUserId||scopedForm.backendUserId||scopedForm.id;if(!/^\d+$/.test(String(backendId)))throw new Error('This staff record is missing its backend account ID. Refresh the Users list and try again.');await orgAccessService.updateUser(backendId,scopedForm);}else{await orgAccessService.createUser({...scopedForm,username,email:scopedForm.email,password:scopedForm.password,role:scopedForm.role});}}
    else if(active==='notifications'){
      if(scopedForm.id)throw new Error('Saved notifications cannot be edited. Create a new notification to send an update.');
      const selectedRecipientGroups=new Set(scopedForm.recipientGroups||[]);
      if(!selectedRecipientGroups.size)throw new Error('Choose All customers or at least one order group.');
      let recipients;
      if(selectedRecipientGroups.has('ALL_CUSTOMERS')){
        recipients=notificationCustomers;
      }else{
        const orders=await getOrders();
        const statusesByGroup={ORDER_CONFIRMED:['CONFIRMED'],ORDER_CANCELLED:['CANCELLED'],ORDER_DELIVERED:['DELIVERED']};
        const targetStatuses=new Set([...selectedRecipientGroups].flatMap((group)=>statusesByGroup[group]||[]));
        const matchingCustomerIds=new Set((Array.isArray(orders)?orders:[])
          .filter((order)=>targetStatuses.has(String(order.status||order.orderStatus||'').toUpperCase()))
          .map((order)=>String(order.customerId||''))
          .filter(Boolean));
        recipients=notificationCustomers.filter((customer)=>matchingCustomerIds.has(String(customer.id)));
      }
      if(!recipients.length)throw new Error('No active customers match the selected recipient group.');
      let scheduledAt=null;
      if(scopedForm.schedule){scheduledAt=new Date(scopedForm.schedule);if(Number.isNaN(scheduledAt.getTime()))throw new Error('Choose a valid schedule time.');if(scheduledAt.getTime()<Date.now()-60000)throw new Error('Choose a future time or clear Schedule to send now.');}

      const broadcast={notificationType:'PROMOTION',subject:String(scopedForm.name||'').trim(),message:String(scopedForm.message||'').trim(),scheduledAt:scheduledAt?.toISOString()||null};
      let count=0;
      for(let start=0;start<recipients.length;start+=500){
        const batch=recipients.slice(start,start+500).flatMap(({id,channel,recipient,email})=>{
          const entries=[{id,channel,recipient}];
          const customerEmail=String(email||'').trim();
          if(channel==='PUSH'&&customerEmail)entries.push({id,channel:'EMAIL',recipient:customerEmail});
          return entries;
        });
        try{
          const result=await createNotificationBroadcast({...broadcast,recipients:batch},{timeoutMs:60000});
          count+=Number(result?.createdCount)||batch.length;
        }catch(error){
          if(count>0)throw new Error(`Notification was saved for ${count} of ${recipients.length} recipients before a later batch failed: ${error.message}`,{cause:error});
          throw error;
        }
      }
      setMessage(scheduledAt&&scheduledAt.getTime()>Date.now()?`Notification scheduled for ${recipients.length} customers.`:'');
    }
    else if(active==='inventory'){const payload=toInventoryCreatePayload(scopedForm);let saved;if(scopedForm.id)saved=await updateInventory(scopedForm.id,toInventoryUpdatePayload(scopedForm));else{let existing=null;try{existing=await findInventoryForItem({storeId:payload.storeId,productId:payload.productId,variantId:payload.variantId});}catch(error){if(Number(error.status)!==404)throw error;}saved=existing?.id?await updateInventory(existing.id,toInventoryUpdatePayload(scopedForm)):await createInventory(payload);}setRecords((items)=>[adaptInventory(saved,{stores:knownStores(),products:catalogProducts}),...items.filter((item)=>item.id!==saved.id)]);}
    else if(active==='delivery'&&user?.role==='store-manager'){const storeId=managerStoreId();if(!storeId)throw new Error('No store is assigned to this manager.');if(scopedForm.id)await updateStoreDeliveryZone(storeId,scopedForm.id,toDeliveryZonePayload(scopedForm));else await createStoreDeliveryZone(storeId,toDeliveryZonePayload(scopedForm));}
    else if(active==='stores'){await saveStoreRecord(scopedForm);if(user?.role==='store-manager'&&scopedForm.newPassword){await orgAccessService.changePassword({currentPassword:scopedForm.currentPassword,newPassword:scopedForm.newPassword});}}
    else if(active==='locations'){const payload=toLocationPayload(scopedForm);const saved=scopedForm.id?await updateLocation(payload.id,payload):await createLocation(payload);const locationRecord=adaptLocation({...payload,...saved,adminName:saved.adminName||payload.adminName});setRecords((current)=>[locationRecord,...current.filter((item)=>item.id!==locationRecord.id)]);}
    else if(active==='payments'){const saved=await recordManualPendingPayment({orderId:String(scopedForm.orderId).trim(),customerId:String(scopedForm.customerId).trim(),amount:Number(scopedForm.amount),currency:String(scopedForm.currency).trim().toUpperCase(),paymentMethod:scopedForm.paymentMethod});setRecords((items)=>[{...saved,name:saved.paymentReference||saved.id,type:`${saved.currency||'INR'} ${Number(saved.amount||0).toFixed(2)} | ${saved.paymentMethod||''}`,status:saved.status||'PENDING'},...items.filter((item)=>String(item.id)!==String(saved.id))]);}
    else if(active==='banners'){let bannerForm=scopedForm;if(user?.role==='location-admin'&&scopedForm.targetStore){const targetStore=knownStores().find((store)=>String(store.id)===String(scopedForm.targetStore)||sameText(store.name,scopedForm.targetStore));if(!targetStore||!sameText(targetStore.location,user.location))throw new Error('Choose a store within your assigned location.');bannerForm={...scopedForm,targetStore:String(targetStore.id),location:String(targetStore.location)};}const payload=toBannerPayload(bannerForm,user,managerStoreId());if(scopedForm.id)await updateBanner(scopedForm.id,payload);else await createBanner(payload);}
    else if(active==='coupons'){
      let couponForm=scopedForm;
      if(user?.role==='location-admin'&&scopedForm.targetStore){
        const targetStore=knownStores().find((store)=>String(store.id)===String(scopedForm.targetStore)||sameText(store.name,scopedForm.targetStore));
        if(!targetStore||!sameText(targetStore.location,user.location))throw new Error('Choose a store within your assigned location.');
        couponForm={...scopedForm,targetStore:String(targetStore.id)};
      }
      const payload=toCouponPayload(couponForm,user,managerStoreId());
      const isDatabaseRecord=Boolean(scopedForm._databaseRecord);
      const saved=isDatabaseRecord?await updateCoupon(scopedForm.id,payload):await createCoupon(payload);
      const legacy=collectionStore.list('coupons').filter((coupon)=>String(coupon.name||coupon.code||'').toUpperCase()!==payload.code);
      collectionStore.replace?.('coupons',legacy);
      if(!collectionStore.replace)collectionStore.set?.('coupons',legacy);
      setRecords((items)=>[adminCoupon(saved),...items.filter((item)=>item.id!==saved.id&&String(item.name||'').toUpperCase()!==payload.code)]);
    }
    else if(scopedForm.id)collectionStore.update(storageName,scopedForm.id,scopedForm);else collectionStore.add(storageName,{...scopedForm,status:scopedForm.status||'Active',...(active==='delivery'?{vehicleNumber:String(scopedForm.vehicleNumber).trim().toUpperCase(),mustChangePassword:true}: {})});
    setDialog(null);if(active!=='notifications')setMessage(active==='delivery'?'Delivery partner created. They can sign in with the vehicle number and temporary password.':'Saved successfully.');await load();
    }catch(error){const fieldErrors=error.payload?.fields;if(active==='users'&&fieldErrors&&typeof fieldErrors==='object'){setErrors((current)=>({...current,...fieldErrors}));setMessage(error.payload?.message||'Correct the highlighted fields and try again.');}else if(active==='users'&&scopedForm.role==='store-manager'&&error.status===409){setErrors((current)=>({...current,store:error.message}));setMessage(error.message);}else setMessage(error.message);}finally{setSaving(false);}};
  const remove=async()=>{try{if(active==='categories')await deleteCategory(confirm.id);else if(active==='banners')await deleteBanner(confirm.id);else if(active==='coupons'&&confirm._databaseRecord)await deleteCoupon(confirm.id);else if(active==='products'&&user?.role==='location-admin'){if(!sameText(confirm.ownerLocation,user.location))throw new Error('Shared catalog products are read-only for Location Admin.');await deleteLocationProduct(confirm.id);}else if(active==='products')await deleteProduct(confirm.id);else if(active==='stores'){await deleteStore(confirm.id);removeCatalogStore(confirm.id);}else if(active==='locations')await deleteLocation(confirm.id);else if(active==='inventory')throw new Error('Inventory Service does not expose a delete endpoint. Set status to INACTIVE instead.');else if(active==='delivery'&&user?.role==='store-manager')await deleteStoreDeliveryZone(managerStoreId(),confirm.id);else if(active==='notifications')notificationStore.remove(confirm.id);else if(active==='users')await orgAccessService.deleteUser(confirm.orgAccessUserId||confirm.backendUserId||confirm.id);else collectionStore.remove(storageName,confirm.id);setConfirm(null);setMessage('Deleted successfully.');await load();}catch(error){setMessage(error.message);setConfirm(null);}};
  const toggle=async(record)=>{try{const activate=!['active'].includes(String(record.status||'').trim().toLowerCase());if(active==='locations'){const current={...record,...toLocationPayload(record)};await updateLocation(record.id,{...current,status:activate?'Active':'Inactive',active:!activate});}else if(active==='categories')await updateCategory(record.id,{name:record.name,slug:record.slug,description:record.description,thumbnailUrl:record.thumbnailUrl || record.image || null,active:activate});else if(active==='banners')await setBannerStatus(record.id,activate?'ACTIVE':'INACTIVE');else if(active==='coupons'&&record._databaseRecord)await setCouponStatus(record.id,activate?'ACTIVE':'INACTIVE');else if(active==='products'&&user?.role==='location-admin'){if(!sameText(record.ownerLocation,user.location))throw new Error('Shared catalog products are read-only for Location Admin.');await setLocationProductAvailability(record.id,activate);}else if(active==='products')await updateProduct(record.id,{categoryId:record.categoryId,name:record.name,slug:record.slug,sku:record.sku,description:record.description,brand:record.brand,ingredients:record.ingredients || null,specifications:record.specifications || null,pack:record.pack || null,type:record.type || null,shelfLife:record.shelfLife || null,tags:Array.isArray(record.tags)?record.tags.join(', '):record.tags || null,highlights:Array.isArray(record.highlights)?record.highlights.join('\n'):record.highlights || null,aboutSource:record.aboutSource || null,featured:record.featured===true||record.featured==='Yes',special:record.special===true||record.special==='Yes',newArrival:record.newArrival===true||record.newArrival==='Yes',bestSeller:record.bestSeller===true||record.bestSeller==='Yes',globalProduct:record.globalProduct===true,fulfillmentType:record.fulfillmentType||null,deliveryMethod:record.deliveryMethod||null,status:activate?'ACTIVE':'INACTIVE'});else if(active==='stores')await saveStoreRecord({...record,status:activate?'Active':'Inactive'});else if(active==='inventory')await updateInventory(record.id,toInventoryUpdatePayload({...record,status:activate?'ACTIVE':'INACTIVE'}));else if(active==='notifications')notificationStore.markRead(record.id);else if(active==='users')await orgAccessService.updateUser(record.orgAccessUserId||record.backendUserId||record.id,{name:record.name,email:record.email,mobile:record.mobile,role:record.role,status:activate?'Active':'Blocked',location:record.location});else collectionStore.update(storageName,record.id,{status:activate?'Active':'Inactive'});await load();}catch(error){setMessage(error.message);}};
  const duplicate=async(record)=>{try{if(active==='products'){
      const suffix=`C${Date.now().toString(36).toUpperCase()}`;
      const sourceVariants=Array.isArray(record.catalogVariants)&&record.catalogVariants.length
        ? record.catalogVariants
        : variantRows(record.variants,record.sku,record.price);
      const productSku=String(record.sku||sourceVariants[0]?.sku||'PRODUCT').slice(0,70);
      const copyName=`${record.name} Copy`;
      const product=await createProduct({
        categoryId:record.categoryId,
        name:copyName,
        slug:`${slugify(copyName)}-${suffix.toLowerCase()}`,
        sku:`${productSku}-C${suffix}`,
        description:record.description||'',brand:record.brand||null,ingredients:record.ingredients||null,
        specifications:record.specifications||null,pack:record.pack||null,type:record.type||null,
        shelfLife:record.shelfLife||null,tags:Array.isArray(record.tags)?record.tags.join(', '):record.tags||null,
        highlights:Array.isArray(record.highlights)?record.highlights.join('\n'):record.highlights||null,
        aboutSource:record.aboutSource||null,featured:record.featured==='Yes',special:record.special==='Yes',
        newArrival:record.newArrival==='Yes',bestSeller:record.bestSeller==='Yes',
        globalProduct:record.globalProduct===true||record.fulfillmentType==='global',
        fulfillmentType:record.globalProduct===true||record.fulfillmentType==='global'?'global':null,
        deliveryMethod:record.globalProduct===true||record.fulfillmentType==='global'?'global':null,
        status:record.status==='Inactive'?'INACTIVE':record.status==='Draft'?'DRAFT':'ACTIVE',
      });
      if(!product?.id)throw new Error('The catalog service did not confirm a new product ID.');
      for(let index=0;index<sourceVariants.length;index+=1){
        const variant=sourceVariants[index];
        const variantSku=`${String(variant.sku||productSku).slice(0,70)}-C${suffix}${index?`-${index+1}`:''}`;
        await createVariant(product.id,{
          name:variant.name||variant.label||'Default',sku:variantSku,
          price:Number(variant.price??record.price??0),
          compareAtPrice:Number(variant.compareAtPrice??variant.price??record.price??0),
          attributes:typeof variant.attributes==='string'?variant.attributes:JSON.stringify(variant.attributes||{}),
          active:variant.active!==false,
        });
      }
      const sourceImages=await getProductImages(record.id);
      for(const image of sourceImages||[]){
        await createImage(product.id,{url:image.url||image.imageUrl,altText:image.altText||copyName,displayOrder:image.displayOrder||0,primaryImage:Boolean(image.primaryImage)});
      }
      const refreshedProducts=await getProducts({size:200});
      const visibleProducts=(refreshedProducts.content||[]).map(adminProduct);
      if(!visibleProducts.some((item)=>String(item.id)===String(product.id)))throw new Error('The duplicate was created but did not appear after refreshing the Catalog list.');
      setRecords(visibleProducts);setStatusFilter('All');setQuery(copyName);setPage(1);
      setMessage(`Product duplicated as ${copyName} with SKU ${productSku}-C${suffix}.`);
      return;
    }if(active==='coupons'){
      const payload=toCouponPayload({...record,name:`${record.name}-COPY`,couponName:`${record.couponName || record.name} Copy`,status:'Inactive'},user,managerStoreId());
      const saved=await createCoupon(payload);
      await load();setMessage(`Coupon duplicated as ${saved.code}.`);return;
    }
    const copy={...record,name:`${record.name} Copy`};delete copy.id;collectionStore.add(storageName,copy);await load();setMessage('Duplicated successfully.');
  }catch(error){setMessage(error.message);}};
  const stock=async(record,operation,quantity,reason)=>{if(!record.id)return setMessage('Inventory record ID is required for stock operations.');const busyKey=`${record.id}:${operation}:${quantity}`;setStockBusy(busyKey);try{const payload=toStockOperationPayload(quantity,reason);const handlers={increase:increaseStock,decrease:decreaseStock,reserve:reserveStock,release:releaseStock};await handlers[operation](record.id,payload);const saved=await getInventory(record.id);const adapted=adaptInventory(saved,{stores:knownStores(),products:catalogProducts});setRecords((items)=>items.map((item)=>item.id===record.id?adapted:item));setInventoryRecords((items)=>items.map((item)=>item.id===record.id?adapted:item));setMessage('Stock updated successfully.');}catch(error){setMessage(error.message);}finally{setStockBusy('');}};
  const orderStatus=async(record,status)=>{try{const globalOrder=isGlobalOrder(record);if(globalOrder&&user?.role!=='global-admin'){setMessage('Global admin approval pending. Store managers cannot change global order status.');return;}if(globalOrder&&status==='CONFIRMED'&&record.globalApproval!=='Approved'){navigate(`/admin/orders/assign/${encodeURIComponent(record.id)}`);return;}if(UUID_PATTERN.test(record.id)){if(status==='CANCELLED')await cancelOrder(record.id);else{const action=workflowActionForOrderStatus(status);if(action){await serviceWorkflow(record,action);return;}await updateBackendOrderStatusSafely(record.id,status,record.status);}}else orderStore.updateStatus(record.id,status);setMessage(`Order updated to ${status}.`);load();}catch(error){setMessage(error.message);}};
  const serviceWorkflow=async(record,action)=>{const key=`${record.id}:${action}`;setWorkflowBusy(key);try{if(!UUID_PATTERN.test(record.id))throw new Error('This order is not stored in the MySQL-backed Order Service.');const globalOrder=isGlobalOrder(record);if(globalOrder){if(user?.role!=='global-admin'){setMessage('Global admin approval pending. Store managers cannot run local fulfillment for global orders.');return;}if(record.globalApproval!=='Approved'){navigate(`/admin/orders/assign/${encodeURIComponent(record.id)}`);setMessage('Assign and approve this global order before fulfillment.');return;}}if(action==='CONFIRM'&&!globalOrder){const latestBefore=await refreshBackendRecord(record,knownStores());if(getOrderStatus(latestBefore)!=='CREATED'){if(dialog==='view')setForm(latestBefore);setRecords((items)=>[latestBefore,...items.filter((item)=>item.id!==latestBefore.id)]);setMessage(`Order is already ${latestBefore.status}. Use the next available action.`);return;}}await runOrderServiceWorkflow(record,action);const latest=await fetchBackendOrder(record.id,knownStores());if(dialog==='view')setForm(latest);setRecords((items)=>[latest,...items.filter((item)=>item.id!==latest.id)]);setMessage('Order, fulfillment and notification services updated in MySQL.');await load();}catch(error){setMessage(error.message);}finally{setWorkflowBusy('');}};
  const fetchOrderSearch=async(searchValue=query)=>{const value=String(searchValue||'').trim();if(!value)return setMessage('Enter an order ID or number to fetch.');setLoading(true);try{const stores=knownStores();const backendOrders=(await getOrders(user?.role==='store-manager'&&managerStoreId()?{storeId:managerStoreId()}:{})).map((order)=>adminOrder(normalizeOrder(order),stores));const match=backendOrders.find((order)=>String(order.id).toLowerCase()===value.toLowerCase()||String(order.orderNumber||'').toLowerCase()===value.toLowerCase());if(!match)throw new Error('No matching MySQL order was found.');setRecords((items)=>[match,...items.filter((item)=>item.id!==match.id)]);setStatusFilter('All');setQuery('');setPage(1);setMessage(`Fetched order ${match.orderNumber||match.id} from MySQL.`);}catch(error){setMessage(error.message);}finally{setLoading(false);}};  const setAssignment=(record)=>{setAssignmentState(null);if(!record)return;const path=orderAssignmentPath(record,user?.role);if(path){navigate(path);return;}setMessage(record.fulfillmentType==='global'?'Global orders must be assigned by a Super Admin or Global Admin.':'You do not have permission to assign delivery partners.');};
  const assignOrder=()=>{try{const partner=collectionStore.list('delivery').find((item)=>item.id===partnerId);orderStore.assignPartner(assignment.id,partner);setAssignment(null);setPartnerId('');load();setMessage(`Order assigned to ${partner.name}.`);}catch(error){setMessage(error.message);}};
  const handleUserRoleChange=(role)=>setForm((current)=>({...current,role,location:user?.role==='location-admin'?user.location:role==='global-admin'?'':current.location,store:''}));
  const handleUserLocationChange=(location)=>setForm((current)=>({...current,location,store:''}));
  const userLocationOptions=adminLocationLookupOptions(adminLocationOptions,knownStores());
  const userStoreOptions=knownStores().filter((store)=>sameText(store.location,user?.role==='location-admin'?user.location:form.location));
  const lookupOptions=(key)=>key==='store'&&active==='notifications'?knownStores().filter((item)=>!form.location||form.location==='ALL'||sameText(item.location,form.location)).map((item)=>item.name):key==='productId'?inventoryProductOptions.map((item)=>item.productId||item.id):['store','targetStore'].includes(key)?knownStores().filter((item)=>(!(user?.location||form.location)||sameText(item.location,user?.location||form.location))).map((item)=>item.name):key==='category'?(user?.role==='location-admin'?scopedCategories:catalogCategories).map((item)=>item.name):key==='product'?scopeRecords(collectionStore.list('products'),user,knownStores(),collectionStore.list('products')).map((item)=>item.name):adminLocationLookupOptions(adminLocationOptions,knownStores());
  const productSuggestionOptions=(key)=>{const presets={pack:['100 g','200 g','250 g','500 g','1 kg','Pack of 1','Pack of 2'],type:['Vegetarian','Non-vegetarian','Organic','Regular'],shelfLife:['3 months','6 months','9 months','12 months']};const sourceProducts=user?.role==='location-admin'?products:catalogProducts;const values=sourceProducts.flatMap((product)=>{const value=product[key];return key==='tags'?(Array.isArray(value)?value:String(value||'').split(',')):Array.isArray(value)?value:[value];});return [...new Set([...(presets[key]||[]),...values].map((value)=>String(value||'').trim()).filter(Boolean))].sort((left,right)=>left.localeCompare(right));};
  const renderPasswordField=(props)=><PasswordField {...props}/>;
  const allStores=knownStores(); const allProducts=catalogProducts;
  const orders=['orders','reports','dashboard'].includes(active)?records:scopeRecords(orderStore.list(),user,allStores,allProducts); const stores=scopeRecords(allStores,user,allStores,allProducts); const assignedStoreIds=new Set(stores.map((store)=>String(store.id))); const locationProductIds=new Set(catalogStoreProducts.filter((mapping)=>assignedStoreIds.has(String(mapping.storeId))&&mapping.available!==false).map((mapping)=>String(mapping.productId))); const products=user?.role==='location-admin'?allProducts.filter((product)=>(sameText(product.ownerLocation,user.location)||[product.id,product.productId].some((id)=>id!=null&&locationProductIds.has(String(id))))&&product.globalProduct!==true&&product.fulfillmentType!=='global'&&product.deliveryMethod!=='global'):scopeRecords(allProducts,user,allStores,allProducts); const inventory=inventoryRecords; const scopedCategories=user?.role==='location-admin'?catalogCategories.filter((category)=>products.some((product)=>String(product.categoryId||product.category?.id||'')===String(category.id)||sameText(product.categoryName||product.category?.name||product.category,category.name))):catalogCategories;
  const managerMappedProductIds=new Set(catalogStoreProducts.filter((mapping)=>String(mapping.storeId)===String(managerStoreId())&&mapping.available!==false).map((mapping)=>String(mapping.productId)));
  const reportProducts=user?.role==='store-manager'?allProducts.filter((product)=>managerMappedProductIds.has(String(product.id))):products;
  const reportInventory=user?.role==='store-manager'?inventory.filter((item)=>String(item.storeId)===String(managerStoreId())):inventory;
  const importInventoryData=async(items)=>{if(!Array.isArray(items)||!items.length)throw new Error('Import file must contain a non-empty JSON array.');if(items.length>500)throw new Error('Import up to 500 inventory rows at a time.');let imported=0;setLoading(true);try{for(const item of items){if(!item?.productId||!item?.storeId)throw new Error(`Row ${imported+1} needs productId and storeId.`);await createInventory(toInventoryCreatePayload(item));imported+=1;}await load();setMessage(`Imported ${imported} inventory records.`);}catch(error){setMessage(imported?`Imported ${imported} rows before the import stopped: ${error.message}`:error.message);throw error;}finally{setLoading(false);}};  const exportData=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(filtered,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`${active}-export.json`;a.click();URL.revokeObjectURL(url);};
  const submitStaffPasswordReset=async()=>{setPasswordResetError('');if(String(resetPassword).length<8||String(resetPassword).length>100){setPasswordResetError('Password must be between 8 and 100 characters.');return;}if(resetPassword!==resetPasswordConfirm){setPasswordResetError('Passwords do not match.');return;}setSaving(true);try{const targetRole=({'delivery-partner':'Delivery Partner','global-admin':'Global Admin','location-admin':'Location Admin','store-manager':'Store Manager'})[passwordResetTarget?.staffRole]||'Staff';await orgAccessService.resetManagedStaffPassword(passwordResetTarget.orgAccessUserId||passwordResetTarget.backendUserId||passwordResetTarget.id,resetPassword);setPasswordResetTarget(null);setResetPassword('');setResetPasswordConfirm('');setMessage(`${targetRole} password reset successfully. Existing sessions have been signed out.`);}catch(error){setPasswordResetError(error.message||'Unable to reset this staff password.');}finally{setSaving(false);}};  const visibleFormFields=(schemas[active]||[]).filter(([key])=>(active!=='users'||user?.role!=='location-admin'||key!=='location')&&(active!=='users'||form.role==='store-manager'||!['storeName','storeLocation','storeAddress'].includes(key))&&(active!=='users'||form.role!=='store-manager'||!String(form.store||'').trim()||!['storeName','storeLocation','storeAddress'].includes(key))&&(active!=='users'||user?.role!=='location-admin'||dialog!=='edit'||['name','status'].includes(key))&&(active!=='users'||user?.role!=='location-admin'||dialog==='edit'||!['storeName','storeLocation','storeAddress'].includes(key))&&(active!=='users'||dialog!=='edit'||key!=='password')&&(active!=='users'||dialog==='edit'||key!=='location'||form.role!=='global-admin')&&(active!=='users'||dialog==='edit'||key!=='store'||form.role==='store-manager'&&(user?.role==='location-admin'||Boolean(form.location)))&&(active!=='stores'||user?.role==='store-manager'||!['currentPassword','newPassword'].includes(key))&&(active!=='notifications'||key!=='store'||form.audience==='Store')&&(active!=='notifications'||key!=='location'||['Location','Delivery Partner','Store'].includes(form.audience))).map((field)=>active==='users'&&field[0]==='role'?[field[0],field[1],field[2],field[3],STAFF_FORM_ROLES[user?.role]||MANAGEABLE_ROLES[user?.role]||field[4]]:active==='products'&&field[0]==='status'&&user?.role==='location-admin'?[field[0],'Location availability','select',true,['Active','Inactive']]:field);

  if(['super-admin','global-admin'].includes(user?.role)&&location.pathname.includes('/orders/assign/')) return <GlobalStoreAssignment orderId={decodeURIComponent(location.pathname.split('/').at(-1))}/>;
  if(['super-admin','global-admin','location-admin','store-manager'].includes(user?.role)&&location.pathname.includes('/orders/delivery/')) return <DeliveryPartnerAssignment orderId={decodeURIComponent(location.pathname.split('/').at(-1))}/>;
  if(!canAccessModule(user?.role,active)) return <Box p={4}><Typography variant="h5">Access denied</Typography><Typography color="text.secondary">Your {ROLE_LABELS[user?.role]} role cannot access this module.</Typography><Button onClick={()=>navigate('/admin/dashboard')}>Dashboard</Button></Box>;
  return <Box className={`admin-shell ${collapsed?'admin-collapsed':''}`}><Box className="admin-sidebar" component="nav"><Box className="admin-brand"><img src={logo} alt="Spices and Pickles"/><Box><Typography variant="h6">{ROLE_LABELS[user?.role]} Portal</Typography><Typography variant="caption">{user?.store || user?.location || 'All locations'}</Typography></Box><IconButton onClick={()=>setCollapsed((value)=>!value)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}>{collapsed?<MenuIcon/>:<ChevronLeftIcon/>}</IconButton></Box><Box className="admin-nav-scroll">{user?.role==='store-manager' ? storeManagerNavItems.map(([id,label,Icon,path])=><Tooltip key={id} title={collapsed?label:''} placement="right"><Button className={active===id?'admin-nav-active':''} fullWidth startIcon={<Icon/>} onClick={()=>{if(path==='logout'){logout();navigate('/team-login');}else{navigate(path);}}}><span>{label}</span></Button></Tooltip>) : navGroups.map(([group,items])=>{const allowed=items.filter((name)=>visibleModules.includes(name));return allowed.length?<Box className="admin-nav-group" key={group}><Typography>{group}</Typography>{allowed.map((name)=><Tooltip key={name} title={collapsed?titles[name]:''} placement="right"><Button className={active===name?'admin-nav-active':''} fullWidth startIcon={navIcons[name]} onClick={()=>navigate(`/admin/${name}`)}><span>{titles[name]}</span></Button></Tooltip>)}</Box>:null})}</Box><Button className="admin-customer-link" onClick={()=>navigate('/home')}>View Customer App</Button></Box><Box className="admin-workspace admin-main" component="main"><Box className="admin-topbar"><Box className="admin-topbar-title"><IconButton onClick={()=>setCollapsed((value)=>!value)}><MenuIcon/></IconButton><span>{ROLE_LABELS[user?.role]} / <strong>{titles[active]}</strong></span></Box><Box className="admin-topbar-actions"><Box className="admin-global-search"><SearchIcon/><InputBase placeholder="Search portal" value={query} onChange={(event)=>setQuery(event.target.value)}/></Box><IconButton onClick={()=>navigate('/admin/notifications')} aria-label="Notifications"><NotificationsNoneOutlinedIcon/></IconButton><Button className="admin-profile-button" onClick={()=>setProfileOpen((value)=>!value)}><Avatar>{(user?.name||'A')[0]}</Avatar><span>{user?.name||'Admin'}</span></Button>{profileOpen&&<Box className="admin-profile-menu"><Button onClick={()=>user?.role==='store-manager'?navigate('/store-manager/profile'):openProfileDialog()}>Profile & Settings</Button>{canAccessModule(user?.role,'security')&&<Button onClick={()=>navigate('/admin/security')}>Security</Button>}<Button onClick={()=>navigate('/home')}>Customer App</Button><Button color="error" onClick={()=>{logout();navigate('/team-login');}}>Sign out</Button></Box>}</Box></Box><Box className="admin-page-heading"><Box><Typography variant="h4">{active==='inventory'&&<Inventory2OutlinedIcon sx={{fontSize:27,verticalAlign:'middle',mr:1,color:'#087451'}}/>}{active==='dashboard'?`Welcome back, ${user?.name||'Admin'}`:titles[active]}</Typography><Typography>{active==='dashboard'?`Live operational data for ${user?.store || user?.location || 'the full business'}.`:`Manage ${titles[active].toLowerCase()} within your assigned scope.`}</Typography></Box><Button variant="outlined" onClick={()=>navigate('/home')}>View Customer App</Button></Box>{loading&&<BrandLoader size="medium" label={`Loading ${titles[active]}...`}/>}
    {active==='dashboard'&&<AdminDashboardPage user={user} orders={orders} products={products} inventory={inventory} stores={stores} locations={dashboardLocations} customerTotal={dashboardCustomerTotal} customerError={dashboardCustomerError} ordersError={dashboardOrdersError} inventoryError={dashboardInventoryError} metricsLoaded={dashboardMetricsLoaded} canViewCustomers={canViewCustomerMetrics} orderTotal={orderTotal} onViewOrders={canAccessModule(user?.role,'orders')?()=>navigate('/admin/orders'):undefined} onViewInventory={canAccessModule(user?.role,'inventory')?()=>navigate('/admin/inventory'):undefined} onViewStores={canAccessModule(user?.role,'stores')?()=>navigate('/admin/stores'):undefined} onViewLocations={canAccessModule(user?.role,'locations')?()=>navigate('/admin/locations'):undefined}/> }
    {active==='reports'&&<AdminReports orders={orders} customerTotal={dashboardCustomerTotal} customerError={dashboardCustomerError} showCustomerMetric={canViewCustomerMetrics} locationScope={user?.role==='location-admin'?user.location:''} storeScopeId={user?.role==='store-manager'?managerStoreId():''} products={reportProducts} storeProductMappings={catalogStoreProducts} inventory={reportInventory} stores={user?.role==='store-manager'?stores.filter((store)=>String(store.id)===String(managerStoreId())):stores} loading={loading} error={reportOrdersError} onRetry={()=>load().catch(()=>{})}/>}
    {active==='banners'&&<AdminBannersPage records={records} visibleRecords={shown} filteredCount={filtered.length} page={page} pages={pages} setPage={setPage} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} sort={sort} setSort={setSort} onView={(record)=>open('view',record)} onEdit={(record)=>open('edit',record)} onToggle={toggle} onDelete={(record)=>setConfirm(record)} onCreate={()=>open('create')} onExport={exportData}/>}
    {active==='reviews'&&<AdminReviewsPanel role={user?.role}/>}
    {active==='inventory'&&<AdminInventoryPage records={inventory} stores={stores} locations={adminLocationLookupOptions(adminLocationOptions,stores)} categories={(user?.role==='location-admin'?scopedCategories:catalogCategories).map((category)=>category.name||category)} stockBusy={stockBusy} onView={(record)=>open('view',record)} onAdjust={(record)=>open(record.id?'edit':'create',record)} onStock={stock} onCreate={()=>open('create')} onExport={exportData} onImportData={importInventoryData}/>}    {active==='delivery'&&user?.role!=='store-manager'&&<AdminDeliveryPartners role={user?.role} location={user?.location} stores={knownStores()}/>}{!['dashboard','reports','reviews','inventory','locations','users','stores','products','categories','orders','banners'].includes(active)&&!(active==='delivery'&&user?.role!=='store-manager')&&<Box className={active==='banners'?'admin-banners-page':''} sx={{bgcolor:'white',p:2,borderRadius:2}}><Box className={active==='banners'?'admin-banners-toolbar':''} sx={{display:'flex',gap:1,flexWrap:'wrap',mb:2}}><TextField size="small" label={active==='orders'?'Search or paste order ID':'Search'} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/>{active==='orders'&&<Button variant="outlined" onClick={fetchOrderSearch}>Fetch Order</Button>}<Select size="small" value={statusFilter} onChange={e=>applyStatusFilterChange({value:e.target.value,role:user?.role,setStatusFilter,setPage})}>{statuses.map(s=><MenuItem key={s} value={s}>{s}</MenuItem>)}</Select><Select size="small" value={sort} onChange={e=>setSort(e.target.value)}><MenuItem value="newest">Newest</MenuItem><MenuItem value="oldest">Oldest</MenuItem><MenuItem value="name">Name</MenuItem></Select>{active==='products'&&user?.role==='location-admin'?<><Button variant="contained" onClick={()=>open('create')}>Create Product</Button><Button variant="outlined" onClick={()=>{setMappingProductId('');setProductMappingsError('');setDialog('select-map-product');}}>Map Product</Button></>:!(user?.role==='store-manager'&&['products','banners','coupons'].includes(active))&&!['orders','audit-logs','customers'].includes(active)&&(active!=='payments'||['super-admin','global-admin'].includes(user?.role))&&<Button variant="contained" onClick={()=>open('create')}>{active==='locations'?'Create Location':active==='payments'?'Record Pending Payment':'Create'}</Button>}{active==='customers'&&<Button onClick={()=>load().catch(()=>{})}>Retry</Button>}{active!=='customers'&&<Button onClick={exportData}>Export</Button>}</Box>{customerLoadError&&<Alert severity="error" sx={{mb:2}}>{customerLoadError}</Alert>}{active==='products'&&orphanInventoryProductCount>0&&<Alert severity="warning" sx={{mb:2}}>{orphanInventoryProductCount} product {orphanInventoryProductCount===1?'ID is':'IDs are'} present in inventory but missing from the catalog. Inventory stock records do not create product records. Recreate the products in this page before assigning new stock.</Alert>}{message&&!customerLoadError&&<Typography role="status" color="#075F40" mb={2}>{message}</Typography>}{active==='payments'&&<Alert severity="info" sx={{mb:2}}>Manual entries are saved as Pending. This form does not mark a payment as received.</Alert>}{shown.length===0?<Typography color="text.secondary">{active==='payments'?'No payment records match this filter.':user?.role==='store-manager'&&['banners','coupons'].includes(active)?'No records are available to this Store Manager account under the current permissions.':'No matching records. Use Create to add the first record.'}</Typography>:shown.map(record=><Box key={record.id} className={active==='banners'?'admin-banner-row':active==='stores'&&isGlobalStore(record)?'admin-global-store-row':undefined} sx={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:2,p:1.5,borderBottom:'1px solid #e2e8f0',...(active==='stores'&&isGlobalStore(record)?{border:'2px solid #c99a2e',borderRadius:2,mb:1,background:'linear-gradient(110deg,#fffdf5,#ffffff)',boxShadow:'0 2px 8px rgba(148,112,25,.12)'}:{})}}><Box>{(record.image||record.logoUrl)&&<SafeProductImage src={record.image||record.logoUrl} fallback={active==='banners'?bannerImageFor(record):active==='products'?productImageFor(record):active==='categories'?categoryImageFor(record):logo} alt="" style={{width:44,height:44,objectFit:'cover',borderRadius:6,float:'left',marginRight:10}}/>}<Typography fontWeight={700}>{record.orderNumber||record.name||record.title||record.id}</Typography><Typography variant="body2" color="text.secondary">{active==='orders'?[record.sourceStore||record.store,record.deliveryLabel||record.estimatedDelivery,record.fulfillment?.status?`Fulfillment ${record.fulfillment.status}`:'',record.shipment?.status?`Shipment ${record.shipment.status}`:''].filter(Boolean).join(' ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¢ ')||record.status:record.phone||record.sku||record.email||record.city||record.type||record.status||record.action||record.message||record.id||'Local record'}</Typography>{active==='customers'&&<Typography variant="caption" color="text.secondary">Orders placed: {record.orderCount==null?'Unavailable':record.orderCount}</Typography>}{active==='orders'&&record.deliveryPartner&&<Typography variant="caption" color="text.secondary">Assigned to {record.deliveryPartner.name} ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¢ {record.deliveryPartner.vehicleNumber}</Typography>}</Box><Box sx={{display:'flex',gap:.5,flexWrap:'wrap'}}>{active!=='notifications'&&(user?.role!=='store-manager'||active!=='products')&&<Button onClick={()=>open('view',record)}>View</Button>}{active==='orders'?<><Select size="small" value={ORDER_STATUSES.includes(getOrderStatus(record))?getOrderStatus(record):''} onChange={e=>orderStatus(record,e.target.value)} disabled={isGlobalOrder(record)&&user?.role!=='global-admin'}>{ORDER_STATUSES.map(s=><MenuItem key={s} value={s}>{s}</MenuItem>)}</Select>{!isGlobalOrder(record)&&getOrderStatus(record)==='CREATED'&&<Button disabled={workflowBusy===`${record.id}:CONFIRM`} onClick={()=>serviceWorkflow(record,'CONFIRM')}>Accept</Button>}{!isGlobalOrder(record)&&['CONFIRMED','PROCESSING','SHIPPED'].includes(record.status)&&<Button disabled={workflowBusy===`${record.id}:PACKING`} onClick={()=>serviceWorkflow(record,'PACKING')}>Pack</Button>}{!isGlobalOrder(record)&&['CONFIRMED','PROCESSING'].includes(record.status)&&<Button disabled={workflowBusy===`${record.id}:READY`} onClick={()=>serviceWorkflow(record,'READY')}>Ready</Button>}{!isGlobalOrder(record)&&['CONFIRMED','PROCESSING'].includes(record.status)&&<Button disabled={workflowBusy===`${record.id}:SHIP`} onClick={()=>serviceWorkflow(record,'SHIP')}>Ship</Button>}{!isGlobalOrder(record)&&record.status==='SHIPPED'&&<Button disabled={workflowBusy===`${record.id}:OUT_FOR_DELIVERY`} onClick={()=>serviceWorkflow(record,'OUT_FOR_DELIVERY')}>Out</Button>}{!isGlobalOrder(record)&&record.status==='SHIPPED'&&<Button disabled={workflowBusy===`${record.id}:DELIVER`} onClick={()=>serviceWorkflow(record,'DELIVER')} variant="contained">Delivered</Button>}<Button variant="contained" startIcon={<LocalShippingOutlinedIcon/>} onClick={()=>setAssignment(record)}>Assign</Button><Button color="error" onClick={()=>setConfirm({...record,orderReject:true})}>Reject</Button></>:active==='inventory'?<><Button disabled={stockBusy===`${record.id}:increase:10`} onClick={()=>stock(record,'increase',10,'Manual stock in')}>Stock +10</Button><Button disabled={stockBusy===`${record.id}:decrease:1`} onClick={()=>stock(record,'decrease',1,'Manual stock out')}>Stock -1</Button><Button onClick={()=>open('edit',record)}>Adjust</Button></>:active==='products'&&user?.role==='location-admin'?<>{sameText(record.ownerLocation,user.location)?<><Button onClick={()=>open('edit',record)}>Edit</Button><Button onClick={()=>toggle(record)}>{record.status==='Inactive'?'Make available':'Make unavailable'}</Button>{!(active==='users'&&user?.role==='location-admin')&&<Button color="error" onClick={()=>setConfirm(record)}>Delete</Button>}</>:null}<Button onClick={()=>openProductMappings(record)}>Manage stores</Button></>:active==='products'&&user?.role==='store-manager'?<Button onClick={()=>open('view',record)}>View</Button>:active==='notifications'?<Button onClick={()=>open('view',record)}>View</Button>:active!=='audit-logs'&&active!=='customers'&&active!=='payments'&&<>{!(active==='categories'&&user?.role==='location-admin')&&!(active==='stores'&&isGlobalStore(record))&&<Button onClick={()=>open('edit',record)}>Edit</Button>}{['products','coupons'].includes(active)&&<Button onClick={()=>duplicate(record)}>Duplicate</Button>}{active==='users'&&['global-admin','location-admin','store-manager'].includes(record.role)&&user?.role==='super-admin'&&<Button onClick={()=>{setPasswordResetTarget({...record,staffRole:record.role});setResetPassword('');setResetPasswordConfirm('');setPasswordResetError('');}}>Reset password</Button>}{!(active==='categories'&&user?.role==='location-admin')&&!(active==='stores'&&isGlobalStore(record))&&<Button onClick={()=>toggle(record)}>{record.status==='Inactive'||record.status==='Blocked'?'Activate':'Deactivate'}</Button>}{!(active==='users'&&user?.role==='location-admin')&&!(active==='categories'&&user?.role==='location-admin')&&!(active==='stores'&&isGlobalStore(record))&&<Button color="error" onClick={()=>setConfirm(record)}>Delete</Button>}</>}</Box></Box>)}<Box sx={{display:'flex',justifyContent:'center',gap:1,mt:2}}><Button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</Button><Typography sx={{pt:1}}>Page {page} of {pages}</Typography><Button disabled={page===pages} onClick={()=>setPage(p=>p+1)}>Next</Button></Box></Box>}
    {active==='locations'&&<AdminLocationsPage records={records} stores={stores} products={products} orders={orders} onView={(record)=>open('view',record)} onEdit={(record)=>open('edit',record)} onToggle={toggle} onDelete={(record)=>setConfirm(record)} onCreate={()=>open('create')} onExport={exportData}/>}
    {active==='stores'&&<AdminStoresPage records={stores} locations={adminLocationLookupOptions(adminLocationOptions,stores)} onView={(record)=>open('view',record)} onEdit={(record)=>open('edit',record)} onCreate={()=>open('create')} onExport={exportData} onToggle={toggle} onDelete={(record)=>setConfirm(record)}/>}
    {active==='categories'&&<AdminCategoriesPage records={records} products={categoryCountProducts ?? products} stores={stores} mappings={user?.role==='location-admin'?catalogStoreProducts.filter((mapping)=>assignedStoreIds.has(String(mapping.storeId))):catalogStoreProducts} onView={(record)=>open('view',record)} onEdit={user?.role==='location-admin'?undefined:(record)=>open('edit',record)} onToggle={user?.role==='location-admin'?undefined:toggle} onDelete={user?.role==='location-admin'?undefined:(record)=>setConfirm(record)} onCreate={user?.role==='location-admin'?undefined:()=>open('create')} onExport={exportData}/>}
    {active==='orders'&&<AdminOrdersPage records={orders} statuses={statuses} stores={stores} userRole={user?.role} loading={loading} message={message} onView={(record)=>open('view',record)} onFetch={fetchOrderSearch} onStatusChange={orderStatus} onAccept={(record)=>serviceWorkflow(record,'CONFIRM')} onReject={(record)=>setConfirm({...record,orderReject:true})} onAssign={setAssignment} onWorkflow={serviceWorkflow} onExport={exportData} canAssign={canAccessModule(user?.role,'delivery')}/>}
    {active==='products'&&<AdminProductsPage locations={adminLocationLookupOptions(adminLocationOptions,stores)} records={records} categories={user?.role==='location-admin'?scopedCategories:catalogCategories} stores={stores} inventory={inventory} mappings={user?.role==='location-admin'?catalogStoreProducts.filter((mapping)=>assignedStoreIds.has(String(mapping.storeId))):catalogStoreProducts} onView={(record)=>open('view',record)} onEdit={(record)=>open('edit',record)} onDuplicate={duplicate} onToggle={toggle} onDelete={(record)=>setConfirm(record)} onCreate={()=>open('create')} onExport={exportData} onImport={()=>setMessage('Product import is available through catalog import.')} onManageStores={user?.role==='location-admin'?openProductMappings:undefined} locationScoped={user?.role==='location-admin'}/>}
    {active==='users'&&<AdminUsersPage records={records} locations={adminLocationLookupOptions(adminLocationOptions,stores)} stores={stores} onView={(record)=>open('view',record)} onEdit={(record)=>open('edit',record)} onCreate={()=>open('create')} onExport={exportData} onToggle={toggle} onDelete={user?.role==='location-admin'?undefined:(record)=>setConfirm(record)} onResetPassword={(record)=>{if(['global-admin','location-admin','store-manager'].includes(record.role)&&user?.role==='super-admin'){setPasswordResetTarget({...record,staffRole:record.role});setResetPassword('');setResetPasswordConfirm('');setPasswordResetError('');}}}/>}
    </Box><Dialog open={Boolean(dialog)} onClose={()=>setDialog(null)} fullWidth maxWidth="md"><DialogTitle>{dialog==='mapping'?'Manage store mappings':dialog==='select-map-product'?'Select product to map':dialog==='view'?'Details':dialog==='edit'?'Edit':active==='payments'?'Record Pending Payment':'Create'} {dialog==='mapping'?form.name:active==='payments'?'':titles[active]}</DialogTitle><DialogContent sx={{display:'grid',gridTemplateColumns:{md:'1fr 1fr'},gap:2,pt:'12px !important'}}>{(profileErrors.form||message)&&(dialog!=='view'||active==='orders')&&<Alert severity="error" sx={{gridColumn:'1 / -1'}}>{profileErrors.form||message}</Alert>}{active==='users'&&user?.role==='location-admin'&&dialog==='edit'&&<Alert severity='info' sx={{gridColumn:'1 / -1'}}>Location Admins can edit a Store ManagerÃ¢â‚¬â„¢s name and account status. Login details and store assignment are managed by Super Admin.</Alert>}{dialog==='select-map-product'&&<Autocomplete options={catalogProducts.filter((product)=>String(product.status||'ACTIVE').toUpperCase()==='ACTIVE')} getOptionLabel={(product)=>String(product.name||product.title||product.id)+' ('+product.id+')'} value={catalogProducts.find((product)=>String(product.id)===String(mappingProductId))||null} onChange={(_,value)=>setMappingProductId(value?.id||'')} renderInput={(params)=><TextField {...params} label="Catalog product" helperText={productMappingsError||'Select a product to map to one or more stores in your assigned location.'}/>} sx={{gridColumn:'1 / -1'}}/>}{dialog==='mapping'||dialog==='select-map-product'?null:dialog==='view'&&active==='inventory'?renderInventoryDetails():dialog==='view'&&active==='customers'?<AdminCustomerDetails customer={form} orders={customerDetailOrders} addresses={customerDetailAddresses} reviews={customerDetailReviews} loading={customerDetailLoading} error={customerDetailError} addressError={customerAddressError} reviewsError={customerReviewsError}/>:dialog==='view'&&active==='notifications'?<Box sx={{gridColumn:'1 / -1',display:'grid',gap:1.5}}><Typography variant="h6" fontWeight={800}>Notification details</Typography><Box sx={{display:'grid',gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'},gap:1.5}}>{notificationDetailFields(form).map(([label,value])=><Box key={label} sx={{p:1.5,border:'1px solid #d8e4df',borderRadius:1.5,gridColumn:['Message','Failure reason'].includes(label)?'1 / -1':undefined,backgroundColor:['Delivery status','Failure reason'].includes(label)?'#f7faf9':'#fff'}}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography sx={{wordBreak:'break-word',whiteSpace:'pre-line'}}>{formatAdminOrderDetailValue(label,value)}</Typography></Box>)}</Box></Box>:dialog==='view'?Object.entries(form).filter(([key])=>!['id','password'].includes(key)&&!key.startsWith('_')).map(([key,value])=><Box key={key}><Typography variant="caption" color="text.secondary">{key}</Typography>{String(value).startsWith('data:image')?<img src={value} alt={key} style={{maxWidth:180,display:'block'}}/>:<Typography sx={{wordBreak:'break-word',whiteSpace:'pre-line'}}>{formatAdminOrderDetailValue(key,value)}</Typography>}</Box>):visibleFormFields.map(([key,label,type='text',required,options])=><Box key={key} sx={['osmLocation','radiusMap','checks','locationMap','notificationAudienceSelect'].includes(type)?{gridColumn:'1 / -1'}:undefined}>{active==='inventory'?renderInventoryField(key,label,type,required,options):type==='notificationAudienceSelect'?<Autocomplete multiple options={NOTIFICATION_RECIPIENT_GROUPS} loading={notificationCustomersLoading} getOptionLabel={(group)=>group.name} isOptionEqualToValue={(left,right)=>left.id===right.id} value={NOTIFICATION_RECIPIENT_GROUPS.filter((group)=>(form.recipientGroups||[]).includes(group.id))} onChange={(_,value,reason,details)=>{const selectedIds=value.map((group)=>group.id);const recipientGroups=reason==='selectOption'&&details?.option?.id==='ALL_CUSTOMERS'?['ALL_CUSTOMERS']:selectedIds.filter((id)=>id!=='ALL_CUSTOMERS');setForm(current=>({...current,recipientGroups:recipientGroups.length?recipientGroups:selectedIds.includes('ALL_CUSTOMERS')?['ALL_CUSTOMERS']:[]}));if(errors.recipientGroups)setErrors(current=>({...current,recipientGroups:''}));}} renderInput={(params)=><TextField {...params} label={label} placeholder='All customers or select order groups' required error={Boolean(errors.recipientGroups)} helperText={errors.recipientGroups||'All customers is selected by default. You can choose one or more order groups.'}/>} sx={{gridColumn:'1 / -1'}}/>:type==='radiusMap'?renderDeliveryZoneMap():type==='checks'?<Box><Typography fontWeight={700} mb={1}>{label}</Typography><Box sx={{display:'flex',gap:1,flexWrap:'wrap'}}>{options.map((option)=>{const checked=(form[key]||[]).includes(option);return <Button key={option} variant={checked?'contained':'outlined'} onClick={()=>setForm({...form,[key]:checked?(form[key]||[]).filter((item)=>item!==option):[...(form[key]||[]),option]})}>{option}</Button>;})}</Box>{errors[key]&&<Typography variant="caption" color="error">{errors[key]}</Typography>}</Box>:type==='locationMap'?(dialog==='view'?<Typography sx={{gridColumn:'1 / -1'}}>Saved coordinates: {form.latitude||'ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â'}, {form.longitude||'ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â'}</Typography>:<LocationMapPicker latitude={form.latitude} longitude={form.longitude} onCoordinatesChange={(latitude,longitude)=>setForm(current=>({...current,latitude,longitude}))} onApplyAddress={(place)=>{applyStoreLocation(place);applyStoreAddress(place);}}/>):type==='osmLocation'?renderStoreLocationPicker():type==='lookup'&&active==='stores'&&key==='location'?<Autocomplete options={adminLocationLookupOptions(adminLocationOptions,[])} value={form.location||null} onChange={(_,value)=>{setForm({...form,location:value||''});if(errors.location)setErrors(current=>({...current,location:''}));}} disabled={user?.role==='location-admin'} renderInput={(params)=><TextField {...params} label={label} placeholder="Select location" required error={Boolean(errors.location)} helperText={errors.location||'Assign this store under an existing location.'}/>} />:type==='locationSelect'&&active==='notifications'?<FormControl fullWidth><InputLabel id="notification-location-label">{label}</InputLabel><Select labelId="notification-location-label" label={label} value={form.location||''} onChange={(event)=>setForm({...form,location:event.target.value,store:''})}><MenuItem value="ALL">All locations</MenuItem>{adminLocationOptions.map((location)=><MenuItem key={location.id||location.name} value={location.name}>{location.name}</MenuItem>)}</Select></FormControl>:type==='locationSelect'&&active==='notifications'?<FormControl fullWidth><InputLabel id="notification-location-label">{label}</InputLabel><Select labelId="notification-location-label" label={label} value={form.location||''} onChange={(event)=>setForm({...form,location:event.target.value,store:''})}><MenuItem value="ALL">All locations</MenuItem>{adminLocationOptions.map((location)=><MenuItem key={location.id||location.name} value={location.name}>{location.name}</MenuItem>)}</Select></FormControl>:type==='lookup'&&active==='users'&&key==='location'?<Autocomplete options={userLocationOptions} value={form.location||null} onChange={(_,value)=>handleUserLocationChange(value||'')} renderInput={(params)=><TextField {...params} label={label} placeholder="Select location"/>}/>:type==='lookup'&&active==='users'&&key==='store'?<Autocomplete options={userStoreOptions} getOptionLabel={(store)=>store.name||''} value={userStoreOptions.find((store)=>sameText(store.name,form.store))||null} onChange={(_,value)=>{setForm((current)=>({...current,store:value?.name||'',storeId:value?.id||'',storeName:'',storeLocation:'',storeAddress:'',latitude:'',longitude:'',provider:'',providerPlaceId:'',providerOsmType:'',providerOsmId:'',locationAccuracyMeters:''}));if(errors.store)setErrors((current)=>({...current,store:''}));}} disabled={!form.location} renderInput={(params)=><TextField {...params} label={label} placeholder={form.location?'Select store':'Select location first'} error={Boolean(errors.store)} helperText={errors.store}/>} />:type==='lookup'?<Autocomplete freeSolo options={lookupOptions(key)} value={form[key]||''} onChange={(_,value)=>setForm({...form,[key]:value||''})} onInputChange={(_,value)=>setForm({...form,[key]:value})} renderInput={(params)=><TextField {...params} label={label} placeholder={`Search ${label.toLowerCase()}`}/>} />:type==='suggest'?<Autocomplete freeSolo options={active==='products'?productSuggestionOptions(key):[]} value={form[key]||''} onChange={(_,value)=>{setForm(current=>({...current,[key]:value||''}));if(errors[key])setErrors(current=>({...current,[key]:''}));}} onInputChange={(_,value,reason)=>{if(reason==='input')setForm(current=>({...current,[key]:value}));}} renderInput={(params)=><TextField {...params} label={label} placeholder={productSuggestionOptions(key).length?'Choose a suggestion or type a new value':''} />}/>:type==='select'?<Select fullWidth displayEmpty value={form[key]||''} onChange={e=>{if(active==='users'&&key==='role')handleUserRoleChange(e.target.value);else if(active==='users'&&key==='location')handleUserLocationChange(e.target.value);else if(active==='notifications'&&key==='audience')setForm({...form,audience:e.target.value,location:'ALL',store:''});else setForm({...form,[key]:e.target.value});}}><MenuItem value="" disabled>{label}</MenuItem>{options.map(option=><MenuItem key={option} value={option}>{option}</MenuItem>)}</Select>:type==='password'?renderPasswordField({fullWidth:true,label,required,autoComplete:key==='password'?'new-password':'current-password',value:form[key]||'',onChange:e=>setForm({...form,[key]:e.target.value}),error:Boolean(errors[key]),helperText:errors[key]}):type==='image'?<Box><TextField fullWidth label={label} placeholder="Paste a Google Drive image link" value={form[key]||''} onChange={event=>setForm({...form,[key]:normalizeImageUrl(event.target.value)})} error={Boolean(errors[key])} helperText={errors[key]||'Drive files need Anyone with the link viewer access. Preview loads through the Catalog Service.'}/>{form[key]&&<AdminImagePreview key={dialog+":"+normalizeImageUrl(form[key])} src={normalizeImageUrl(form[key])} alt={label+' preview'} />}</Box>:type==='images'?<Box><TextField fullWidth multiline minRows={3} label={label+' image URLs'} placeholder="Paste one image URL or Google Drive link per line" value={Array.isArray(form[key])?form[key].join('\n'):form[key]||''} onChange={event=>setForm({...form,[key]:event.target.value.split(/[,\n]+/).map(normalizeImageUrl).filter(Boolean)})} error={Boolean(errors[key])} helperText={errors[key]||'Drive files need Anyone with the link viewer access. Preview loads through the Catalog Service.'}/><Box sx={{display:'flex',gap:1,mt:1,flexWrap:'wrap'}}>{(Array.isArray(form[key])?form[key]:[]).map((src,index)=><img key={index} src={src} alt={label+' '+(index+1)} style={{width:70,height:55,objectFit:'cover'}}/>)}</Box></Box>:<TextField fullWidth label={label} required={required} type={type==='textarea'?'text':type==='url'?'text':type} placeholder={type==='url'?'/product-info/PRODUCT_ID or https://example.com':undefined} multiline={type==='textarea'} minRows={type==='textarea'?3:undefined} value={form[key]||''} onChange={e=>setForm({...form,[key]:type==='url'?e.target.value.replace(/[\\/\\s]+$/, ''):e.target.value})} error={Boolean(errors[key])} helperText={errors[key]||(type==='url'?'Use an in-app path such as /product-info/PRODUCT_ID or a full HTTP(S) URL.':'')}/>}</Box>)}{active==='products'&&(user?.role==='super-admin'&&dialog!=='view'||user?.role==='location-admin'&&['mapping','create','edit'].includes(dialog))&&<Box sx={{gridColumn:'1 / -1',border:'1px solid #d8e4df',borderRadius:2,p:2,display:'grid',gap:1.5}}><Typography fontWeight={700}>{user?.role==='location-admin'?'Store availability in your assigned location':'Store availability and pricing'}</Typography>{productMappingsError&&<Alert severity="error">{productMappingsError}</Alert>}<Autocomplete multiple options={[...(user?.role==='location-admin'&&['create','edit'].includes(dialog)?backendStores.filter((store)=>store.id&&sameText(store.location,user.location)):user?.role==='location-admin'?knownStores().filter((store)=>store.id&&sameText(store.location,user.location)):knownStores().filter((store)=>store.id)),...productMappings.filter((mapping)=>!knownStores().some((store)=>String(store.id)===String(mapping.storeId))).map((mapping)=>({id:mapping.storeId,name:mapping.storeName||mapping.storeId}))]} getOptionLabel={(store)=>`${store.name||store.id} (${store.id})`} value={productMappingStoreIds.map((storeId)=>knownStores().find((store)=>String(store.id)===storeId)||productMappings.find((mapping)=>String(mapping.storeId)===storeId)&&({id:storeId,name:productMappings.find((mapping)=>String(mapping.storeId)===storeId)?.storeName||storeId})).filter(Boolean)} onChange={(_,value)=>setProductMappingStoreIds(value.map((store)=>String(store.id)))} renderInput={(params)=><TextField {...params} label="Mapped stores" placeholder="Select stores" helperText={productMappingsLoading?'Loading current mappings...':user?.role==='location-admin'?'Only stores in your assigned location are available.':'Select stores to assign; remove a selection to unassign.'}/>} disabled={productMappingsLoading||saving}/>{productMappingStoreIds.map((storeId)=>{if(user?.role==='location-admin'&&['create','edit'].includes(dialog))return <Typography key={storeId} variant="body2">{knownStores().find((store)=>String(store.id)===storeId)?.name||storeId}: included in this location product.</Typography>;const mapping=productMappings.find((item)=>String(item.storeId)===storeId);if(!mapping)return <Typography key={storeId} variant="body2">{knownStores().find((store)=>String(store.id)===storeId)?.name||storeId}: will be assigned when saved.</Typography>;const edit=productMappingEdits[storeId]||{available:mapping.available!==false,priceOverride:mapping.priceOverride??''};return <Box key={storeId} sx={{display:'flex',alignItems:'center',gap:1,flexWrap:'wrap'}}><Typography sx={{minWidth:160}}>{mapping.storeName||storeId}</Typography><Button size="small" variant={edit.available?'contained':'outlined'} onClick={()=>setProductMappingEdits((current)=>({...current,[storeId]:{...edit,available:!edit.available}}))}>{edit.available?'Available':'Unavailable'}</Button><TextField size="small" type="number" label="Price override" value={edit.priceOverride} onChange={(event)=>setProductMappingEdits((current)=>({...current,[storeId]:{...edit,priceOverride:event.target.value}}))} inputProps={{min:0,step:'0.01'}} helperText="Leave blank for product price."/></Box>;})}</Box>}</DialogContent><DialogActions sx={{justifyContent:'space-between',gap:1,flexWrap:'wrap'}}>{active==='orders'&&dialog==='view'&&form.id&&<Box sx={{display:'flex',gap:.75,flexWrap:'wrap'}}>{!isGlobalOrder(form)&&getOrderStatus(form)==='CREATED'&&<Button disabled={workflowBusy===`${form.id}:CONFIRM`} onClick={()=>serviceWorkflow(form,'CONFIRM')}>Confirm</Button>}{!isGlobalOrder(form)&&<Button disabled={workflowBusy===`${form.id}:PACKING`} onClick={()=>serviceWorkflow(form,'PACKING')}>Pack</Button>}{!isGlobalOrder(form)&&<Button disabled={workflowBusy===`${form.id}:READY`} onClick={()=>serviceWorkflow(form,'READY')}>Ready</Button>}{!isGlobalOrder(form)&&<Button disabled={workflowBusy===`${form.id}:SHIP`} onClick={()=>serviceWorkflow(form,'SHIP')}>Ship</Button>}{!isGlobalOrder(form)&&<Button disabled={workflowBusy===`${form.id}:OUT_FOR_DELIVERY`} onClick={()=>serviceWorkflow(form,'OUT_FOR_DELIVERY')}>Out</Button>}{!isGlobalOrder(form)&&<Button variant="contained" disabled={workflowBusy===`${form.id}:DELIVER`} onClick={()=>serviceWorkflow(form,'DELIVER')}>Delivered</Button>}</Box>}<Box sx={{display:'flex',gap:1,ml:'auto'}}><Button onClick={()=>setDialog(null)}>Cancel</Button>{dialog==='select-map-product'&&<Button variant="contained" disabled={!mappingProductId} onClick={continueProductMapping}>Continue</Button>}{dialog!=='view'&&dialog!=='select-map-product'&&<Button variant="contained" disabled={saving} onClick={save}>{saving?'Saving...':'Save'}</Button>}</Box></DialogActions></Dialog><Dialog open={Boolean(passwordResetTarget)} onClose={()=>{if(!saving)setPasswordResetTarget(null);}} fullWidth maxWidth='sm'><DialogTitle>Reset {{'delivery-partner':'Delivery Partner','global-admin':'Global Admin','location-admin':'Location Admin','store-manager':'Store Manager'}[passwordResetTarget?.staffRole]||'Staff'} password</DialogTitle><DialogContent sx={{display:'grid',gap:2,pt:'12px !important'}}><Typography>Set a new password for {passwordResetTarget?.name||passwordResetTarget?.username}. The account stays assigned to its current location and store.</Typography>{passwordResetError&&<Alert severity='error'>{passwordResetError}</Alert>}<PasswordField label='New password' autoComplete='new-password' value={resetPassword} onChange={(event)=>setResetPassword(event.target.value)} helperText='Use 8 to 100 characters.'/><PasswordField label='Confirm new password' autoComplete='new-password' value={resetPasswordConfirm} onChange={(event)=>setResetPasswordConfirm(event.target.value)}/></DialogContent><DialogActions><Button disabled={saving} onClick={()=>setPasswordResetTarget(null)}>Cancel</Button><Button variant='contained' disabled={saving||!resetPassword||!resetPasswordConfirm} onClick={submitStaffPasswordReset}>{saving?'Resetting...':'Reset password'}</Button></DialogActions></Dialog><Dialog open={profileDialog} onClose={()=>setProfileDialog(false)} fullWidth maxWidth="md"><DialogTitle>Profile & Settings</DialogTitle><DialogContent sx={{display:'grid',gridTemplateColumns:{md:'1fr 1fr'},gap:2,pt:'12px !important'}}><TextField label="Name" value={profileForm.name||''} onChange={(e)=>setProfileForm({...profileForm,name:e.target.value})} error={Boolean(profileErrors.name)} helperText={profileErrors.name}/><TextField label="Email" type="email" disabled={user?.role==='super-admin'||user?.role==='global-admin'} value={profileForm.email||''} onChange={(e)=>setProfileForm({...profileForm,email:e.target.value})} error={Boolean(profileErrors.email)} helperText={profileErrors.email}/><TextField label="Mobile number" disabled={user?.role==='super-admin'||user?.role==='global-admin'} value={profileForm.mobile||''} onChange={(e)=>setProfileForm({...profileForm,mobile:e.target.value})}/><TextField label="Location" value={profileForm.location||''} disabled={user?.role==='super-admin'||user?.role==='global-admin'||user?.role==='location-admin'||user?.role==='store-manager'} onChange={(e)=>setProfileForm({...profileForm,location:e.target.value})}/>{user?.role==='store-manager'&&<><TextField label="Store name" value={profileForm.store||''} onChange={(e)=>setProfileForm({...profileForm,store:e.target.value})} error={Boolean(profileErrors.store)} helperText={profileErrors.store}/><TextField label="Store phone number" value={profileForm.storePhone||''} onChange={(e)=>setProfileForm({...profileForm,storePhone:e.target.value})}/><TextField label="Store email" type="email" value={profileForm.storeEmail||''} onChange={(e)=>setProfileForm({...profileForm,storeEmail:e.target.value})}/><TextField label="Store address" multiline minRows={2} value={profileForm.storeAddress||''} onChange={(e)=>setProfileForm({...profileForm,storeAddress:e.target.value})}/><Select value={profileForm.delivery||'Yes'} onChange={(e)=>setProfileForm({...profileForm,delivery:e.target.value})}><MenuItem value="Yes">Delivery available</MenuItem><MenuItem value="No">Delivery unavailable</MenuItem></Select><Select value={profileForm.pickup||'Yes'} onChange={(e)=>setProfileForm({...profileForm,pickup:e.target.value})}><MenuItem value="Yes">Pickup available</MenuItem><MenuItem value="No">Pickup unavailable</MenuItem></Select></>}{user?.role!=='store-manager'&&<><Typography sx={{gridColumn:'1 / -1',fontWeight:800}}>Change password</Typography><PasswordField label="Current password" disabled={user?.role==='super-admin'||user?.role==='global-admin'} value={profileForm.currentPassword||''} onChange={(e)=>setProfileForm({...profileForm,currentPassword:e.target.value})} error={Boolean(profileErrors.form)} helperText={profileErrors.form}/><PasswordField label="New password" disabled={user?.role==='super-admin'||user?.role==='global-admin'} value={profileForm.newPassword||''} onChange={(e)=>setProfileForm({...profileForm,newPassword:e.target.value})} error={Boolean(profileErrors.newPassword)} helperText={profileErrors.newPassword}/><PasswordField label="Confirm password" disabled={user?.role==='super-admin'||user?.role==='global-admin'} value={profileForm.confirmPassword||''} onChange={(e)=>setProfileForm({...profileForm,confirmPassword:e.target.value})} error={Boolean(profileErrors.confirmPassword)} helperText={profileErrors.confirmPassword}/></>}</DialogContent><DialogActions><Button onClick={()=>setProfileDialog(false)}>Cancel</Button><Button variant="contained" disabled={saving} onClick={saveProfile}>{saving?'Saving...':'Save Profile'}</Button></DialogActions></Dialog><Dialog open={Boolean(assignment)} onClose={()=>setAssignment(null)} fullWidth maxWidth="sm"><DialogTitle>Assign delivery partner</DialogTitle><DialogContent><Typography mb={2}>Choose an active partner for {assignment?.id}.</Typography><Autocomplete options={collectionStore.list('delivery').filter((item)=>item.status==='Active')} getOptionLabel={(item)=>`${item.name} ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ${item.vehicleNumber||item.vehicle} (${item.location})`} value={collectionStore.list('delivery').find((item)=>item.id===partnerId)||null} onChange={(_,value)=>setPartnerId(value?.id||'')} renderInput={(params)=><TextField {...params} label="Search delivery partner"/>}/></DialogContent><DialogActions><Button onClick={()=>setAssignment(null)}>Cancel</Button><Button variant="contained" disabled={!partnerId} onClick={assignOrder}>Assign order</Button></DialogActions></Dialog><Dialog open={Boolean(confirm)} onClose={()=>setConfirm(null)}><DialogTitle>Confirm action</DialogTitle><DialogContent><Typography>{confirm?.orderReject?'Reject this order?':active==='users'?'Permanently delete this staff account and its staff memberships? This cannot be undone.':active==='products'&&user?.role==='location-admin'?'Permanently delete this location-owned product, its assigned stores, variants, and images? This cannot be undone.':'Delete this record? This action updates local data immediately.'}</Typography></DialogContent><DialogActions><Button onClick={()=>setConfirm(null)}>Cancel</Button><Button color="error" variant="contained" onClick={()=>confirm?.orderReject?(orderStatus(confirm,'CANCELLED'),setConfirm(null)):remove()}>Confirm</Button></DialogActions></Dialog></Box>;
};
export default AdminWorkspace;
