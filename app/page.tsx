// /* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import Script from 'next/script';
import dynamic from 'next/dynamic';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from './components/DocumentLink';
// Order tracking and reviews should not be downloaded during storefront startup.
const OrderStatusTimeline = dynamic(() => import('./components/OrderStatusTimeline'));
import ProductCard from './components/ProductCard';
import type { ReviewProduct } from './components/ReviewForm';
const ReviewForm = dynamic(() => import('./components/ReviewForm'));
import type { LocationSelection } from './components/LocationSelector';
// Location maps are not needed to view the storefront. Load this sizeable
// picker only after the customer explicitly opens the address dialog.
const LocationSelector = dynamic(() => import('./components/LocationSelector'), {
  ssr: false,
  loading: () => <div role="status" className="fixed inset-0 z-[120] grid place-items-center bg-white/95 text-sm font-semibold text-[#075e45]">Opening location picker…</div>,
});
import HomeBusinessHub from './components/HomeBusinessHub';
import GreenImpactBanner from './components/GreenImpactBanner';
import ReferenceArtwork from './components/ReferenceArtwork';
import { LanguageSwitcher, useCustomerLanguage } from './components/CustomerLanguageProvider';
import { 
  Mic, MapPin, Search, User, ChevronRight, Zap, Smartphone, 
  Tv, HeartHandshake, Plus, Minus, ShoppingBag, X, LogOut, Ticket, QrCode,
  Droplets, Wifi, Car, Landmark, ShieldCheck, PhoneCall, Phone, Package, Flame, BadgeCheck,
  History, ChevronDown, CheckSquare, Square, Clock, CheckCircle, Menu, Info, AlertCircle, BookUser, Truck, Receipt, Grid2X2, SlidersHorizontal,
  Crown, MessageCircle, Home, Share2, Bell
} from 'lucide-react';
import { customerSupabase } from './lib/browser-supabase';
import { readBrowserStorage, writeBrowserStorage, removeBrowserStorage, parseStoredArray } from './lib/safe-browser-storage';
import { isJagtialDeliveryCity } from './lib/service-scope';
import { catalogSearchScore, getCatalogSearchRecommendations, isCatalogSearchMatch, smartTextMatchScore } from './lib/catalog-search';
import { CUSTOMER_CATEGORY_DEFINITIONS, campaignMatchesCustomerCategory, categoryDefinition, productMatchesCustomerCategory } from './lib/catalog-categories';
import { isFreshThirtyMinuteCandidate, isIndiaReadyProduct } from './lib/fulfillment';
import { groupCartByFulfillment, marketplaceRecommendedScore, type MarketplaceSeller } from './lib/marketplace';
import { classifySupportCategory } from './lib/support-category';

const supabase = customerSupabase();
const SUPPORT_WHATSAPP_UI_ENABLED = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_UI_ENABLED === 'true';

const supportCategoryForIntent = classifySupportCategory;

const SERVICES = [
  { id: 'mobile', label: 'Prepaid', icon: <Smartphone size={28} strokeWidth={1.5}/>, color: 'bg-[#EEF7F1] text-[#075E45] group-hover:bg-[#075E45] group-hover:text-white', inputLabel: 'Mobile Number' },
  { id: 'electricity', label: 'Electricity', icon: <Zap size={28} strokeWidth={1.5}/>, color: 'bg-[#FEF3C7] text-[#D97706] group-hover:bg-[#F59E0B] group-hover:text-white', inputLabel: 'Consumer Number' },
  { id: 'dth', label: 'DTH', icon: <Tv size={28} strokeWidth={1.5}/>, color: 'bg-[#FFEDD5] text-[#EA580C] group-hover:bg-[#F97316] group-hover:text-white', inputLabel: 'DTH / VC Number' },
  { id: 'upi', label: 'UPI Tools', icon: <BadgeCheck size={28} strokeWidth={1.5}/>, color: 'bg-[#E0F2FE] text-[#0284C7] group-hover:bg-[#0EA5E9] group-hover:text-white', inputLabel: 'UPI ID or Mobile No.' },
  { id: 'pharmacy', label: 'Pharmacy', icon: <HeartHandshake size={28} strokeWidth={1.5}/>, color: 'bg-[#ECFDF5] text-[#059669] group-hover:bg-[#059669] group-hover:text-white', inputLabel: 'Search Medicines (e.g. Dolo 650)' },
  { id: 'fastag', label: 'FASTag', icon: <Car size={28} strokeWidth={1.5}/>, color: 'bg-[#D1FAE5] text-[#059669] group-hover:bg-[#10B981] group-hover:text-white', inputLabel: 'Vehicle Registration No.' },
  { id: 'lpg', label: 'Gas Booking', icon: <Package size={28} strokeWidth={1.5}/>, color: 'bg-[#FFE4E6] text-[#E11D48] group-hover:bg-[#E11D48] group-hover:text-white', inputLabel: 'Consumer Number / ID' },
  { id: 'gas', label: 'Piped Gas', icon: <Flame size={28} strokeWidth={1.5}/>, color: 'bg-[#FEE2E2] text-[#DC2626] group-hover:bg-[#EF4444] group-hover:text-white', inputLabel: 'Consumer Number' },
  { id: 'water', label: 'Water Bill', icon: <Droplets size={28} strokeWidth={1.5}/>, color: 'bg-[#CFFAFE] text-[#0891B2] group-hover:bg-[#06B6D4] group-hover:text-white', inputLabel: 'Account / Consumer No.' },
  { id: 'broadband', label: 'Broadband', icon: <Wifi size={28} strokeWidth={1.5}/>, color: 'bg-[#FAE8FF] text-[#C026D3] group-hover:bg-[#D946EF] group-hover:text-white', inputLabel: 'Subscriber / User ID' },
];

const SERVICE_SEARCH_TERMS: Record<string, string> = {
  mobile: 'prepaid mobile recharge phone topup top up plan plans jio airtel vi vodafone bsnl sim',
  electricity: 'electricity power current bill light bill consumer number',
  dth: 'dth tv television dish recharge tata play airtel digital sun direct',
  upi: 'upi qr payment vpa scan merchant cashback',
  pharmacy: 'pharmacy health medicine medicines medical prescription tablet',
  fastag: 'fastag toll vehicle recharge car',
  lpg: 'lpg gas cylinder booking indane bharat hp',
  gas: 'piped gas png connection bill',
  water: 'water bill municipal connection',
  broadband: 'broadband internet wifi fiber bill',
};

const SITE_SEARCH_SHORTCUTS = [
  { id: 'pay', label: 'Zeshu Pay', description: 'Discover recharge plans, bill categories and service availability — live bill payments not enabled', href: '/pay', terms: 'zeshu pay recharge bill electricity dth fastag prepaid utility' },
  { id: 'scanner', label: 'Scan QR', description: 'Open the Zeshu QR scanner', href: '/scanner', terms: 'qr scan scanner code merchant upi' },
  { id: 'app', label: 'Get Zeshu', description: 'Install Zeshu on your device', href: '/app', terms: 'app android install download mobile pwa home screen' },
  { id: 'policies', label: 'Policies & Trust', description: 'Refunds, privacy, terms and service information', href: '/policies', terms: 'policy policies refund cancellation privacy terms trust return' },
  { id: 'help', label: 'Help & Support', description: 'Ask Zeshu Assistant or contact support', href: '/help', terms: 'help support assistant ai chatbot customer care contact order ride courier travel refund payment problem issue' },
  { id: 'pharmacy', label: 'Zeshu Pharmacy', description: 'Verified local pharmacy partner pilot — no medicine orders or payments yet', href: '/pharmacy', terms: 'pharmacy pharmacies medicine chemist medical shop prescription refill health care wellness jagtial' },
  { id: 'partners', label: 'Brands & Partners', description: 'Sponsored campaigns and supplier partnerships', href: '/partners', terms: 'partner partners vendor supplier brand sponsor sponsored advertise advertising campaign' },
  { id: 'dine', label: 'Zeshu Dine', description: 'Request restaurant tables and pre-order food for an agreed serving time', href: '/dine', terms: 'restaurant restaurants reservation reserve table dining dine food order preorder meal lunch dinner breakfast eat out kitchen prep ready time wait free' },
  { id: 'fashion', label: 'Zeshu Fashion', description: 'Clothing, footwear and accessories from seller-owned inventory', href: '/fashion', terms: 'fashion clothing clothes saree sarees sari kurtis kurti women womens western wear men mens shirts t-shirts tshirts jeans kids kidswear footwear shoes sandals bags accessories jewellery jewelry watches' },
  { id: 'move', label: 'Move & Travel', description: 'Rides, courier, car share and travel', href: '/move', terms: 'move travel ride rides bike taxi auto cab car share carpool courier parcel delivery cargo porter bus train flight flights hotel hotels rental outstation' },
  { id: 'services', label: 'Zeshu Services', description: 'Jagtial home service menus and free quote requests', href: '/services', terms: 'services ac repair plumber electrician beautician mehndi makeup technician home maintenance' },
  { id: 'weddings', label: 'Zeshu Weddings', description: 'Wedding planning and venue enquiries', href: '/weddings', terms: 'wedding planner marriage hall mehndi bridal decor decorator catering event' },
  { id: 'interiors', label: 'Zeshu Interiors', description: 'Interior design, kitchens and renovation enquiries', href: '/interiors', terms: 'interior interiors home design modular kitchen painting renovation carpentry wardrobe' },
  { id: 'earn', label: 'Drive & Deliver', description: 'Join Zeshu as a rider, driver or fleet partner', href: '/earn', terms: 'earn rider delivery rider driver auto driver cab driver bike courier goods driver mini truck fleet partner join jobs work' },
] as const;

const OPERATORS_DATA: any = {
  mobile: { 'JIO': '11', 'Airtel': '2', 'Vodafone': '23', 'Idea': '6', 'BSNL': '4' },
  electricity: { 'TSSPDCL': '474', 'TSNPDCL': '475', 'Adani Electricity': '50', 'Tata Power': '116', 'BSES Rajdhani': '449' },
  lpg: { 'Bharat Gas': '214', 'HP Gas': '215', 'Indane Gas': '216' },
  gas: { 'MAHANAGAR GAS': '62', 'INDRAPRASTHA GAS': '63', 'GUJARAT GAS': '64', 'Adani Gas': '154' },
};

type PendingGroceryConfirmation = {
  userId: string;
  reservationId: string;
  paymentId: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type CheckoutErrorState = { message: string; code?: string; requestId?: string };

type AccountView = 'HOME' | 'CASH' | 'ORDERS' | 'ADDRESSES' | 'REFERRAL' | 'SUPPORT' | 'POLICIES' | 'PASS' | 'SUBSCRIBE' | 'SERVICES' | 'SETTINGS';

const CHECKOUT_ERROR_MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: 'Please sign in before checkout.',
  SESSION_EXPIRED: 'Your customer session has expired. Please sign in again.',
  INVALID_CHECKOUT_DATA: 'Please review your cart and delivery address.',
  INVALID_CART_ITEM: 'One or more cart items are invalid. Please review your cart.',
  ADMIN_CHECKOUT_FORBIDDEN: 'Admin sessions cannot be used for customer checkout. Sign in with a customer account.',
  CUSTOMER_PROFILE_REQUIRED: 'Customer profile required before checkout. Please sign in with your customer account.',
  PAYMENT_SERVICE_UNAVAILABLE: 'Payment service is temporarily unavailable. Please try again later.',
  MULTI_VENDOR_CART: "Items from different stores can't be combined in one order yet. Please order from one store at a time.",
  PRODUCT_UNAVAILABLE: 'One or more items are currently unavailable.',
  INSUFFICIENT_STOCK: 'Some items are no longer available in the requested quantity.',
  ACTIVE_PAYMENT_CHECKOUT: 'Secure checkout is being prepared. Please wait a moment.',
  PAYMENT_RECONCILIATION_REQUIRED: "Secure checkout is being prepared. Please wait a moment.",
  CASH_RESERVATION_FAILED: 'Unable to reserve Zeshu Cash for checkout. Please try again.',
  PRODUCT_LOOKUP_FAILED: "We couldn't verify the products in your cart. Please try again.",
  RESERVATION_CREATE_FAILED: "We couldn't prepare your checkout. Please try again.",
  RAZORPAY_CREATE_FAILED: "We couldn't start the payment service. Please try again.",
  CHECKOUT_SDK_NOT_READY: 'Secure payment is still loading. Check your internet connection and try again in a moment. No payment was started.',
  PAYMENT_KEY_CONFIGURATION_INVALID: 'Zeshu test payment keys require attention. Please contact support.',
  TEST_PAYMENT_KEYS_REQUIRED: 'Only Razorpay sandbox payments are enabled.',
  RESERVATION_BIND_FAILED: 'Unable to bind the checkout reservation. Please try again.',
  CHECKOUT_INTERNAL_ERROR: "We couldn't prepare your checkout. Please try again.",
  OUTSIDE_SERVICE_AREA: 'Fast physical delivery is currently available only in Jagtial. Digital services remain available across India.',
  SERVICE_AREA_UNAVAILABLE: 'Confirm a delivery pin inside the Jagtial delivery zone before checkout.',
  MIXED_FULFILLMENT_UNSUPPORTED: 'Fresh/local and India-delivery items need separate shipments. Please place them separately for now.',
  NATIONWIDE_DELIVERY_UNAVAILABLE: 'India-wide delivery is not accepting payments yet. Please try again after courier setup is complete.',
  FULFILLMENT_CHANGED: 'A product delivery option changed. Please review your basket and try again.',
  VENDOR_UNAVAILABLE: 'This store is currently unavailable. Please try again later.',
  LOCAL_DELIVERY_PAUSED: 'Local delivery is temporarily paused for this store.',
  INDIA_PINCODE_REQUIRED: 'Choose a saved address with a valid 6-digit PIN code for India delivery.',
  INDIA_PRODUCT_NOT_READY: 'One or more items still need complete India-delivery setup.',
  INDIA_DELIVERY_UNAVAILABLE: 'We could not get a live courier rate right now. No payment was started.',
  INDIA_MIN_ORDER: 'Add more eligible India-delivery products to unlock delivery.',
  INDIA_MIN_QUANTITY: 'Add the minimum quantity required for India delivery.',
  INDIA_PINCODE_UNSERVICEABLE: 'No prepaid courier is currently available for this PIN code.',
  INDIA_LOW_MARGIN: 'This basket is not economical for India delivery yet. Add more eligible items or choose a bundle.',
};

const checkoutFailureMessage = (code: unknown) => String(code || '') === 'ABANDONABLE_PAYMENT_CHECKOUT'
  ? 'Your previous payment attempt belongs to an older basket. We can safely close that checkout before starting this one.'
  : CHECKOUT_ERROR_MESSAGES[String(code || '')] || CHECKOUT_ERROR_MESSAGES.CHECKOUT_INTERNAL_ERROR;

type CustomerAddress = {
  id: string;
  label: string;
  recipient_name: string | null;
  phone: string | null;
  address_line: string;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_meters?: number | null;
  location_source?: 'DEVICE' | 'MANUAL_PIN' | 'LEGACY' | null;
  is_default: boolean;
};

type ConfirmedLocationCache = {
  latitude: number;
  longitude: number;
  displayAddress?: string;
  accuracy?: number | null;
  source?: 'DEVICE' | 'MANUAL_PIN';
  confirmed_at: string;
};

const LAST_CONFIRMED_LOCATION_KEY = 'zeshu:last-confirmed-location:v1';

const isValidLocationCoordinate = (latitude: unknown, longitude: unknown) => {
  return typeof latitude === 'number' && typeof longitude === 'number'
    && Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
};

const parseConfirmedLocationCache = (value: string | null): ConfirmedLocationCache | null => {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    if (typeof parsed.latitude !== 'number' || typeof parsed.longitude !== 'number' || !isValidLocationCoordinate(parsed.latitude, parsed.longitude) || typeof parsed.confirmed_at !== 'string' || !Number.isFinite(new Date(parsed.confirmed_at).getTime())) return null;
    if (parsed.displayAddress !== undefined && typeof parsed.displayAddress !== 'string') return null;
    if (parsed.accuracy !== undefined && parsed.accuracy !== null && (typeof parsed.accuracy !== 'number' || !Number.isFinite(parsed.accuracy) || parsed.accuracy < 0)) return null;
    if (parsed.source !== undefined && parsed.source !== 'DEVICE' && parsed.source !== 'MANUAL_PIN') return null;
    const result: ConfirmedLocationCache = {
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      confirmed_at: parsed.confirmed_at,
    };
    if (typeof parsed.displayAddress === 'string' && parsed.displayAddress.trim()) result.displayAddress = parsed.displayAddress.trim();
    if (parsed.accuracy === null) result.accuracy = null;
    else if (typeof parsed.accuracy === 'number') result.accuracy = parsed.accuracy;
    if (parsed.source === 'DEVICE' || parsed.source === 'MANUAL_PIN') result.source = parsed.source;
    return result;
  } catch {
    return null;
  }
};

const readConfirmedLocationCache = () => {
  if (typeof window === 'undefined') return null;
  try {
    return parseConfirmedLocationCache(window.localStorage.getItem(LAST_CONFIRMED_LOCATION_KEY));
  } catch {
    return null;
  }
};

const parseHistoricalOrderItems = (order: any): Array<{ productId: string; quantity: number }> => {
  if (!Array.isArray(order?.items)) return [];
  const quantities = new Map<string, number>();
  order.items.forEach((entry: any) => {
    const productId = String(entry?.item?.id ?? entry?.product_id ?? '');
    const quantity = Number(entry?.qty ?? entry?.quantity ?? 0);
    if (productId && Number.isInteger(quantity) && quantity > 0) quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  });
  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
};

const PENDING_GROCERY_CONFIRMATION_KEY = 'zeshu_pending_grocery_confirmation';
const CART_STORAGE_KEY = 'zeshu_customer_cart';
const DELIVERY_ADDRESS_STORAGE_KEY = 'zeshu_delivery_address';
const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Order placed', CONFIRMED: 'Confirmed', PREPARING: 'Being prepared',
  READY_FOR_PICKUP: 'Ready for pickup', PICKED_UP: 'Picked up',
  OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};
const ACTIVE_ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'];
const PRIMARY_PLAN_FILTERS = ['All', 'Popular', 'Unlimited', 'Data', 'Talktime', 'Entertainment', 'Annual', 'Special Offers'] as const;

type RiderLocationFreshness = {
  label: 'Live location' | 'Location delayed' | 'Last known location';
  ageMinutes?: number;
};

const getRiderLocationFreshness = (locationUpdatedAt: unknown, now: number): RiderLocationFreshness | null => {
  if (typeof locationUpdatedAt !== 'string' || !locationUpdatedAt.trim()) return null;
  const timestamp = Date.parse(locationUpdatedAt);
  if (!Number.isFinite(timestamp)) return null;
  const ageMs = now - timestamp;
  if (ageMs < 0) return null;
  if (ageMs <= 2 * 60 * 1000) return { label: 'Live location' };
  const ageMinutes = Math.floor(ageMs / 60_000);
  if (ageMs <= 5 * 60 * 1000) return { label: 'Location delayed', ageMinutes };
  return { label: 'Last known location', ageMinutes };
};

function planText(plan: any) {
  return `${plan?.category || ''} ${plan?.description || ''} ${plan?.validity || ''}`.toLowerCase();
}

function validityDays(value: unknown) {
  const text = String(value || '').toLowerCase();
  if (/active plan|calendar\s*month/.test(text)) return 30;
  const match = text.match(/(\d+)\s*(?:day|days)/);
  return match ? Number(match[1]) : 0;
}

function matchesPlanFilter(plan: any, filter: string) {
  const text = planText(plan);
  if (filter === 'All') return true;
  if (filter === 'Special Offers') return false;
  if (filter === 'Popular') return /popular|recommended/.test(text);
  if (filter === 'Unlimited') return /unlimited|5g\s*unlimited/.test(text);
  if (filter === 'Data') return /data|internet|\bgb\b|\bmb\b|data pack/.test(text);
  if (filter === 'Talktime') return /talk\s*time|top\s*-?\s*up|topup|voice/.test(text);
  if (filter === 'Entertainment') return /entertainment|ott|netflix|jiohotstar|sonyliv|zee5|prime|fancode/.test(text);
  if (filter === 'Annual') return /annual|yearly|365\s*days|336\s*days|long validity/.test(text) || validityDays(plan?.validity) >= 180;
  return String(plan?.category || '').toLowerCase() === filter.toLowerCase();
}

function dedupePlans(plans: any[]) {
  const grouped = new Map<string, any>();
  plans.forEach((plan) => {
    const key = `${Number(plan.amount)}|${String(plan.validity || '').trim().toLowerCase()}|${String(plan.description || '').trim().toLowerCase()}`;
    const existing = grouped.get(key);
    if (!existing) grouped.set(key, { ...plan, categories: [plan.category].filter(Boolean) });
    else if (plan.category && !existing.categories.includes(plan.category)) existing.categories.push(plan.category);
  });
  return Array.from(grouped.values()).map((plan) => ({ ...plan, category: plan.categories.join(' · ') || plan.category }));
}

function formatDthMetric(value: unknown, label: string) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  return /^\d+(?:\.\d+)?$/.test(text) ? `${text} ${label}` : text;
}

const electricityLabels: Record<string, string> = { customerName: 'Customer name', dueAmount: 'Due amount', dueDate: 'Due date', billNumber: 'Bill number', billDate: 'Bill date', balance: 'Balance', billPeriod: 'Bill period' };

export default function ZeshuSuperApp() {
  const { t } = useCustomerLanguage();
  const [activeTab, setActiveTab] = useState('home'); 
  const [activeService, setActiveService] = useState('mobile');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const requestedView = params.get('view');
    if (requestedView !== 'services') return;

    const navigationEntry = window.performance?.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
    const isReload = navigationEntry?.type === 'reload';
    const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches === true
      || Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    // Always clear the service deep-link after reading it. A browser refresh or an
    // installed/PWA launch must reopen the storefront, never trap the customer in Services.
    window.history.replaceState({}, '', '/');

    // Only explicit Zeshu Pay category clicks may open the services tab from an
    // installed/PWA session. A normal reload or launch still opens the storefront.
    let payServiceIntent = false;
    try {
      payServiceIntent = window.sessionStorage.getItem('zeshu:pay:service-intent') === '1';
      window.sessionStorage.removeItem('zeshu:pay:service-intent');
    } catch {}
    if (isReload || (isStandalone && !payServiceIntent)) {
      setActiveTab('home');
      return;
    }

    setActiveTab('recharge');
    const requestedService = params.get('service');
    if (requestedService && SERVICES.some((service) => service.id === requestedService)) setActiveService(requestedService);
  }, []);

  const openServices = (serviceId?: string) => {
    setActiveTab('recharge');
    if (serviceId && SERVICES.some((service) => service.id === serviceId)) setActiveService(serviceId);
    setSearchQuery('');
    setVoiceSearchMessage('');
    setIsCartOpen(false);
    setIsAccountOpen(false);
    setIsAuthModalOpen(false);
    setIsTrackingOpen(false);
    setLocationSelectorOpen(false);
    // Internal tab navigation should not persist into the URL; refreshing Zeshu
    // should always reopen the customer storefront.
    if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
      window.history.replaceState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [products, setProducts] = useState<any[]>([]);
  const [marketingCampaigns, setMarketingCampaigns] = useState<any[]>([]);
  const [focusedCampaignId, setFocusedCampaignId] = useState<string | null>(null);
  const marketingViewRef = useRef<Set<string>>(new Set());
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [recentlyPurchased, setRecentlyPurchased] = useState<any[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteProducts, setFavoriteProducts] = useState<any[]>([]);
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const [frequentCategories, setFrequentCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState(''); 
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceSearchMessage, setVoiceSearchMessage] = useState('');
  const speechRecognitionRef = useRef<any>(null);
  const [cart, setCart] = useState<{item: any, qty: number}[]>([]);
  const [cartRestored, setCartRestored] = useState(false);
  
  const [user, setUser] = useState<any>(null);
  const [rewardBalance, setRewardBalance] = useState(0);
  const [rewardHistory, setRewardHistory] = useState<any[]>([]);
  const [rewardHistoryFilter, setRewardHistoryFilter] = useState<'ALL' | 'EARNED' | 'USED'>('ALL');
  const [rewardHistoryLoading, setRewardHistoryLoading] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [referralInput, setReferralInput] = useState('');
  const [referralMessage, setReferralMessage] = useState('');
  const [referralApplying, setReferralApplying] = useState(false);
  const [referralCopied, setReferralCopied] = useState(false);
  const [inviteContact, setInviteContact] = useState<{ name: string; phone: string } | null>(null);
  const [inviteContactBusy, setInviteContactBusy] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpAutoFillStatus, setOtpAutoFillStatus] = useState('');
  const [stagingQaAvailable, setStagingQaAvailable] = useState(false);
  const [stagingQaLoading, setStagingQaLoading] = useState(false);
  const otpAbortRef = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckoutOpening, setIsCheckoutOpening] = useState(false);
  const [checkoutError, setCheckoutError] = useState<CheckoutErrorState | null>(null);
  const [testCheckoutReady, setTestCheckoutReady] = useState(false);
  const [isCheckingPaymentStatus, setIsCheckingPaymentStatus] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [priceFilter, setPriceFilter] = useState<'ALL' | 'UNDER_100' | '100_299' | '300_499' | '500_PLUS'>('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState<'ALL' | 'AVAILABLE'>('ALL');
  const [ratingFilter, setRatingFilter] = useState<'ALL' | '4_PLUS' | '3_PLUS'>('ALL');
  const [productSort, setProductSort] = useState<'recommended' | 'top_rated' | 'price_asc' | 'price_desc' | 'name'>('recommended');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<'ALL' | 'FRESH' | 'INDIA'>('ALL');
  const [fulfillmentStatus, setFulfillmentStatus] = useState<{ nationwide_checkout_enabled: boolean; vendor_30_min: Record<string, boolean> }>({ nationwide_checkout_enabled: false, vendor_30_min: {} });
  const [marketplaceSellers, setMarketplaceSellers] = useState<Record<string, MarketplaceSeller>>({});
  const [isProductFiltersOpen, setIsProductFiltersOpen] = useState(false);
  
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [expandedCartSection, setExpandedCartSection] = useState<'ADDRESS' | 'CASH' | null>(null);
  const [useZeshuCash, setUseZeshuCash] = useState(false);
  const [zeshuCashAmount, setZeshuCashAmount] = useState('');
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountView, setAccountView] = useState<AccountView>('HOME');
  const [supportSubject, setSupportSubject] = useState('Order issue');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [supportNotice, setSupportNotice] = useState('');
  const [supportConversations, setSupportConversations] = useState<any[]>([]);
  const [selectedSupportConversationId, setSelectedSupportConversationId] = useState<string | null>(null);
  const [supportThread, setSupportThread] = useState<{ conversation: any; messages: any[] } | null>(null);
  const [supportThreadMessage, setSupportThreadMessage] = useState('');
  const [supportThreadBusy, setSupportThreadBusy] = useState(false);
  const [supportThreadLoading, setSupportThreadLoading] = useState(false);
  const [supportAssistantQuestion, setSupportAssistantQuestion] = useState('');
  const [supportAssistantMessages, setSupportAssistantMessages] = useState<Array<{ role: 'CUSTOMER' | 'AI'; body: string }>>([]);
  const [supportAssistantAnswer, setSupportAssistantAnswer] = useState('');
  const [supportAssistantBusy, setSupportAssistantBusy] = useState(false);
  const [supportAssistantResolved, setSupportAssistantResolved] = useState<boolean | null>(null);
  const [supportAssistantSource, setSupportAssistantSource] = useState<'ai' | 'guided' | ''>('');
  const [supportAssistantIntent, setSupportAssistantIntent] = useState('GENERAL');
  const [supportAssistantSuggestions, setSupportAssistantSuggestions] = useState<string[]>([]);
  const [supportAssistantContextUsed, setSupportAssistantContextUsed] = useState<string[]>([]);
  const [supportThreadRefreshToken, setSupportThreadRefreshToken] = useState(0);
  const supportThreadRequestRef = useRef(false);
  const [supportWhatsappEnabled, setSupportWhatsappEnabled] = useState(false);
  const [supportWhatsappPhoneAvailable, setSupportWhatsappPhoneAvailable] = useState(false);
  const [supportWhatsappPreferenceLoading, setSupportWhatsappPreferenceLoading] = useState(false);
  const [supportWhatsappPreferenceLoaded, setSupportWhatsappPreferenceLoaded] = useState(false);
  const [supportWhatsappPreferenceSaving, setSupportWhatsappPreferenceSaving] = useState(false);
  const [supportWhatsappPreferenceError, setSupportWhatsappPreferenceError] = useState('');
  const supportWhatsappLoadedUserRef = useRef<string | null>(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [liveRider, setLiveRider] = useState<any>(null);
  const [riderLocationState, setRiderLocationState] = useState<'idle' | 'loading' | 'available' | 'unavailable'>('idle');
  const [riderFreshnessNow, setRiderFreshnessNow] = useState(0);
  const [isOffline, setIsOffline] = useState(false);
  const [etaState, setEtaState] = useState<'idle' | 'loading' | 'available' | 'fallback' | 'unavailable'>('idle');
  const [etaDetails, setEtaDetails] = useState<{ durationSeconds?: number; distanceMeters?: number; source?: string } | null>(null);
  
  const [currentAddress, setCurrentAddress] = useState('Location not set');
  const [isDetectingLoc, setIsDetectingLoc] = useState(true);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationSelectorOpen, setLocationSelectorOpen] = useState(false);
  const [locationSelection, setLocationSelection] = useState<LocationSelection | null>(null);
  const [deliveryServiceability, setDeliveryServiceability] = useState<'UNKNOWN' | 'CHECKING' | 'ELIGIBLE' | 'OUTSIDE_SERVICE_AREA' | 'SERVICE_AREA_UNAVAILABLE'>('UNKNOWN');
  const [pendingAddProduct, setPendingAddProduct] = useState<any>(null);
  const [isInstalledSurface, setIsInstalledSurface] = useState(false);
  const locationWatchRef = useRef<number | null>(null);
  const locationRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const locationRequestRef = useRef(0);
  
  const [rechargeNumber, setRechargeNumber] = useState('');
  const [rechargeAmount, setRechargeAmount] = useState('');
  const [selectedOperator, setSelectedOperator] = useState('');
  const [plans, setPlans] = useState<any[]>([]);
  const [fetchedBill, setFetchedBill] = useState<any>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [selectedPlanCategory, setSelectedPlanCategory] = useState("All");
  const [planDiscovery, setPlanDiscovery] = useState<any>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [planDiscoveryError, setPlanDiscoveryError] = useState('');
  const [planDiscoveryLoading, setPlanDiscoveryLoading] = useState(false);
  const [planSort, setPlanSort] = useState<'recommended' | 'low' | 'high' | 'validity'>('recommended');
  const [planSearch, setPlanSearch] = useState('');
  const [showMorePlanCategories, setShowMorePlanCategories] = useState(false);
  const [planVisibleCount, setPlanVisibleCount] = useState(20);
  const [expandedPlanIds, setExpandedPlanIds] = useState<Set<string>>(new Set());
  const [planSelectionMessage, setPlanSelectionMessage] = useState('');
  const [testRechargeLoading, setTestRechargeLoading] = useState(false);
  const [dthPlans, setDthPlans] = useState<any[]>([]);
  const [dthOperator, setDthOperator] = useState<any>(null);
  const [dthInfo, setDthInfo] = useState<Record<string, string> | null>(null);
  const [dthLoading, setDthLoading] = useState(false);
  const [dthSearch, setDthSearch] = useState('');
  const [dthLanguageFilter, setDthLanguageFilter] = useState('All');
  const [selectedDthPlanId, setSelectedDthPlanId] = useState('');
  const [dthSelectionMessage, setDthSelectionMessage] = useState('');
  const [electricityOperators, setElectricityOperators] = useState<any[]>([]);
  const [electricitySearch, setElectricitySearch] = useState('');
  const [electricityOperator, setElectricityOperator] = useState<any>(null);
  const [electricityBillNumber, setElectricityBillNumber] = useState('');
  const [electricityBill, setElectricityBill] = useState<Record<string, string> | null>(null);
  const [electricityBillerInfo, setElectricityBillerInfo] = useState<any>(null);
  const [electricityLoading, setElectricityLoading] = useState(false);
  const [waterOperators, setWaterOperators] = useState<any[]>([]);
  const [waterSearch, setWaterSearch] = useState('');
  const [waterOperator, setWaterOperator] = useState<any>(null);
  const [waterBillNumber, setWaterBillNumber] = useState('');
  const [waterBill, setWaterBill] = useState<Record<string, string> | null>(null);
  const [waterBillerInfo, setWaterBillerInfo] = useState<any>(null);
  const [waterLoading, setWaterLoading] = useState(false);
  const [broadbandOperators, setBroadbandOperators] = useState<any[]>([]);
  const [broadbandSearch, setBroadbandSearch] = useState('');
  const [broadbandOperator, setBroadbandOperator] = useState<any>(null);
  const [broadbandConsumerNumber, setBroadbandConsumerNumber] = useState('');
  const [broadbandInfo, setBroadbandInfo] = useState<Record<string, string> | null>(null);
  const [broadbandBillerInfo, setBroadbandBillerInfo] = useState<any>(null);
  const [broadbandLoading, setBroadbandLoading] = useState(false);
  const [fastagOperators, setFastagOperators] = useState<any[]>([]);
  const [fastagSearch, setFastagSearch] = useState('');
  const [fastagOperator, setFastagOperator] = useState<any>(null);
  const [fastagVehicleNumber, setFastagVehicleNumber] = useState('');
  const [fastagInfo, setFastagInfo] = useState<Record<string, string> | null>(null);
  const [fastagLoading, setFastagLoading] = useState(false);
  const [pipedGasOperators, setPipedGasOperators] = useState<any[]>([]);
  const [pipedGasSearch, setPipedGasSearch] = useState('');
  const [pipedGasOperator, setPipedGasOperator] = useState<any>(null);
  const [pipedGasConsumerNumber, setPipedGasConsumerNumber] = useState('');
  const [pipedGasInfo, setPipedGasInfo] = useState<Record<string, string> | null>(null);
  const [pipedGasLoading, setPipedGasLoading] = useState(false);
  const [lpgOperators, setLpgOperators] = useState<any[]>([]);
  const [lpgSearch, setLpgSearch] = useState('');
  const [lpgOperator, setLpgOperator] = useState<any>(null);
  const [lpgLoading, setLpgLoading] = useState(false);

  const [medSearchQuery, setMedSearchQuery] = useState('');
  const [medResults, setMedResults] = useState<any>(null);
  
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [contentError, setContentError] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [ordersLoadError, setOrdersLoadError] = useState(false);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressDeleting, setAddressDeleting] = useState(false);
  const [addressPendingDelete, setAddressPendingDelete] = useState<CustomerAddress | null>(null);
  const [addressForm, setAddressForm] = useState({ label: 'Home', recipient_name: '', phone: '', address_line: '', landmark: '', city: '', state: '', postal_code: '', latitude: '', longitude: '', is_default: false });
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [productAggregates, setProductAggregates] = useState<Record<string, { average_rating: number; review_count: number }>>({});
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewOverall, setReviewOverall] = useState(0);
  const [reviewDelivery, setReviewDelivery] = useState(0);
  const [reviewStore, setReviewStore] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewProducts, setReviewProducts] = useState<ReviewProduct[]>([]);
  const [reviewExisting, setReviewExisting] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [publicReviewProduct, setPublicReviewProduct] = useState<any>(null);
  const [publicReviews, setPublicReviews] = useState<any[]>([]);
  const [publicReviewsLoading, setPublicReviewsLoading] = useState(false);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const currentServiceObj = SERVICES.find(s => s.id === activeService) || SERVICES[0];
  const isPlanBased = activeService === 'mobile' || activeService === 'dth'; 

  const productCategories = useMemo(() => CUSTOMER_CATEGORY_DEFINITIONS.map((category) => category.id), []);
  const categoryProductCounts = useMemo(() => {
    const availableCatalog = products.filter((product) => Boolean(product?.vendor_id) && product.in_stock !== false && !(Number(product?.quantity) <= 0));
    return Object.fromEntries(
      CUSTOMER_CATEGORY_DEFINITIONS.map((category) => [
        category.id,
        category.id === 'All'
          ? availableCatalog.length
          : availableCatalog.filter((product) => productMatchesCustomerCategory(product?.category, category.id)).length,
      ]),
    ) as Record<string, number>;
  }, [products]);
  const mobileProductCategories = useMemo(
    () => productCategories.filter((category) => category === 'All' || Number(categoryProductCounts[category] || 0) > 0),
    [productCategories, categoryProductCounts],
  );

  const productBrands = useMemo(() => Array.from(new Set(products.map((product) => String(product?.brand || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [products]);
  const isAvailableProduct = (product: any) => Boolean(product?.vendor_id) && product?.in_stock !== false && !(Number(product?.quantity) <= 0);
  const availableFavoriteProducts = useMemo(() => favoriteProducts.filter(isAvailableProduct), [favoriteProducts]);
  const availableRecentlyPurchased = useMemo(() => recentlyPurchased.filter(isAvailableProduct), [recentlyPurchased]);

  const visibleMarketingBanners = useMemo(() => marketingCampaigns.filter((campaign) =>
    campaign?.placement === 'HOMEPAGE_BANNER'
      || (campaign?.placement === 'CATEGORY_BANNER' && campaignMatchesCustomerCategory(campaign?.category_name, activeCategory))
  ), [marketingCampaigns, activeCategory]);
  const sponsoredProductIds = useMemo(() => new Set<string>(
    marketingCampaigns
      .filter((campaign) => campaign?.placement === 'SPONSORED_PRODUCT')
      .flatMap((campaign) => Array.isArray(campaign?.products) ? campaign.products : [])
      .map((product) => String(product?.id || ''))
      .filter(Boolean)
  ), [marketingCampaigns]);
  const focusedProductIds = useMemo(() => {
    if (!focusedCampaignId) return new Set<string>();
    const campaign = marketingCampaigns.find((entry) => String(entry?.id || '') === focusedCampaignId);
    return new Set<string>((Array.isArray(campaign?.products) ? campaign.products : []).map((product: any) => String(product?.id || '')).filter(Boolean));
  }, [focusedCampaignId, marketingCampaigns]);

  const normalizedSearch = searchQuery.trim().replace(/\s+/g, ' ').toLowerCase();
  const filteredProducts = useMemo(() => {
    // Normal storefront browsing shows only orderable inventory. When a customer
    // actively searches, unavailable matching products may appear with a disabled
    // "Currently unavailable" state so the catalog remains discoverable.
    const storefrontProducts = normalizedSearch ? products : products.filter(isAvailableProduct);
    const matchingProducts = storefrontProducts
      .map((product, index) => ({
        product,
        index,
        searchScore: normalizedSearch ? catalogSearchScore(product, normalizedSearch) : 0,
      }))
      .filter(({ product, searchScore }) => {
        if (!product || !product.name) return false;
        const matchesSearch = !normalizedSearch || (searchScore > 0 && isCatalogSearchMatch(product, normalizedSearch));
        const matchesCategory = normalizedSearch ? true : productMatchesCustomerCategory(product.category, activeCategory);
        const matchesBrand = brandFilter === 'ALL' || String(product.brand || '').trim() === brandFilter;
        const numericPrice = Number(product.price);
        const matchesPrice = priceFilter === 'ALL'
          || (priceFilter === 'UNDER_100' && Number.isFinite(numericPrice) && numericPrice < 100)
          || (priceFilter === '100_299' && Number.isFinite(numericPrice) && numericPrice >= 100 && numericPrice < 300)
          || (priceFilter === '300_499' && Number.isFinite(numericPrice) && numericPrice >= 300 && numericPrice < 500)
          || (priceFilter === '500_PLUS' && Number.isFinite(numericPrice) && numericPrice >= 500);
        const isAvailable = isAvailableProduct(product);
        const matchesAvailability = availabilityFilter === 'ALL' || isAvailable;
        const aggregate = productAggregates[String(product.id)];
        const rating = Number(aggregate?.average_rating || 0);
        const reviewCount = Number(aggregate?.review_count || 0);
        const matchesRating = ratingFilter === 'ALL'
          || (reviewCount > 0 && ratingFilter === '4_PLUS' && rating >= 4)
          || (reviewCount > 0 && ratingFilter === '3_PLUS' && rating >= 3);
        const matchesCampaign = focusedProductIds.size === 0 || focusedProductIds.has(String(product.id));
        const matchesFulfillment = fulfillmentFilter === 'ALL'
          || (fulfillmentFilter === 'FRESH' && isFreshThirtyMinuteCandidate(product))
          || (fulfillmentFilter === 'INDIA' && isIndiaReadyProduct(product));
        return matchesSearch && matchesCategory && matchesBrand && matchesPrice && matchesAvailability && matchesRating && matchesCampaign && matchesFulfillment;
      });

    if (productSort === 'recommended') {
      return [...matchingProducts]
        .sort((a, b) => {
          if (normalizedSearch) {
            const availabilityDelta = Number(isAvailableProduct(b.product)) - Number(isAvailableProduct(a.product));
            if (availabilityDelta) return availabilityDelta;
          }
          const scoreA = marketplaceRecommendedScore({
            product: a.product,
            searchScore: a.searchScore,
            available: isAvailableProduct(a.product),
            rating: Number(productAggregates[String(a.product.id)]?.average_rating || 0),
            reviewCount: Number(productAggregates[String(a.product.id)]?.review_count || 0),
            sponsored: sponsoredProductIds.has(String(a.product.id)),
            seller: marketplaceSellers[String(a.product.vendor_id || '')],
            localThirtyMinuteAvailable: Boolean(fulfillmentStatus.vendor_30_min[String(a.product.vendor_id || '')]),
            nationwideCheckoutEnabled: fulfillmentStatus.nationwide_checkout_enabled,
          });
          const scoreB = marketplaceRecommendedScore({
            product: b.product,
            searchScore: b.searchScore,
            available: isAvailableProduct(b.product),
            rating: Number(productAggregates[String(b.product.id)]?.average_rating || 0),
            reviewCount: Number(productAggregates[String(b.product.id)]?.review_count || 0),
            sponsored: sponsoredProductIds.has(String(b.product.id)),
            seller: marketplaceSellers[String(b.product.vendor_id || '')],
            localThirtyMinuteAvailable: Boolean(fulfillmentStatus.vendor_30_min[String(b.product.vendor_id || '')]),
            nationwideCheckoutEnabled: fulfillmentStatus.nationwide_checkout_enabled,
          });
          return scoreB - scoreA || a.index - b.index;
        })
        .map(({ product }) => product);
    }

    return [...matchingProducts]
      .sort((a, b) => {
        if (productSort === 'name') return String(a.product.name || '').localeCompare(String(b.product.name || ''));
        if (productSort === 'top_rated') {
          const aRating = Number(productAggregates[String(a.product.id)]?.average_rating || 0);
          const bRating = Number(productAggregates[String(b.product.id)]?.average_rating || 0);
          const aCount = Number(productAggregates[String(a.product.id)]?.review_count || 0);
          const bCount = Number(productAggregates[String(b.product.id)]?.review_count || 0);
          return bRating - aRating || bCount - aCount || a.index - b.index;
        }
        const priceA = Number(a.product.price);
        const priceB = Number(b.product.price);
        if (!Number.isFinite(priceA) && Number.isFinite(priceB)) return 1;
        if (Number.isFinite(priceA) && !Number.isFinite(priceB)) return -1;
        if (!Number.isFinite(priceA) && !Number.isFinite(priceB)) return 0;
        return productSort === 'price_asc' ? priceA - priceB : priceB - priceA;
      })
      .map(({ product }) => product);
  }, [products, normalizedSearch, activeCategory, brandFilter, priceFilter, availabilityFilter, ratingFilter, productSort, focusedProductIds, sponsoredProductIds, productAggregates, fulfillmentFilter, marketplaceSellers, fulfillmentStatus]);

  const cartFulfillmentGroups = useMemo(() => groupCartByFulfillment(cart, {
    vendor30Min: fulfillmentStatus.vendor_30_min,
    nationwideCheckoutEnabled: fulfillmentStatus.nationwide_checkout_enabled,
  }), [cart, fulfillmentStatus]);

  const searchRecommendations = useMemo(() => {
    if (!normalizedSearch || filteredProducts.length > 0) return [];
    const availableProducts = products.filter((product) => product?.name && product.in_stock !== false && !(Number(product.quantity) === 0));
    const closeMatches = getCatalogSearchRecommendations(availableProducts, normalizedSearch, 5);
    return closeMatches.length ? closeMatches : availableProducts.slice(0, 5);
  }, [filteredProducts.length, normalizedSearch, products]);

  const serviceSearchMatches = useMemo(() => {
    if (!normalizedSearch) return [];
    return SERVICES
      .map((service) => ({
        service,
        score: smartTextMatchScore(`${service.label} ${service.inputLabel} ${SERVICE_SEARCH_TERMS[service.id] || ''}`, normalizedSearch),
      }))
      .filter((entry) => entry.score >= 16)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [normalizedSearch]);

  const siteShortcutMatches = useMemo(() => {
    if (!normalizedSearch) return [];
    return SITE_SEARCH_SHORTCUTS
      .map((shortcut) => ({ shortcut, score: smartTextMatchScore(`${shortcut.label} ${shortcut.description} ${shortcut.terms}`, normalizedSearch) }))
      .filter((entry) => entry.score >= 16)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [normalizedSearch]);
  const activeProductFilterCount = (activeCategory !== 'All' ? 1 : 0) + (brandFilter !== 'ALL' ? 1 : 0) + (priceFilter !== 'ALL' ? 1 : 0) + (availabilityFilter !== 'ALL' ? 1 : 0) + (ratingFilter !== 'ALL' ? 1 : 0) + (fulfillmentFilter !== 'ALL' ? 1 : 0);
  const clearProductFilters = () => {
    setActiveCategory('All');
    setBrandFilter('ALL');
    setPriceFilter('ALL');
    setAvailabilityFilter('ALL');
    setRatingFilter('ALL');
    setProductSort('recommended');
    setFulfillmentFilter('ALL');
    setFocusedCampaignId(null);
  };

  const recordMarketingEvent = (campaignId: unknown, eventType: 'VIEW' | 'CLICK') => {
    const id = String(campaignId || '').trim();
    if (!id) return;
    void fetch('/api/marketing/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaign_id: id, event_type: eventType }),
      keepalive: true,
    }).catch(() => undefined);
  };

  const handleCampaignClick = (campaign: any) => {
    recordMarketingEvent(campaign?.id, 'CLICK');
    const linkedProducts = Array.isArray(campaign?.products) ? campaign.products : [];
    if (linkedProducts.length > 0) {
      setFocusedCampaignId(String(campaign.id));
      setSearchQuery('');
      setActiveCategory('All');
      setBrandFilter('ALL');
      setPriceFilter('ALL');
      setAvailabilityFilter('ALL');
      setRatingFilter('ALL');
      setProductSort('recommended');
      setActiveTab('home');
      window.setTimeout(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      return;
    }
    const destination = String(campaign?.destination_url || '');
    if (destination.startsWith('/') && !destination.startsWith('//')) window.location.assign(destination);
  };

  const smartAddOns = useMemo(() => {
    const vendorId = cart[0]?.item?.vendor_id;
    if (!vendorId) return [];
    const inCart = new Set(cart.map((entry) => String(entry.item.id)));
    const candidates = [...favoriteProducts, ...recentlyPurchased, ...products];
    const seen = new Set<string>();
    return candidates.filter((product) => {
      const id = String(product?.id || '');
      if (!id || seen.has(id) || inCart.has(id) || String(product.vendor_id) !== String(vendorId) || product.in_stock === false || (product.quantity !== null && Number(product.quantity) <= 0)) return false;
      seen.add(id); return true;
    }).slice(0, 4);
  }, [cart, favoriteProducts, recentlyPurchased, products]);

  // Provider fulfillment is not connected for any utility service yet. Keep every
  // entry point honest and prevent the UI from progressing to a charge path.
  // Plan discovery is read-only. Every recharge/utility fulfillment path remains disabled.
  const unavailableService = true;

  const planCategories = useMemo<string[]>(() => {
    const primary = new Set<string>(PRIMARY_PLAN_FILTERS);
    return Array.from(new Set<string>((planDiscovery?.plans || plans).map((p: any) => String(p.category || '').trim()).filter(Boolean))).filter((category) => !primary.has(category));
  }, [planDiscovery, plans]);

  const filteredPlans = useMemo(() => {
    const source = planDiscovery?.plans || plans;
    const query = planSearch.trim().toLowerCase();
    const filtered = source.filter((plan: any) => matchesPlanFilter(plan, selectedPlanCategory) && (!query || `${plan.category || ''} ${plan.amount || ''} ${plan.validity || ''} ${plan.description || ''}`.toLowerCase().includes(query)));
    const visible = selectedPlanCategory === 'All' ? dedupePlans(filtered) : filtered;
    return [...visible].sort((a: any, b: any) => planSort === 'low' ? Number(a.amount) - Number(b.amount) : planSort === 'high' ? Number(b.amount) - Number(a.amount) : planSort === 'validity' ? validityDays(b.validity) - validityDays(a.validity) : 0);
  }, [planDiscovery, plans, selectedPlanCategory, planSort, planSearch]);

  const visiblePlans = filteredPlans.slice(0, planVisibleCount);
  useEffect(() => {
    setPlanVisibleCount(20);
    setExpandedPlanIds(new Set());
  }, [selectedPlanCategory, planSort, planSearch]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const updateOnlineState = () => setIsOffline(!window.navigator.onLine);
    updateOnlineState();
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);
    return () => {
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  useEffect(() => {
    setStagingQaAvailable(window.location.hostname === 'zeshu-web-staging.asif-mohammed0127.workers.dev');
  }, []);

  useEffect(() => {
    let active = true;
    const loadFulfillmentStatus = async () => {
      try {
        const response = await fetch('/api/fulfillment/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(locationSelection ? { latitude: locationSelection.latitude, longitude: locationSelection.longitude } : {}),
        });
        const payload = await response.json().catch(() => ({}));
        if (!active) return;
        setFulfillmentStatus({
          nationwide_checkout_enabled: payload?.nationwide_checkout_enabled === true,
          vendor_30_min: payload?.vendor_30_min && typeof payload.vendor_30_min === 'object' ? payload.vendor_30_min : {},
        });
      } catch {
        if (active) setFulfillmentStatus({ nationwide_checkout_enabled: false, vendor_30_min: {} });
      }
    };
    void loadFulfillmentStatus();
    return () => { active = false; };
  }, [locationSelection?.latitude, locationSelection?.longitude, deliveryServiceability]);

  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches
      || Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    const webView = /;\s*wv\)/i.test(window.navigator.userAgent) || /\bwv\b/i.test(window.navigator.userAgent);
    setIsInstalledSurface(Boolean(standalone || webView));
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const requestedSupport = url.searchParams.get('support')?.trim();
    if (!requestedSupport) return;

    const safeSubject = requestedSupport.slice(0, 160);
    setSupportSubject(supportCategoryForIntent('GENERAL', safeSubject));
    setSupportAssistantQuestion(`I need help with ${safeSubject}`);

    if (!user) {
      window.location.replace(`/help?service=${encodeURIComponent(safeSubject)}`);
      return;
    }

    setAccountView('SUPPORT');
    setIsAccountOpen(true);
    url.searchParams.delete('support');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [user]);

  const clearLocationWatcher = () => {
    if (locationWatchRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(locationWatchRef.current);
      locationWatchRef.current = null;
    }
    if (locationRetryTimerRef.current !== null) {
      clearTimeout(locationRetryTimerRef.current);
      locationRetryTimerRef.current = null;
    }
  };

  useEffect(() => () => {
    locationRequestRef.current += 1;
    clearLocationWatcher();
  }, []);

  useEffect(() => () => {
    const recognition = speechRecognitionRef.current;
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    try { recognition.abort(); } catch { /* best-effort cleanup */ }
    speechRecognitionRef.current = null;
  }, []);

  useEffect(() => {
    const modalOpen = isAuthModalOpen || isCartOpen || isAccountOpen || isTrackingOpen;
    if (!modalOpen) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => modalCloseRef.current?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAuthModalOpen(false);
        setIsCartOpen(false);
        setAccountView('HOME');
        setIsAccountOpen(false);
        setIsTrackingOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      lastFocusedRef.current?.focus();
    };
  }, [isAuthModalOpen, isCartOpen, isAccountOpen, isTrackingOpen]);

  useEffect(() => {
    // Restore before enabling writes: the initial empty React cart must never
    // overwrite a customer's saved cart during the first mount.
    const rawCart = readBrowserStorage('local', CART_STORAGE_KEY);
    const savedCart = parseStoredArray(rawCart, 100);
    if (savedCart) {
      setCart(savedCart.filter((entry): entry is {item:any;qty:number} => {
        if (!entry || typeof entry !== 'object') return false;
        const item = (entry as {item?:unknown}).item;
        const qty = (entry as {qty?:unknown}).qty;
        return !!item && typeof item === 'object' && !Array.isArray(item)
          && typeof (item as {id?:unknown}).id === 'string'
          && (item as {id:string}).id.length > 0
          && typeof qty === 'number' && Number.isSafeInteger(qty) && qty > 0 && qty <= 1000;
      }));
    } else if (rawCart !== null) {
      // Only invalid stored JSON is removed. Disabled storage is left alone.
      removeBrowserStorage('local', CART_STORAGE_KEY);
    }
    const savedAddress = readBrowserStorage('local', DELIVERY_ADDRESS_STORAGE_KEY);
    if (savedAddress?.trim()) setCurrentAddress(savedAddress.trim().slice(0, 600));
    setCartRestored(true);
  }, []);

  useEffect(() => {
    if (!cartRestored) return;
    writeBrowserStorage('local', CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart, cartRestored]);

  useEffect(() => {
    const address = currentAddress.trim();
    if (address && address !== 'Location not set') {
      writeBrowserStorage('local', DELIVERY_ADDRESS_STORAGE_KEY, address);
    }
  }, [currentAddress]);

  useEffect(() => {
    const fetchAppContent = async () => {
      setProductsLoading(true);
      const rawCachedProducts = readBrowserStorage('local', 'zeshu_products');
      const cachedProducts = parseStoredArray(rawCachedProducts, 500);
      if (cachedProducts) {
        // Ignore invalid browser cache data rather than render a malformed
        // product object and crash the installed Android/PWA storefront.
        const validProducts = cachedProducts.filter((product): product is any =>
          product !== null && typeof product === 'object' && !Array.isArray(product)
          && (typeof (product as {id?:unknown}).id === 'string' || typeof (product as {id?:unknown}).id === 'number')
          && typeof (product as {name?:unknown}).name === 'string');
        if (validProducts.length === cachedProducts.length) setProducts(validProducts);
        else removeBrowserStorage('local', 'zeshu_products');
      } else if (rawCachedProducts !== null) {
        removeBrowserStorage('local', 'zeshu_products');
      }
      // Product and seller requests are independent. Do not make shoppers wait
      // for one response before the other starts on a mobile connection.
      // Seller metadata enhances product cards but is NOT required before we
      // can show the verified product catalogue. A slow seller endpoint must not
      // keep six skeleton cards on screen indefinitely.
      void fetch('/api/marketplace/sellers', { cache: 'no-store' })
        .then(async response => response.ok ? response.json().catch(() => ({})) : ({}))
        .then(sellerPayload => {
          const sellerRows = Array.isArray(sellerPayload?.sellers) ? sellerPayload.sellers as MarketplaceSeller[] : [];
          setMarketplaceSellers(Object.fromEntries(sellerRows.map((seller) => [String(seller.id), seller])));
        }).catch(() => setMarketplaceSellers({}));
      try {
        const { data: freshProducts, error: productsError } = await supabase.from('products').select('*');
        if (productsError || !freshProducts) {
          // A cached product image/price must never be mistaken for current
          // inventory after a failed live refresh.
          setContentError(true);
        } else {
          setProducts(freshProducts);
          setContentError(false);
          // Synchronous storage serialization can block entry-level Android
          // devices. Defer this optional cache write until after paint.
          const saveProducts = () => {
            // This optional cache is best-effort; storage exceptions are handled
            // inside the safe helper instead of crashing the storefront.
            writeBrowserStorage('local', 'zeshu_products', JSON.stringify(freshProducts));
          };
          if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(saveProducts, { timeout: 2000 });
          } else {
            setTimeout(saveProducts, 0);
          }
        }
      } catch {
        setContentError(true);
      } finally {
        setProductsLoading(false);
      }
    };
    
    void fetchAppContent();
    void checkUser();
    setIsDetectingLoc(false);
    // Full-document navigation can restore Home from the back/forward cache.
    // Pending product requests may have been aborted while leaving the page.
    // Refresh seller-backed data on restore so cart/search never uses empty stock.
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void fetchAppContent();
        void checkUser();
      }
    };
    window.addEventListener('pageshow', onReturn);
    return () => window.removeEventListener('pageshow', onReturn);
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user || null;
      setUser(nextUser);
      if (nextUser) void loadGrowthData();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const audiences = isJagtialDeliveryCity(currentAddress) ? 'INDIA,JAGTIAL' : 'INDIA';
    const loadMarketingCampaigns = async () => {
      try {
        const response = await fetch(`/api/marketing/campaigns?audiences=${encodeURIComponent(audiences)}`, { cache: 'no-store' });
        const payload = await response.json().catch(() => ({}));
        if (!cancelled && response.ok) setMarketingCampaigns(Array.isArray(payload.campaigns) ? payload.campaigns : []);
      } catch {
        if (!cancelled) setMarketingCampaigns([]);
      }
    };
    void loadMarketingCampaigns();
    return () => { cancelled = true; };
  }, [currentAddress]);

  useEffect(() => {
    marketingCampaigns.forEach((campaign) => {
      const campaignId = String(campaign?.id || '');
      if (!campaignId || marketingViewRef.current.has(campaignId)) return;
      marketingViewRef.current.add(campaignId);
      recordMarketingEvent(campaignId, 'VIEW');
    });
  }, [marketingCampaigns]);

  useEffect(() => {
    if (!user) {
      setAddressesLoaded(false);
      return;
    }
    if (user) {
      void loadAddresses();
      const fetchMyOrders = async () => {
        const { data, error } = await supabase.from('orders').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
        if (error) {
          if (process.env.NODE_ENV === 'development') console.error('Customer orders refresh failed:', error.message);
          setOrdersLoadError(true);
        } else if (data) {
          setOrdersLoadError(false);
          setMyOrders(data);
        }
      };
      fetchMyOrders();
      const orderChannel = supabase.channel('customer-orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${user.id}` }, (payload) => {
        const nextOrder = payload.new as { id?: string; created_at?: string; status?: string };
        const oldOrder = payload.old as { id?: string };
        setMyOrders((current) => {
          if (payload.eventType === 'DELETE') return current.filter((order) => order.id !== oldOrder.id);
          if (!nextOrder?.id) return current;
          return [nextOrder, ...current.filter((order) => order.id !== nextOrder.id)].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
        });
        if (nextOrder?.id) setTrackedOrder((current: any) => current?.id === nextOrder.id ? payload.new : current);
        if (nextOrder?.status === 'DELIVERED') void loadGrowthData();
      }).subscribe();
      return () => { supabase.removeChannel(orderChannel); };
    }
  }, [user]);

  useEffect(() => {
    if (!isAccountOpen || accountView !== 'SUPPORT' || !user) return;
    let mounted = true;
    let inFlight = false;
    const loadSupportConversations = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;
        const response = await fetch('/api/support/conversations', { headers: { Authorization: `Bearer ${token}` } });
        if (!mounted || !response.ok) return;
        const payload = await response.json().catch(() => ({}));
        setSupportConversations(Array.isArray(payload.conversations) ? payload.conversations : []);
      } finally {
        inFlight = false;
      }
    };
    void loadSupportConversations();
    const timer = window.setInterval(() => void loadSupportConversations(), 12000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, [accountView, isAccountOpen, user]);

  useEffect(() => {
    if (!isAccountOpen || accountView !== 'SUPPORT' || !selectedSupportConversationId || !user) return;
    let mounted = true;
    let inFlight = false;
    const loadSupportThread = async () => {
      if (inFlight || supportThreadRequestRef.current) return;
      inFlight = true;
      supportThreadRequestRef.current = true;
      setSupportThreadLoading(true);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;
        const response = await fetch(`/api/support/conversations/${selectedSupportConversationId}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!mounted || !response.ok) return;
        const payload = await response.json().catch(() => ({}));
        if (payload.conversation) {
          setSupportThread({ conversation: payload.conversation, messages: Array.isArray(payload.messages) ? payload.messages : [] });
          setSupportNotice((currentNotice) => payload.conversation.status === 'WAITING' || currentNotice !== 'A support agent has been requested.' ? currentNotice : '');
        }
      } finally {
        inFlight = false;
        supportThreadRequestRef.current = false;
        if (mounted) setSupportThreadLoading(false);
      }
    };
    void loadSupportThread();
    const timer = window.setInterval(() => void loadSupportThread(), 12000);
    return () => { mounted = false; window.clearInterval(timer); };
  }, [accountView, isAccountOpen, selectedSupportConversationId, supportThreadRefreshToken, user]);

  useEffect(() => {
    if (!isAccountOpen || accountView !== 'SUPPORT' || !selectedSupportConversationId || !user) return;
    const channel = supabase
      .channel(`customer-support-live-${selectedSupportConversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `conversation_id=eq.${selectedSupportConversationId}` }, () => {
        setSupportThreadRefreshToken((value) => value + 1);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'support_conversations', filter: `id=eq.${selectedSupportConversationId}` }, () => {
        setSupportThreadRefreshToken((value) => value + 1);
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [accountView, isAccountOpen, selectedSupportConversationId, user]);

  useEffect(() => {
    if (isAccountOpen && accountView === 'SUPPORT' && selectedSupportConversationId) return;
    setSupportNotice((currentNotice) => currentNotice === 'A support agent has been requested.' ? '' : currentNotice);
  }, [accountView, isAccountOpen, selectedSupportConversationId]);

  useEffect(() => {
    if (!SUPPORT_WHATSAPP_UI_ENABLED) return;
    if (!user) {
      supportWhatsappLoadedUserRef.current = null;
      setSupportWhatsappEnabled(false);
      setSupportWhatsappPhoneAvailable(false);
      setSupportWhatsappPreferenceLoaded(false);
      setSupportWhatsappPreferenceLoading(false);
      setSupportWhatsappPreferenceSaving(false);
      setSupportWhatsappPreferenceError('');
      return;
    }
    if (!isAccountOpen || accountView !== 'SUPPORT') return;
    if (supportWhatsappLoadedUserRef.current === user.id) return;

    let mounted = true;
    const controller = new AbortController();
    setSupportWhatsappEnabled(false);
    setSupportWhatsappPhoneAvailable(false);
    setSupportWhatsappPreferenceLoaded(false);
    setSupportWhatsappPreferenceLoading(true);
    setSupportWhatsappPreferenceError('');

    const loadSupportWhatsappPreference = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) throw new Error('Authentication required.');
        const response = await fetch('/api/support/notifications/whatsapp', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload || typeof payload.whatsapp_transactional_enabled !== 'boolean' || typeof payload.phone_available !== 'boolean') {
          throw new Error('Preference unavailable.');
        }
        if (!mounted) return;
        setSupportWhatsappEnabled(payload.whatsapp_transactional_enabled);
        setSupportWhatsappPhoneAvailable(payload.phone_available);
        setSupportWhatsappPreferenceLoaded(true);
        supportWhatsappLoadedUserRef.current = user.id;
      } catch (error) {
        if (!mounted || (error instanceof DOMException && error.name === 'AbortError')) return;
        setSupportWhatsappPreferenceError('WhatsApp preferences are temporarily unavailable. Please try again.');
      } finally {
        if (mounted) setSupportWhatsappPreferenceLoading(false);
      }
    };

    void loadSupportWhatsappPreference();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [accountView, isAccountOpen, user]);

  useEffect(() => {
    if (!user) {
      setRecentlyPurchased([]);
      setFrequentCategories([]);
      return;
    }
    const deliveredOrders = myOrders.filter((order) => order.status === 'DELIVERED').slice(0, 12);
    const productIds = Array.from(new Set(deliveredOrders.flatMap((order) => parseHistoricalOrderItems(order).map((entry) => entry.productId))));
    if (!productIds.length) {
      setRecentlyPurchased([]);
      setFrequentCategories([]);
      return;
    }
    let mounted = true;
    const loadRecentlyPurchased = async () => {
      const { data, error } = await supabase.from('products').select('*').in('id', productIds);
      if (!mounted) return;
      if (error) {
        if (process.env.NODE_ENV === 'development') console.error('Recently purchased products load failed:', error.message);
        setRecentlyPurchased([]);
        return;
      }
      const byId = new Map((data || []).map((product: any) => [String(product.id), product]));
      const ordered: any[] = [];
      const seen = new Set<string>();
      const categoryCounts = new Map<string, number>();
      deliveredOrders.forEach((order) => parseHistoricalOrderItems(order).forEach(({ productId }) => {
        const currentProduct = byId.get(productId);
        const quantity = parseHistoricalOrderItems(order).find((entry) => entry.productId === productId)?.quantity || 0;
        if (currentProduct?.category) categoryCounts.set(currentProduct.category, (categoryCounts.get(currentProduct.category) || 0) + quantity);
        if (!seen.has(productId) && byId.has(productId)) {
          seen.add(productId);
          ordered.push(byId.get(productId));
        }
      }));
      setRecentlyPurchased(ordered.slice(0, 10));
      setFrequentCategories(Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([category]) => category));
    };
    void loadRecentlyPurchased();
    return () => { mounted = false; };
  }, [user, myOrders]);

  useEffect(() => {
    const ids = products.map((product) => String(product.id)).filter(Boolean);
    if (!ids.length) { setProductAggregates({}); return; }
    void supabase.rpc('get_product_review_aggregates', { p_product_ids: ids }).then(({ data, error }) => {
      if (error) { if (process.env.NODE_ENV === 'development') console.error('Product review aggregates failed:', error.message); return; }
      const next: Record<string, { average_rating: number; review_count: number }> = {};
      (data || []).forEach((row: any) => { next[String(row.product_id)] = { average_rating: Number(row.average_rating), review_count: Number(row.review_count) }; });
      setProductAggregates(next);
    });
  }, [products]);

  useEffect(() => {
    if (trackedOrder?.status !== 'DELIVERED') { setReviewOrderId(null); return; }
    const purchased = parseHistoricalOrderItems(trackedOrder);
    setReviewOrderId(trackedOrder.id);
    setReviewProducts(purchased.map(({ productId }) => ({ id: productId, name: products.find((product) => String(product.id) === productId)?.name || `Product ${productId.slice(0, 8)}`, rating: 0, comment: '', existing: false })));
    setReviewExisting(false); setReviewError(null); setReviewSuccess(null);
    void (async () => {
      const [{ data: orderReview }, { data: productReviews }] = await Promise.all([
        supabase.from('order_reviews').select('overall_rating,delivery_rating,store_rating,comment').eq('order_id', trackedOrder.id).maybeSingle(),
        supabase.from('product_reviews').select('product_id,rating,comment').eq('order_id', trackedOrder.id),
      ]);
      if (orderReview) { setReviewExisting(true); setReviewOverall(Number(orderReview.overall_rating) || 0); setReviewDelivery(Number(orderReview.delivery_rating) || 0); setReviewStore(Number(orderReview.store_rating) || 0); setReviewComment(orderReview.comment || ''); }
      const byProduct = new Map((productReviews || []).map((review: any) => [String(review.product_id), review]));
      setReviewProducts((current) => current.map((item) => { const review = byProduct.get(item.id); return review ? { ...item, rating: Number(review.rating) || 0, comment: review.comment || '', existing: true } : item; }));
    })();
  }, [trackedOrder, products]);

  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set());
      setFavoriteProducts([]);
      return;
    }
    let mounted = true;
    const loadFavorites = async () => {
      const { data, error } = await supabase.from('customer_favorites').select('product_id,created_at').order('created_at', { ascending: false }).limit(100);
      if (!mounted) return;
      if (error) {
        if (process.env.NODE_ENV === 'development') console.error('Favorites load failed:', error.message);
        setFavoriteIds(new Set());
        setFavoriteProducts([]);
        return;
      }
      const ids = (data || []).map((entry: any) => String(entry.product_id));
      setFavoriteIds(new Set(ids));
      if (!ids.length) { setFavoriteProducts([]); return; }
      const { data: productsData, error: productsError } = await supabase.from('products').select('*').in('id', ids);
      if (!mounted) return;
      if (productsError) {
        if (process.env.NODE_ENV === 'development') console.error('Favorite products load failed:', productsError.message);
        setFavoriteProducts([]);
        return;
      }
      const byId = new Map((productsData || []).map((product: any) => [String(product.id), product]));
      const liveIds = ids.filter((id) => byId.has(id));
      setFavoriteIds(new Set(liveIds));
      setFavoriteProducts(liveIds.map((id) => byId.get(id)).filter(Boolean));
    };
    void loadFavorites();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    const deliveryIsActive = ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(trackedOrder?.status);
    const riderId = trackedOrder?.rider_id;
    const isOrderOwner = Boolean(user?.id && trackedOrder?.user_id === user.id);

    if (!isTrackingOpen || !deliveryIsActive || !riderId || !isOrderOwner) {
      setLiveRider(null);
      setRiderLocationState('idle');
      return;
    }

    let mounted = true;
    setRiderLocationState('loading');
    const loadRider = async () => {
      const { data, error } = await supabase
        .from('rider_location_feed')
        .select('rider_id,full_name,is_active,current_latitude,current_longitude,location_updated_at')
        .eq('rider_id', riderId)
        .maybeSingle();

      if (!mounted) return;
      if (error || !data) {
        setLiveRider(null);
        setRiderLocationState('unavailable');
        return;
      }
      setLiveRider(data);
      setRiderFreshnessNow(Date.now());
      setRiderLocationState('available');
    };
    void loadRider();

    const riderChannel = supabase
      .channel(`customer-rider-location-${trackedOrder.id}-${riderId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rider_location_feed', filter: `rider_id=eq.${riderId}` }, (payload) => {
        if (!mounted) return;
        const nextRider = payload.new as any;
        setLiveRider((current: any) => ({ ...current, ...nextRider, location_updated_at: nextRider?.location_updated_at }));
        setRiderFreshnessNow(Date.now());
        setRiderLocationState('available');
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(riderChannel);
    };
  }, [isTrackingOpen, trackedOrder?.id, trackedOrder?.rider_id, trackedOrder?.status, trackedOrder?.user_id, user?.id]);

  useEffect(() => {
    const deliveryIsActive = ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(trackedOrder?.status);
    const riderId = trackedOrder?.rider_id;
    const isOrderOwner = Boolean(user?.id && trackedOrder?.user_id === user.id);
    if (!isTrackingOpen || !deliveryIsActive || !riderId || !isOrderOwner) return;

    const updateFreshnessClock = () => setRiderFreshnessNow(Date.now());
    updateFreshnessClock();
    const timer = window.setInterval(updateFreshnessClock, 30_000);
    return () => window.clearInterval(timer);
  }, [isTrackingOpen, trackedOrder?.id, trackedOrder?.rider_id, trackedOrder?.status, trackedOrder?.user_id, user?.id]);

  useEffect(() => {
    const deliveryIsActive = ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(trackedOrder?.status);
    if (!isTrackingOpen || !deliveryIsActive || !trackedOrder?.id || !user?.id) {
      setEtaState('idle');
      setEtaDetails(null);
      return;
    }
    let mounted = true;
    let timer: number | undefined;
    const loadEta = async () => {
      if (!mounted) return;
      setEtaState((current) => current === 'available' || current === 'fallback' ? current : 'loading');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        if (mounted) setEtaState('unavailable');
        return;
      }
      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(trackedOrder.id)}/eta`, { headers: { Authorization: `Bearer ${session.access_token}` } });
        const payload = await response.json().catch(() => ({}));
        if (!mounted) return;
        if (payload?.source === 'GOOGLE_ROUTES') {
          setEtaDetails({ durationSeconds: Number(payload.durationSeconds), distanceMeters: Number(payload.distanceMeters), source: payload.source });
          setEtaState('available');
        } else if (payload?.source === 'FALLBACK') {
          setEtaDetails({ durationSeconds: Number(payload.durationSeconds), distanceMeters: Number(payload.distanceMeters), source: payload.source });
          setEtaState('fallback');
        } else {
          setEtaDetails(null);
          setEtaState('unavailable');
        }
      } catch {
        if (mounted) { setEtaDetails(null); setEtaState('unavailable'); }
      } finally {
        if (mounted) timer = window.setTimeout(() => void loadEta(), 60_000);
      }
    };
    void loadEta();
    return () => { mounted = false; if (timer) window.clearTimeout(timer); };
  }, [isTrackingOpen, trackedOrder?.id, trackedOrder?.status, user?.id]);

  const showToast = (msg: string) => { setToastMessage(msg); setTimeout(() => setToastMessage(null), 3000); };
  const checkDeliveryServiceArea = async (latitude: number, longitude: number) => {
    setDeliveryServiceability('CHECKING');
    try {
      const response = await fetch('/api/service-area/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude, longitude }),
      });
      const payload = await response.json().catch(() => ({}));
      const status = payload?.status === 'ELIGIBLE' || payload?.status === 'OUTSIDE_SERVICE_AREA'
        ? payload.status
        : 'SERVICE_AREA_UNAVAILABLE';
      setDeliveryServiceability(status);
      return { status, message: String(payload?.message || '') };
    } catch {
      setDeliveryServiceability('SERVICE_AREA_UNAVAILABLE');
      return { status: 'SERVICE_AREA_UNAVAILABLE' as const, message: 'We could not verify this delivery location.' };
    }
  };
  const showCheckoutError = (message: string, code?: string, requestId?: string) => {
    setCheckoutError({ message, code, requestId });
    if (!isCartOpen) showToast(message);
  };
  const getUtilityAuthHeaders = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      showToast('Please sign in to use this service.');
      return null;
    }
    return { Authorization: `Bearer ${session.access_token}` };
  };

  const confirmPendingGroceryOrder = async (pending: PendingGroceryConfirmation) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user || session.user.id !== pending.userId) {
      showToast('Sign in with the customer account that made this payment to finish confirmation.');
      return false;
    }

    let confirmationData: any;
    try {
      const confirmation = await fetch('/api/confirm-grocery-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          reservationId: pending.reservationId,
          razorpay_payment_id: pending.paymentId,
          razorpay_order_id: pending.razorpay_order_id,
          razorpay_signature: pending.razorpay_signature,
        }),
      });
      confirmationData = await confirmation.json();
      if (!confirmation.ok || !confirmationData.success) {
        showToast(confirmationData.error || 'Payment confirmation is still pending. Retry with the same payment; do not pay again.');
        return false;
      }
    } catch {
      showToast('Could not reach payment confirmation. Retry with the same payment; do not pay again.');
      return false;
    }

    removeBrowserStorage('session', PENDING_GROCERY_CONFIRMATION_KEY);
    const rewardMessage = Number(confirmationData.zeshuCashUsed || 0) > 0 ? ` ₹${Number(confirmationData.zeshuCashUsed).toFixed(0)} Zeshu Cash used.` : '';
    if (Number(confirmationData.zeshuCashUsed || 0) > 0) setRewardBalance((current) => Math.max(0, current - Number(confirmationData.zeshuCashUsed)));
    showToast(`${confirmationData.duplicate ? 'Order confirmation restored.' : 'Order placed!'}${rewardMessage}`);
    setCart([]);
    setIsCartOpen(false);
    const confirmedOrder = { ...confirmationData.order, zeshuCashUsed: confirmationData.zeshuCashUsed, pendingReward: confirmationData.pendingReward };
    setTrackedOrder(confirmedOrder);
    setMyOrders([confirmedOrder]);
    setIsTrackingOpen(true);
    return true;
  };

  useEffect(() => {
    if (!user) return;
    const storedConfirmation = readBrowserStorage('session', PENDING_GROCERY_CONFIRMATION_KEY);
    if (!storedConfirmation) return;
    try {
      const pending = JSON.parse(storedConfirmation) as PendingGroceryConfirmation;
      if (pending.userId !== user.id) return;
      showToast('Finishing your previous payment confirmation...');
      void confirmPendingGroceryOrder(pending);
    } catch {
      removeBrowserStorage('session', PENDING_GROCERY_CONFIRMATION_KEY);
    }
  }, [user]);

  const handleAutoDetectLocation = () => {
    if (isDetectingLoc) return;
    locationRequestRef.current += 1;
    const requestId = locationRequestRef.current;
    clearLocationWatcher();
    setIsDetectingLoc(true);
    const fallbackAddress = addresses.find((item) => item.id === selectedAddressId) || addresses.find((item) => item.is_default);
    const fallbackCoordinates = fallbackAddress && Number.isFinite(Number(fallbackAddress.latitude)) && Number.isFinite(Number(fallbackAddress.longitude))
      ? { latitude: Number(fallbackAddress.latitude), longitude: Number(fallbackAddress.longitude), accuracy: fallbackAddress.location_accuracy_meters ?? null, source: 'MANUAL_PIN' as const, displayAddress: formatAddress(fallbackAddress) }
      : null;
    const cachedLocation = (!user || (addressesLoaded && addresses.length === 0)) ? readConfirmedLocationCache() : null;
    const cachedCoordinates = cachedLocation ? { latitude: cachedLocation.latitude, longitude: cachedLocation.longitude, accuracy: cachedLocation.accuracy ?? null, source: cachedLocation.source || 'MANUAL_PIN' as const, displayAddress: cachedLocation.displayAddress } : null;
    const fallbackSelection = fallbackCoordinates || cachedCoordinates;
    const openSelector = (selection: { latitude: number; longitude: number; accuracy: number | null; source: 'DEVICE' | 'MANUAL_PIN'; displayAddress?: string } | null) => {
      if (requestId !== locationRequestRef.current) return;
      setLocationSelection(selection);
      setIsDetectingLoc(false);
      setLocationSelectorOpen(true);
    };
    if (!("geolocation" in navigator)) {
      openSelector(fallbackSelection);
      showToast('Location is not available. Search or place the pin manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition((position) => {
      const accuracy = Number(position.coords.accuracy);
      openSelector({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null, source: 'DEVICE' });
    }, () => {
      openSelector(fallbackSelection);
      showToast('We couldn\'t get a precise GPS location. Search or place the pin on the map.');
    }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 12000 });
  };

  const pickSingleContact = async () => {
    if (!('contacts' in navigator) || !('ContactsManager' in window)) {
      showToast('Contact picker is not supported on this device. Use the native Share button instead.');
      return null;
    }
    try {
      const contacts: any[] = await (navigator as any).contacts.select(['name', 'tel'], { multiple: false });
      const selected = contacts?.[0];
      const rawPhone = String(selected?.tel?.[0] || '');
      const phone = rawPhone.replace(/\D/g, '').slice(-10);
      const nameValue = Array.isArray(selected?.name) ? selected.name[0] : selected?.name;
      const name = String(nameValue || '').trim();
      if (!phone) {
        showToast('That contact has no usable mobile number.');
        return null;
      }
      return { name, phone };
    } catch {
      return null;
    }
  };

  const handleContactPicker = async () => {
    const selected = await pickSingleContact();
    if (!selected) return;
    setRechargeNumber(selected.phone);
    showToast(`Selected contact: ${selected.name || selected.phone}`);
  };

  const handleMedicineSearch = async () => {
    if (!medSearchQuery) return;
    setIsLoading(true);
    setMedResults(null);
    try {
      const res = await fetch(`/api/med-search?q=${medSearchQuery}&lat=18.7989&lng=78.9117`);
      const data = await res.json();
      if (data.success) { setMedResults(data); } else { showToast(data.message || "Failed to search medical network."); }
    } catch (err) { showToast("Failed to search medical network."); }
    setIsLoading(false);
  };

  useEffect(() => {
    if (activeService !== 'mobile') {
      setPlanDiscovery(null);
      setPlanDiscoveryError('');
    }
    if (activeService !== 'dth') {
      setDthPlans([]); setDthOperator(null); setDthInfo(null); setDthSearch(''); setDthLanguageFilter('All'); setSelectedDthPlanId(''); setDthSelectionMessage('');
    }
    if (activeService !== 'electricity') {
      setElectricityOperators([]); setElectricitySearch(''); setElectricityOperator(null); setElectricityBillNumber(''); setElectricityBill(null); setElectricityBillerInfo(null);
    }
    if (activeService !== 'water') {
      setWaterOperators([]); setWaterSearch(''); setWaterOperator(null); setWaterBillNumber(''); setWaterBill(null); setWaterBillerInfo(null);
    }
    if (activeService !== 'broadband') {
      setBroadbandOperators([]); setBroadbandSearch(''); setBroadbandOperator(null); setBroadbandConsumerNumber(''); setBroadbandInfo(null); setBroadbandBillerInfo(null);
    }
    if (activeService !== 'fastag') {
      setFastagOperators([]); setFastagSearch(''); setFastagOperator(null); setFastagVehicleNumber(''); setFastagInfo(null);
    }
    if (activeService !== 'gas') { setPipedGasOperators([]); setPipedGasSearch(''); setPipedGasOperator(null); setPipedGasConsumerNumber(''); setPipedGasInfo(null); }
    if (activeService !== 'lpg') { setLpgOperators([]); setLpgSearch(''); setLpgOperator(null); }
    setFetchedBill(null);
  }, [activeService]);

  const loadElectricityOperators = async () => {
    if (electricityOperators.length) return;
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setElectricityLoading(true);
    try {
      const response = await fetch('/api/electricity/operators', { headers });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setElectricityOperators(data.operators || []);
    } catch { showToast('Electricity providers are temporarily unavailable.'); }
    finally { setElectricityLoading(false); }
  };

  const loadWaterOperators = async () => {
    if (waterOperators.length) return;
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setWaterLoading(true);
    try { const response = await fetch('/api/water/operators', { headers }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setWaterOperators(data.operators || []); }
    catch { showToast('Water providers are temporarily unavailable.'); }
    finally { setWaterLoading(false); }
  };

  const loadWaterBillerInfo = async () => {
    if (!waterOperator) return showToast('Select a water provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setWaterLoading(true); setWaterBill(null); setWaterBillNumber('');
    try { const response = await fetch('/api/water/biller-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: waterOperator.operatorCode }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setWaterBillerInfo(data); }
    catch (error) { showToast(error instanceof Error ? error.message : 'Water provider metadata is temporarily unavailable.'); }
    finally { setWaterLoading(false); }
  };

  const fetchWaterBillDetails = async () => {
    if (!waterOperator || !waterBillerInfo) return showToast('Load the provider requirements first.');
    const field = waterBillerInfo.fields?.length === 1 ? waterBillerInfo.fields[0] : null;
    const normalized = waterBillNumber.trim();
    if (!field || !normalized || normalized.length > 80 || /[\u0000-\u001F\u007F]/.test(normalized) || (field.fieldType === 'NUMERIC' && !/^\d+$/.test(normalized)) || (field.minLength !== null && normalized.length < field.minLength) || (field.maxLength !== null && normalized.length > field.maxLength)) return showToast('Enter a valid water account/bill number.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setWaterLoading(true); setWaterBill(null);
    try { const response = await fetch('/api/water/fetch-bill', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: waterOperator.operatorCode, billNumber: normalized }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setWaterBill(data.bill || {}); }
    catch (error) { showToast(error instanceof Error ? error.message : "We couldn't fetch this water bill. Check the details and try again."); }
    finally { setWaterLoading(false); }
  };

  const loadBroadbandOperators = async () => {
    if (broadbandOperators.length) return;
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setBroadbandLoading(true);
    try { const response = await fetch('/api/broadband/operators', { headers }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setBroadbandOperators(data.operators || []); }
    catch { showToast('Broadband providers are temporarily unavailable.'); }
    finally { setBroadbandLoading(false); }
  };

  const loadBroadbandBillerInfo = async () => {
    if (!broadbandOperator) return showToast('Select a broadband provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setBroadbandLoading(true); setBroadbandInfo(null); setBroadbandConsumerNumber('');
    try { const response = await fetch('/api/broadband/biller-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: broadbandOperator.operatorCode }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setBroadbandBillerInfo(data); }
    catch (error) { showToast(error instanceof Error ? error.message : 'Broadband provider metadata is temporarily unavailable.'); }
    finally { setBroadbandLoading(false); }
  };

  const fetchBroadbandDetails = async () => {
    if (!broadbandOperator || !broadbandBillerInfo) return showToast('Load the provider requirements first.');
    const field = broadbandBillerInfo.fields?.length === 1 ? broadbandBillerInfo.fields[0] : null;
    const normalized = broadbandConsumerNumber.trim();
    if (!field || !normalized || normalized.length > 80 || /[\u0000-\u001F\u007F]/.test(normalized) || (field.fieldType === 'NUMERIC' && !/^\d+$/.test(normalized)) || (field.minLength !== null && normalized.length < field.minLength) || (field.maxLength !== null && normalized.length > field.maxLength)) return showToast('Enter a valid broadband customer/subscriber number.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setBroadbandLoading(true); setBroadbandInfo(null);
    try { const response = await fetch('/api/broadband/fetch-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: broadbandOperator.operatorCode, consumerNumber: normalized }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setBroadbandInfo(data.info || {}); }
    catch (error) { showToast(error instanceof Error ? error.message : "We couldn't fetch this broadband bill. Check the details and try again."); }
    finally { setBroadbandLoading(false); }
  };

  const loadFastagOperators = async () => {
    if (fastagOperators.length) return;
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setFastagLoading(true);
    try { const response = await fetch('/api/fastag/operators', { headers }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setFastagOperators(data.operators || []); }
    catch { showToast('FASTag providers are temporarily unavailable.'); }
    finally { setFastagLoading(false); }
  };

  const fetchFastagDetails = async () => {
    if (!fastagOperator) return showToast('Select a FASTag provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setFastagLoading(true); setFastagInfo(null);
    try { const response = await fetch('/api/fastag/fetch-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: fastagOperator.operatorCode, vehicleNumber: fastagVehicleNumber }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setFastagInfo(data.info || {}); }
    catch (error) { showToast(error instanceof Error ? error.message : "We couldn't fetch FASTag details. Check the provider and vehicle number and try again."); }
    finally { setFastagLoading(false); }
  };

  const loadPipedGasOperators = async () => { if (pipedGasOperators.length) return; const headers = await getUtilityAuthHeaders(); if (!headers) return; setPipedGasLoading(true); try { const response = await fetch('/api/piped-gas/operators', { headers }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setPipedGasOperators(data.operators || []); } catch { showToast('Piped Gas providers are temporarily unavailable.'); } finally { setPipedGasLoading(false); } };
  const fetchPipedGasDetails = async () => { if (!pipedGasOperator) return showToast('Select a Piped Gas provider first.'); const headers = await getUtilityAuthHeaders(); if (!headers) return; setPipedGasLoading(true); setPipedGasInfo(null); try { const response = await fetch('/api/piped-gas/fetch-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: pipedGasOperator.operatorCode, consumerNumber: pipedGasConsumerNumber }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setPipedGasInfo(data.info || {}); } catch (error) { showToast(error instanceof Error ? error.message : "We couldn't fetch Piped Gas details. Check the provider and consumer number and try again."); } finally { setPipedGasLoading(false); } };
  const loadLpgOperators = async () => { if (lpgOperators.length) return; const headers = await getUtilityAuthHeaders(); if (!headers) return; setLpgLoading(true); try { const response = await fetch('/api/lpg/operators', { headers }); const data = await response.json(); if (!response.ok) throw new Error(data.error); setLpgOperators(data.operators || []); } catch { showToast('LPG providers are temporarily unavailable.'); } finally { setLpgLoading(false); } };

  const fetchElectricityBillDetails = async () => {
    if (!electricityOperator || !electricityBillerInfo) return showToast('Load the provider requirements first.');
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(electricityBillNumber)) return showToast('Enter a valid electricity consumer/bill number.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setElectricityLoading(true); setElectricityBill(null);
    try {
      const response = await fetch('/api/electricity/fetch-bill', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: electricityOperator.operatorCode, billNumber: electricityBillNumber }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setElectricityBill(data.bill || {});
    } catch (error) { showToast(error instanceof Error ? error.message : "We couldn't fetch this electricity bill. Check the details and try again."); }
    finally { setElectricityLoading(false); }
  };

  const loadElectricityBillerInfo = async () => {
    if (!electricityOperator) return showToast('Select an electricity provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setElectricityLoading(true); setElectricityBill(null); setElectricityBillNumber('');
    try {
      const response = await fetch('/api/electricity/biller-info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ operatorCode: electricityOperator.operatorCode }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setElectricityBillerInfo(data);
    } catch (error) { showToast(error instanceof Error ? error.message : 'Electricity provider metadata is temporarily unavailable.'); }
    finally { setElectricityLoading(false); }
  };

  const detectDthOperator = async () => {
    if (!/^\d{6,20}$/.test(rechargeNumber)) return showToast('Enter a valid DTH subscriber/customer ID.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setDthLoading(true); setDthInfo(null); setDthPlans([]); setDthLanguageFilter('All'); setDthSelectionMessage('');
    try {
      const response = await fetch('/api/dth/operator', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ dthNumber: rechargeNumber }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDthOperator(data); showToast(`Detected ${data.operator}`);
    } catch (error) { showToast(error instanceof Error ? error.message : "We couldn't detect this DTH provider. Check the number and try again."); }
    finally { setDthLoading(false); }
  };

  const fetchDthPlansForCustomer = async () => {
    if (!dthOperator) return showToast('Detect the DTH provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setDthLoading(true); setDthSelectionMessage('');
    try {
      const response = await fetch('/api/dth/plans', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ dthNumber: rechargeNumber }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDthOperator({ operator: data.operator, operatorCode: data.operatorCode }); setDthPlans(data.plans || []); setDthLanguageFilter('All');
    } catch (error) { showToast(error instanceof Error ? error.message : 'DTH plans are temporarily unavailable.'); }
    finally { setDthLoading(false); }
  };

  const fetchDthAccountInfo = async () => {
    if (!dthOperator) return showToast('Detect the DTH provider first.');
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setDthLoading(true);
    try {
      const response = await fetch('/api/dth/info', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ dthNumber: rechargeNumber }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setDthInfo(data.info || {});
    } catch (error) { showToast(error instanceof Error ? error.message : 'Account details are temporarily unavailable.'); }
    finally { setDthLoading(false); }
  };

  const autoDetectAndFetchPlans = async (num: string) => {
    if (!/^[6-9]\d{9}$/.test(num)) { setPlanDiscoveryError('Enter a valid 10-digit Indian mobile number.'); return; }
    const headers = await getUtilityAuthHeaders(); if (!headers) return;
    setPlanDiscoveryLoading(true); setPlanDiscoveryError(''); setPlanDiscovery(null); setPlans([]); setSelectedPlanCategory('All'); setPlanSearch(''); setPlanVisibleCount(20); setPlanSelectionMessage(''); setSelectedPlanId('');
    try {
      const response = await fetch('/api/recharge/plans', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile: num }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Recharge plans are temporarily unavailable.');
      setPlanDiscovery(data); setSelectedOperator(data.operator || ''); setPlans(data.plans || []); showToast(`Plans found for ${data.operator}`);
    } catch (error) {
      setPlanDiscoveryError(error instanceof Error ? error.message : 'Recharge plans are temporarily unavailable.');
    } finally { setPlanDiscoveryLoading(false); }
  };

  const fetchOffers = async () => autoDetectAndFetchPlans(rechargeNumber);

  const fetchBillDetails = async () => {
    if (!rechargeNumber || !selectedOperator) return showToast("Enter the required details.");
    setIsLoading(true); setFetchedBill(null);
    try {
      const authHeaders = await getUtilityAuthHeaders();
      if (!authHeaders) { setIsLoading(false); return; }
      const opCode = OPERATORS_DATA[activeService][selectedOperator];
      const res = await fetch(`/api/fetch-bill?service=${activeService}&number=${rechargeNumber}&operatorCode=${opCode}`, { headers: authHeaders });
      const data = await res.json();
      if (data.success && data.bill) { setFetchedBill(data.bill); setRechargeAmount(data.bill.DueAmount); showToast("Bill Details Fetched!"); } 
    } catch (err) {
      if (process.env.NODE_ENV === 'development') console.error('Bill lookup failed:', err instanceof Error ? err.message : 'unknown error');
      showToast('Unable to fetch bill details right now. Please try again.');
    }
    setIsLoading(false);
  };

  const checkUser = async () => { const { data: { session } } = await supabase.auth.getSession(); if (session) { setUser(session.user); void loadGrowthData(); } };
  const loadAddresses = async () => {
    if (!user) return;
    const { data, error } = await supabase.from('customer_addresses').select('*').order('is_default', { ascending: false }).order('created_at', { ascending: false });
    if (error) { if (process.env.NODE_ENV === 'development') console.error('Customer addresses load failed:', error.message); return; }
    const next = (data || []) as CustomerAddress[];
    setAddresses(next);
    setAddressesLoaded(true);
    const defaultAddress = next.find((address) => address.is_default);
    if (!selectedAddressId && defaultAddress) setSelectedAddressId(defaultAddress.id);
    if (defaultAddress) {
      setCurrentAddress(formatAddress(defaultAddress));
      if (isValidLocationCoordinate(defaultAddress.latitude, defaultAddress.longitude)) {
        void checkDeliveryServiceArea(Number(defaultAddress.latitude), Number(defaultAddress.longitude));
      } else {
        setDeliveryServiceability('UNKNOWN');
      }
    }
  };
  const resetNewAddressForm = () => {
    setEditingAddress(null);
    setLocationAccuracy(null);
    setAddressForm({
      label: 'Home',
      recipient_name: '',
      phone: '',
      address_line: '',
      landmark: '',
      city: '',
      state: '',
      postal_code: '',
      latitude: '',
      longitude: '',
      is_default: addresses.length === 0,
    });
  };

  const startNewAddressWithAutoDetect = () => {
    resetNewAddressForm();
    setAddressFormOpen(false);
    handleAutoDetectLocation();
  };

  const openAddressForm = (address?: CustomerAddress) => {
    setEditingAddress(address || null);
    setLocationAccuracy(address?.location_accuracy_meters ?? null);
    setAddressForm(address ? { label: address.label, recipient_name: address.recipient_name || '', phone: address.phone || '', address_line: address.address_line, landmark: address.landmark || '', city: address.city, state: address.state, postal_code: address.postal_code || '', latitude: address.latitude === null ? '' : String(address.latitude), longitude: address.longitude === null ? '' : String(address.longitude), is_default: address.is_default } : { label: 'Home', recipient_name: '', phone: '', address_line: '', landmark: '', city: '', state: '', postal_code: '', latitude: '', longitude: '', is_default: addresses.length === 0 });
    setAddressFormOpen(true);
  };
  const openAddressMapForForm = () => {
    const latitude = addressForm.latitude.trim() ? Number(addressForm.latitude) : null;
    const longitude = addressForm.longitude.trim() ? Number(addressForm.longitude) : null;
    const displayAddress = [addressForm.address_line, addressForm.landmark, addressForm.city, addressForm.state, addressForm.postal_code].filter(Boolean).join(', ');
    if (latitude !== null && longitude !== null && isValidLocationCoordinate(latitude, longitude)) {
      setLocationSelection({
        latitude,
        longitude,
        accuracy: locationAccuracy,
        source: locationAccuracy !== null ? 'DEVICE' : 'MANUAL_PIN',
        ...(displayAddress ? { displayAddress } : {}),
      });
    } else {
      setLocationSelection(null);
    }
    setLocationSelectorOpen(true);
  };
  const useSavedAddressForCheckout = async (address: CustomerAddress, openCartAfter = false) => {
    if (!isValidLocationCoordinate(address.latitude, address.longitude)) {
      setDeliveryServiceability('SERVICE_AREA_UNAVAILABLE');
      setLocationSelection(null);
      openAddressForm(address);
      showToast('Confirm this saved address on the map before using it for delivery.');
      return;
    }
    const area = await checkDeliveryServiceArea(Number(address.latitude), Number(address.longitude));
    if (area.status !== 'ELIGIBLE') {
      setLocationSelection({
        latitude: Number(address.latitude),
        longitude: Number(address.longitude),
        accuracy: address.location_accuracy_meters ?? null,
        source: address.location_source === 'DEVICE' ? 'DEVICE' : 'MANUAL_PIN',
        displayAddress: formatAddress(address),
      });
      setLocationSelectorOpen(true);
      showToast(area.status === 'OUTSIDE_SERVICE_AREA'
        ? 'Physical delivery is not available at this address. Choose a location inside the Jagtial service area.'
        : 'We could not verify this saved delivery address. Confirm the pin again.');
      return;
    }
    setSelectedAddressId(address.id);
    setCurrentAddress(formatAddress(address));
    setLocationSelection({
      latitude: Number(address.latitude),
      longitude: Number(address.longitude),
      accuracy: address.location_accuracy_meters ?? null,
      source: address.location_source === 'DEVICE' ? 'DEVICE' : 'MANUAL_PIN',
      displayAddress: formatAddress(address),
    });
    if (openCartAfter) {
      setIsAccountOpen(false);
      setIsCartOpen(true);
    }
  };

  const addressSaveErrorMessage = (error: any) => {
    const message = String(error?.message || '').toLowerCase();
    if (!message) return 'We could not save this address. Please try again.';
    if (message.includes('authentication required') || message.includes('jwt') || message.includes('session')) return 'Your sign-in session expired. Please sign in again and save the address.';
    if (message.includes('phone') || message.includes('customer_addresses_phone_check')) return 'Enter a valid delivery phone number, or leave it blank.';
    if (message.includes('address_line') || message.includes('required address fields')) return 'Check the house/street, city and state fields.';
    if (message.includes('postal') || message.includes('pin')) return 'Enter a valid PIN code.';
    if (message.includes('latitude') || message.includes('longitude') || message.includes('coordinates') || message.includes('location')) return 'Please confirm the delivery pin on the map again.';
    if (message.includes('duplicate') || message.includes('one_default')) return 'We could not update the default address. Please retry once.';
    return 'We could not save this address. Please try again.';
  };

  const saveAddressRpc = async (locationPayload: Record<string, unknown>) => {
    let result = await supabase.rpc('customer_upsert_address_with_location', locationPayload);
    if (result.error?.code === 'PGRST202' || /function .*customer_upsert_address_with_location/i.test(result.error?.message || '')) {
      const { p_location_accuracy_meters: _accuracy, p_location_source: _source, ...legacyPayload } = locationPayload as any;
      result = await supabase.rpc('customer_upsert_address', legacyPayload);
    }
    if (result.error && /authentication required|jwt|session/i.test(result.error.message || '')) {
      const refreshed = await supabase.auth.refreshSession();
      if (refreshed.data.session) {
        result = await supabase.rpc('customer_upsert_address_with_location', locationPayload);
      }
    }
    return result;
  };

  const saveAddress = async (event: React.FormEvent) => {
    event.preventDefault();
    if (addressSaving) return;

    const label = addressForm.label.trim();
    const recipientName = addressForm.recipient_name.trim();
    const phone = addressForm.phone.trim();
    const addressLine = addressForm.address_line.trim();
    const landmark = addressForm.landmark.trim();
    const city = addressForm.city.trim();
    const state = addressForm.state.trim();
    const postalCode = addressForm.postal_code.trim();

    if (!label || !addressLine || !city || !state) return showToast('House/street, city and state are required.');
    if (label.length > 40) return showToast('Address label is too long.');
    if (addressLine.length > 240) return showToast('House/street address is too long.');
    if (landmark.length > 160) return showToast('Landmark is too long.');
    if (city.length > 80 || state.length > 80) return showToast('City or state is too long.');
    if (recipientName.length > 120) return showToast('Recipient name is too long.');
    const phoneDigits = phone.replace(/\D/g, '');
    if (phone && (phoneDigits.length < 7 || phoneDigits.length > 15)) return showToast('Enter a valid delivery phone number, or leave it blank.');
    if (postalCode && !/^\d{6}$/.test(postalCode)) return showToast('Enter a valid 6-digit PIN code.');

    const latitude = addressForm.latitude.trim() ? Number(addressForm.latitude) : null;
    const longitude = addressForm.longitude.trim() ? Number(addressForm.longitude) : null;
    if ((latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) return showToast('Please confirm a valid delivery pin on the map.');
    if (latitude === null || longitude === null) return showToast('Confirm the delivery entrance on the map before saving.');

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      setAddressFormOpen(false);
      setIsAuthModalOpen(true);
      return showToast('Please sign in before saving a delivery address.');
    }

    setAddressSaving(true);
    const area = await checkDeliveryServiceArea(latitude, longitude);
    if (area.status !== 'ELIGIBLE') {
      setAddressSaving(false);
      showToast(area.status === 'OUTSIDE_SERVICE_AREA'
        ? 'This pin is outside the current Jagtial delivery area. Choose another location.'
        : 'We could not verify this delivery pin. Please try the map again.');
      return;
    }

    const locationPayload = {
      p_address_id: editingAddress?.id || null,
      p_label: label,
      p_recipient_name: recipientName || null,
      p_phone: phone || null,
      p_address_line: addressLine,
      p_landmark: landmark || null,
      p_city: city,
      p_state: state,
      p_postal_code: postalCode || null,
      p_latitude: latitude,
      p_longitude: longitude,
      p_is_default: addressForm.is_default,
      p_location_accuracy_meters: locationAccuracy,
      p_location_source: locationAccuracy !== null ? 'DEVICE' : 'MANUAL_PIN',
    };

    const result = await saveAddressRpc(locationPayload);
    setAddressSaving(false);

    if (result.error) {
      if (process.env.NODE_ENV === 'development') console.error('Customer address save failed:', result.error.message);
      const friendly = addressSaveErrorMessage(result.error);
      if (/sign-in session expired/i.test(friendly)) {
        setAddressFormOpen(false);
        setIsAuthModalOpen(true);
      }
      return showToast(friendly);
    }

    const saved = result.data as CustomerAddress | null;
    if (saved?.id) {
      setSelectedAddressId(saved.id);
      setCurrentAddress(formatAddress(saved));
      setDeliveryServiceability('ELIGIBLE');
    }
    setAddressFormOpen(false);
    setExpandedCartSection(null);
    showToast('Address saved and ready for delivery.');
    await loadAddresses();
  };
  const setDefaultAddress = async (addressId: string) => {
    const { error } = await supabase.rpc('customer_set_default_address', { p_address_id: addressId });
    if (error) return showToast('Could not update the default address.');
    setSelectedAddressId(addressId); await loadAddresses(); showToast('Default address updated.');
  };
  const requestDeleteAddress = (address: CustomerAddress) => {
    if (address.is_default && addresses.some((candidate) => candidate.id !== address.id)) {
      showToast('Set another address as default before removing this one.');
      return;
    }
    setAddressPendingDelete(address);
  };
  const deleteAddress = async (addressId?: string) => {
    if (addressId) {
      const address = addresses.find((candidate) => candidate.id === addressId);
      if (address) requestDeleteAddress(address);
      return;
    }
    if (!addressPendingDelete || addressDeleting) return;
    setAddressDeleting(true);
    const { error } = await supabase.rpc('customer_delete_address', { p_address_id: addressPendingDelete.id });
    setAddressDeleting(false);
    if (error) return showToast('Couldn\'t remove this address. Please try again.');
    if (selectedAddressId === addressPendingDelete.id) {
      setSelectedAddressId(null);
      setCurrentAddress('Location not set');
    }
    setAddressPendingDelete(null);
    await loadAddresses();
    showToast('Address removed.');
  };
  const formatAddress = (address: CustomerAddress) => [address.address_line, address.landmark, address.city, address.state, address.postal_code].filter(Boolean).join(', ');
  const reorder = async (order: any) => {
    if (reorderingId) return;
    setReorderingId(order.id);
    const historicalItems = parseHistoricalOrderItems(order);
    const ids = historicalItems.map((entry) => entry.productId);
    const { data: currentProducts, error } = ids.length ? await supabase.from('products').select('*').in('id', ids) : { data: [] as any[], error: null };
    if (error) { setReorderingId(null); return showToast('Could not check current product availability. Please try again.'); }
    const validProducts = (currentProducts || []).filter((product: any) => product.vendor_id && product.in_stock !== false && (product.quantity === null || Number(product.quantity) > 0));
    const targetVendorId = validProducts[0]?.vendor_id;
    const cartVendorIds = Array.from(new Set(cart.map((entry) => entry.item?.vendor_id).filter(Boolean)));
    if (targetVendorId && cartVendorIds.some((vendorId) => vendorId !== targetVendorId)) { setReorderingId(null); return showToast('Your cart contains items from another store. Checkout one store at a time.'); }
    const productById = new Map(validProducts.map((product: any) => [String(product.id), product]));
    let addedCount = 0;
    let unavailableCount = 0;
    setCart((current) => {
      const next = [...current];
      historicalItems.forEach(({ productId, quantity }) => {
        const product = productById.get(productId);
        if (!product) { unavailableCount += 1; return; }
        const existing = next.find((entry) => String(entry.item.id) === productId);
        const existingQuantity = existing?.qty || 0;
        const maxQuantity = product.quantity === null ? existingQuantity + quantity : Number(product.quantity);
        const nextQuantity = Math.min(existingQuantity + quantity, maxQuantity);
        if (nextQuantity <= existingQuantity) { unavailableCount += 1; return; }
        addedCount += nextQuantity - existingQuantity;
        if (existing) existing.qty = nextQuantity; else next.push({ item: product, qty: nextQuantity });
      });
      return next;
    });
    setReorderingId(null); setIsAccountOpen(false); setIsCartOpen(true);
    if (!addedCount) showToast('These products are currently unavailable.');
    else if (unavailableCount) showToast('Available items were added. Some products are currently unavailable.');
    else showToast('Items added to your cart.');
  };

  const submitReview = async () => {
    if (!reviewOrderId || reviewOverall < 1 || reviewLoading) return;
    setReviewLoading(true); setReviewError(null); setReviewSuccess(null);
    try {
      const { error } = await supabase.rpc('customer_submit_order_review', {
        p_order_id: reviewOrderId,
        p_overall_rating: reviewOverall,
        p_delivery_rating: reviewDelivery || null,
        p_store_rating: reviewStore || null,
        p_comment: reviewComment.trim() || null,
      });
      if (error) throw error;
      for (const product of reviewProducts.filter((item) => item.rating > 0)) {
        const { error: productError } = await supabase.rpc('customer_submit_product_review', { p_order_id: reviewOrderId, p_product_id: product.id, p_rating: product.rating, p_comment: product.comment.trim() || null });
        if (productError) throw productError;
      }
      setReviewSuccess('Thanks — your verified review was saved.');
      setToastMessage('Review saved');
      setTimeout(() => setToastMessage(null), 2500);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') console.error('Review submission failed:', error?.message || error);
      setReviewError(error?.message?.includes('delivered') ? 'Only delivered orders can be reviewed.' : 'We could not save your review. Please try again.');
    } finally { setReviewLoading(false); }
  };

  const openPublicReviews = async (product: any) => {
    setPublicReviewProduct(product); setPublicReviews([]); setPublicReviewsLoading(true);
    const { data, error } = await supabase.rpc('get_public_product_reviews', { p_product_id: product.id, p_limit: 20, p_offset: 0 });
    if (error && process.env.NODE_ENV === 'development') console.error('Public reviews load failed:', error.message);
    setPublicReviews(data || []); setPublicReviewsLoading(false);
  };
  const loadGrowthData = async () => {
    setRewardHistoryLoading(true);
    const [{ data: balance }, { data: history }, { data: code }] = await Promise.all([
      supabase.rpc('get_my_reward_balance'),
      supabase.rpc('get_my_reward_history', { p_limit: 100 }),
      supabase.rpc('get_or_create_my_referral_code'),
    ]);
    setRewardBalance(Number(balance || 0));
    setRewardHistory(Array.isArray(history) ? history : []);
    setReferralCode(String(code || ''));
    setRewardHistoryLoading(false);
  };

  const rewardEventLabel = (entry: any) => {
    const eventType = String(entry?.event_type || '');
    if (eventType === 'ORDER_REWARD') return 'Order reward';
    if (eventType === 'MONTHLY_3RD_ORDER_BONUS' || eventType === 'MONTHLY_5TH_ORDER_BONUS') return 'Monthly milestone bonus';
    if (eventType === 'REFERRAL_REFERRER_BONUS') return 'Referral reward';
    if (eventType === 'REFERRAL_NEW_CUSTOMER_BONUS') return 'Welcome referral reward';
    if (eventType === 'CHECKOUT_REDEMPTION') return 'Used at checkout';
    return String(entry?.description || eventType.replace(/_/g, ' ').toLowerCase() || 'Zeshu Cash activity');
  };

  const filteredRewardHistory = rewardHistory.filter((entry) => {
    const amount = Number(entry?.amount || 0);
    if (rewardHistoryFilter === 'EARNED') return amount > 0;
    if (rewardHistoryFilter === 'USED') return amount < 0;
    return true;
  });

  const recentRewardEarned = rewardHistory.reduce((sum, entry) => sum + Math.max(0, Number(entry?.amount || 0)), 0);
  const recentRewardUsed = rewardHistory.reduce((sum, entry) => sum + Math.abs(Math.min(0, Number(entry?.amount || 0))), 0);

  const handleSendOtp = async () => {
    if (stagingQaAvailable) {
      showToast('Phone OTP is not enabled on Zeshu Staging. Use the staging test customer button below.');
      return;
    }
    if (!/^\d{10}$/.test(phoneNumber)) return showToast('Enter a valid 10-digit mobile number.');
    otpAbortRef.current?.abort();
    setOtp('');
    setOtpAutoFillStatus('');
    setIsLoading(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: `+91${phoneNumber}` });
    setIsLoading(false);
    if (!error) {
      setOtpSent(true);
      setOtpAutoFillStatus('OTP sent. Waiting for secure auto-fill…');
    } else {
      showToast('We could not start OTP delivery. Check the number and try again later.');
    }
  };

  const handleStagingQaLogin = async () => {
    if (!stagingQaAvailable || stagingQaLoading) return;
    setStagingQaLoading(true);
    try {
      const response = await fetch('/api/staging/test-session', { method: 'POST' });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.tokenHash) {
        throw new Error(typeof payload?.error === 'string' ? payload.error : 'Staging test sign-in is unavailable.');
      }

      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: String(payload.tokenHash),
        type: 'magiclink',
      });
      if (error || !data.session || !data.user) {
        throw new Error('Could not start the staging customer session.');
      }

      otpAbortRef.current?.abort();
      setUser(data.user);
      setOtp('');
      setOtpSent(false);
      setOtpAutoFillStatus('');
      setIsAuthModalOpen(false);
      void loadGrowthData();
      showToast('Staging test customer signed in. You can continue checkout.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Staging test sign-in is unavailable.');
    } finally {
      setStagingQaLoading(false);
    }
  };

  const toggleVoiceSearch = () => {
    if (isVoiceListening) {
      const recognition = speechRecognitionRef.current;
      try { recognition?.stop(); } catch { /* recognition may already be ending */ }
      setIsVoiceListening(false);
      return;
    }
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSearchMessage("Voice search isn't supported on this browser. You can still type your search.");
      return;
    }
    let receivedResult = false;
    let hadError = false;
    let recognition: any;
    try {
      recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => { setVoiceSearchMessage(''); setIsVoiceListening(true); };
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event?.results || []).map((result: any) => result?.[0]?.transcript || '').join(' ').trim();
        receivedResult = Boolean(transcript);
        if (transcript) { setSearchQuery(transcript); setActiveTab('home'); }
        else setVoiceSearchMessage('No speech detected. Try again.');
      };
      recognition.onerror = (event: any) => {
        hadError = true;
        const errorCode = String(event?.error || '');
        setVoiceSearchMessage(errorCode === 'not-allowed' || errorCode === 'service-not-allowed'
          ? 'Microphone permission was denied. You can still type your search.'
          : errorCode === 'no-speech'
            ? 'No speech detected. Try again.'
            : 'Voice search is unavailable right now. You can still type your search.');
        setIsVoiceListening(false);
      };
      recognition.onend = () => {
        setIsVoiceListening(false);
        speechRecognitionRef.current = null;
        if (!receivedResult && !hadError) setVoiceSearchMessage('No speech detected. Try again.');
      };
      speechRecognitionRef.current = recognition;
      setVoiceSearchMessage('');
      setIsVoiceListening(true);
      recognition.start();
    } catch {
      speechRecognitionRef.current = null;
      setIsVoiceListening(false);
      setVoiceSearchMessage('Voice search is unavailable right now. You can still type your search.');
    }
  };

  const verifyOtpToken = async (token: string, source: 'manual' | 'auto' = 'manual') => {
    const normalized = String(token || '').replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(normalized)) {
      if (source === 'manual') showToast('Enter the 6-digit OTP.');
      return false;
    }
    setIsLoading(true);
    const { data, error } = await supabase.auth.verifyOtp({ phone: `+91${phoneNumber}`, token: normalized, type: 'sms' });
    setIsLoading(false);
    if (data.session && data.user && !error) {
      otpAbortRef.current?.abort();
      setOtpAutoFillStatus('');
      setUser(data.session.user);
      setIsAuthModalOpen(false);
      setOtpSent(false);
      setOtp('');
      void loadGrowthData();
      showToast('Welcome back!');
      return true;
    }
    setOtpAutoFillStatus('Auto-fill could not verify this code. Enter the latest OTP from your SMS.');
    showToast('Incorrect or expired OTP. Please try again.');
    return false;
  };

  const handleVerifyOtp = async () => {
    await verifyOtpToken(otp, 'manual');
  };

  useEffect(() => {
    if (!otpSent || !isAuthModalOpen || typeof window === 'undefined') return;
    otpAbortRef.current?.abort();

    const controller = new AbortController();
    otpAbortRef.current = controller;
    const credentials = (navigator as any).credentials;

    if (!window.isSecureContext || !credentials?.get) {
      setOtpAutoFillStatus('OTP sent. Enter the 6-digit code from your SMS.');
      return () => controller.abort();
    }

    let active = true;
    setOtpAutoFillStatus('OTP sent. Waiting for secure auto-fill…');
    void (async () => {
      try {
        const credential = await credentials.get({
          otp: { transport: ['sms'] },
          signal: controller.signal,
        } as any);
        if (!active || controller.signal.aborted) return;
        const code = String((credential as any)?.code || '').replace(/\D/g, '').slice(0, 6);
        if (!/^\d{6}$/.test(code)) {
          setOtpAutoFillStatus('OTP sent. Enter the 6-digit code from your SMS.');
          return;
        }
        setOtp(code);
        setOtpAutoFillStatus('OTP detected securely. Verifying…');
        await verifyOtpToken(code, 'auto');
      } catch {
        if (active && !controller.signal.aborted) {
          setOtpAutoFillStatus('OTP sent. Enter the 6-digit code from your SMS.');
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [otpSent, isAuthModalOpen, phoneNumber]);
  const handleLogout = async () => { await supabase.auth.signOut(); setUser(null); setRewardBalance(0); setRewardHistory([]); setReferralCode(''); setUseZeshuCash(false); setZeshuCashAmount(''); setIsAccountOpen(false); showToast("Logged out."); };
  const openAccountHome = () => { setAccountView('HOME'); setIsAccountOpen(true); };
  const openCartAddressChooser = () => {
    setIsCartOpen(false);
    if (user) {
      setAccountView('ADDRESSES');
      setIsAccountOpen(true);
      return;
    }
    resetNewAddressForm();
    setAddressFormOpen(true);
  };
  const openAiSupport = () => {
    if (!user) {
      window.location.assign('/help');
      return;
    }
    setAccountView('SUPPORT');
    setIsAccountOpen(true);
  };
  const closeAccount = () => { setAccountView('HOME'); setIsAccountOpen(false); };
  const goToHome = () => {
    setActiveTab('home');
    setActiveCategory('All');
    setSearchQuery('');
    setVoiceSearchMessage('');
    setIsCartOpen(false);
    setIsAccountOpen(false);
    setIsAuthModalOpen(false);
    setIsTrackingOpen(false);
    setLocationSelectorOpen(false);
    if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) window.history.replaceState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const askSupportAssistant = async (questionOverride?: string) => {
    const question = (questionOverride ?? supportAssistantQuestion).trim();
    if (!question || supportAssistantBusy) return;
    const history = supportAssistantMessages.slice(-16);
    setSupportAssistantQuestion('');
    setSupportAssistantBusy(true);
    setSupportAssistantAnswer('');
    setSupportAssistantResolved(null);
    setSupportAssistantSource('');
    setSupportAssistantIntent('GENERAL');
    setSupportAssistantSuggestions([]);
    setSupportAssistantContextUsed([]);
    setSupportAssistantMessages((current) => [...current, { role: 'CUSTOMER', body: question }]);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        const answer = 'Please sign in so Zeshu can safely check your Zeshu account context when needed.';
        setSupportAssistantAnswer(answer);
        setSupportAssistantMessages((current) => [...current, { role: 'AI', body: answer }]);
        setSupportAssistantResolved(false);
        return;
      }
      const response = await fetch('/api/support/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ message: question, history }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'Zeshu Assistant is temporarily unavailable.');
      const answer = String(payload.answer || 'I could not resolve that safely. Please connect to Zeshu Support.');
      setSupportAssistantAnswer(answer);
      setSupportAssistantMessages((current) => [...current, { role: 'AI', body: answer }]);
      setSupportAssistantResolved(payload.resolved === true);
      setSupportAssistantSource(payload.source === 'ai' ? 'ai' : 'guided');
      setSupportAssistantIntent(String(payload.intent || 'GENERAL'));
      setSupportAssistantSuggestions(Array.isArray(payload.suggested_questions) ? payload.suggested_questions.slice(0, 3).map(String) : []);
      setSupportAssistantContextUsed(Array.isArray(payload.context_used) ? payload.context_used.map(String) : []);

      const transferredConversation = payload?.handoff?.created ? payload?.handoff?.conversation : null;
      if (transferredConversation?.id) {
        setSupportConversations((current) => [transferredConversation, ...current.filter((item) => item.id !== transferredConversation.id)]);
        setSelectedSupportConversationId(transferredConversation.id);
        setSupportThread(null);
        setSupportThreadRefreshToken((value) => value + 1);
        setSupportNotice('Zeshu Assistant transferred this to Zeshu Support with the context attached. You do not need to repeat the issue.');
      } else if (payload.resolved !== true) {
        setSupportMessage(question);
        setSupportSubject(supportCategoryForIntent(String(payload.intent || 'GENERAL'), question));
        setSupportNotice('The automatic transfer could not be completed. Your question is ready below so you can send it to Zeshu Support without retyping it.');
      }
    } catch (assistantError) {
      const answer = assistantError instanceof Error ? assistantError.message : 'Zeshu Assistant is temporarily unavailable.';
      setSupportAssistantAnswer(answer);
      setSupportAssistantMessages((current) => [...current, { role: 'AI', body: answer }]);
      setSupportAssistantResolved(false);
      setSupportAssistantSuggestions([]);
      setSupportAssistantContextUsed([]);
      setSupportMessage(question);
      setSupportSubject(supportCategoryForIntent('GENERAL', question));
      setSupportNotice('Assistant help is temporarily unavailable. Your question is ready for Zeshu Support below.');
    } finally {
      setSupportAssistantBusy(false);
    }
  };

  const clearSupportAssistantChat = () => {
    setSupportAssistantQuestion('');
    setSupportAssistantMessages([]);
    setSupportAssistantAnswer('');
    setSupportAssistantResolved(null);
    setSupportAssistantSource('');
    setSupportAssistantSuggestions([]);
    setSupportAssistantContextUsed([]);
  };

  const connectAssistantToHuman = () => {
    const latestCustomerMessage = [...supportAssistantMessages].reverse().find((message) => message.role === 'CUSTOMER')?.body || supportAssistantQuestion.trim();
    if (latestCustomerMessage) setSupportMessage(latestCustomerMessage);
    setSupportSubject(supportCategoryForIntent(supportAssistantIntent, latestCustomerMessage));
    setSelectedSupportConversationId(null);
    setSupportNotice('Your question is ready below. Add any order details and send it to Zeshu Support.');
  };

  const submitSupportConversation = async () => {
    if (!supportMessage.trim() || supportBusy) return;
    setSupportBusy(true); setSupportNotice('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { setSupportNotice('Your customer session has expired. Please sign in again.'); return; }
      const response = await fetch('/api/support/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject: supportSubject, message: supportMessage.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'Support is temporarily unavailable.');
      setSupportMessage('');
      setSupportNotice('Your message was saved for the support team.');
      setSupportConversations((current) => [payload.conversation, ...current.filter((item) => item.id !== payload.conversation?.id)]);
      if (payload.conversation?.id) {
        setSelectedSupportConversationId(payload.conversation.id);
        setSupportThread(null);
      }
    } catch (error) {
      setSupportNotice(error instanceof Error && error.message.includes('prepared') ? 'Support chat is being prepared. Please email support@zeshu.in.' : 'Support is temporarily unavailable. Please try again or email support@zeshu.in.');
    } finally { setSupportBusy(false); }
  };
  const sendSupportThreadMessage = async () => {
    if (!selectedSupportConversationId || !supportThreadMessage.trim() || supportThreadBusy || supportThread?.conversation?.status === 'RESOLVED') return;
    setSupportThreadBusy(true); setSupportNotice('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Your customer session has expired. Please sign in again.');
      const response = await fetch(`/api/support/conversations/${selectedSupportConversationId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'message', message: supportThreadMessage.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'Support is temporarily unavailable.');
      setSupportThreadMessage('');
      setSupportNotice('Your message was sent to the support team.');
      if (payload.message && supportThread) setSupportThread({ ...supportThread, conversation: { ...supportThread.conversation, status: 'OPEN', updated_at: payload.message.created_at }, messages: [...supportThread.messages, payload.message] });
      setSupportConversations((current) => current.map((item) => item.id === selectedSupportConversationId ? { ...item, status: 'OPEN', updated_at: payload.message?.created_at, last_message: { body: payload.message?.body || '', sender_role: 'CUSTOMER', created_at: payload.message?.created_at } } : item));
      setSupportThreadRefreshToken((value) => value + 1);
    } catch (error) {
      setSupportNotice(error instanceof Error ? error.message : 'Support is temporarily unavailable.');
    } finally { setSupportThreadBusy(false); }
  };
  const escalateSupportConversation = async () => {
    if (!selectedSupportConversationId || supportThreadBusy || !supportThread || supportThread.conversation.status === 'WAITING' || supportThread.conversation.status === 'RESOLVED') return;
    setSupportThreadBusy(true); setSupportNotice('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Your customer session has expired. Please sign in again.');
      const response = await fetch(`/api/support/conversations/${selectedSupportConversationId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'escalate' }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'Support is temporarily unavailable.');
      if (payload.conversation) setSupportThread({ ...supportThread, conversation: payload.conversation });
      setSupportNotice('A support agent has been requested.');
      setSupportConversations((current) => current.map((item) => item.id === selectedSupportConversationId ? { ...item, ...payload.conversation } : item));
    } catch (error) {
      setSupportNotice(error instanceof Error ? error.message : 'Support is temporarily unavailable.');
    } finally { setSupportThreadBusy(false); }
  };
  const openSupportConversation = (conversationId: string) => {
    setSelectedSupportConversationId(conversationId);
    setSupportThread(null);
    setSupportNotice('');
  };
  const startNewSupportConversation = () => {
    setSelectedSupportConversationId(null);
    setSupportThread(null);
    setSupportThreadMessage('');
    setSupportNotice('');
  };
  const updateSupportWhatsappPreference = async (enabled: boolean) => {
    if (!SUPPORT_WHATSAPP_UI_ENABLED || !supportWhatsappPreferenceLoaded || supportWhatsappPreferenceSaving || (enabled && !supportWhatsappPhoneAvailable)) return;
    const previousEnabled = supportWhatsappEnabled;
    setSupportWhatsappEnabled(enabled);
    setSupportWhatsappPreferenceSaving(true);
    setSupportWhatsappPreferenceError('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error('Authentication required.');
      const response = await fetch('/api/support/notifications/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || typeof payload.whatsapp_transactional_enabled !== 'boolean' || typeof payload.phone_available !== 'boolean') {
        throw new Error('Preference update failed.');
      }
      setSupportWhatsappEnabled(payload.whatsapp_transactional_enabled);
      setSupportWhatsappPhoneAvailable(payload.phone_available);
    } catch {
      setSupportWhatsappEnabled(previousEnabled);
      setSupportWhatsappPreferenceError('Could not update WhatsApp preferences. Please try again.');
    } finally {
      setSupportWhatsappPreferenceSaving(false);
    }
  };
  const applyReferral = async () => { const code = referralInput.trim().toUpperCase(); if (!code || referralApplying) return; setReferralApplying(true); setReferralMessage(''); const { error } = await supabase.rpc('apply_referral_code', { p_code: code }); setReferralApplying(false); if (error) { if (process.env.NODE_ENV === 'development') console.error('Referral code failed:', error.message); setReferralMessage('This referral code could not be applied.'); return; } setReferralInput(''); setReferralMessage('Referral applied. Complete your first delivered order to unlock the reward.'); };
  const inviteMessage = () => referralCode
    ? `Join me on Zeshu. Use my invite code ${referralCode} after signing in. Get Zeshu: https://zeshu.in/app`
    : 'Get Zeshu: https://zeshu.in/app';

  const copyReferralCode = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard?.writeText(referralCode);
      setReferralCopied(true);
      setReferralMessage('Invite code copied.');
      window.setTimeout(() => setReferralCopied(false), 1800);
    } catch {
      setReferralMessage(`Your invite code: ${referralCode}`);
    }
  };

  const shareReferralCode = async () => {
    if (!referralCode) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join Zeshu',
          text: inviteMessage(),
          url: 'https://zeshu.in/app',
        });
        return;
      }
      await navigator.clipboard?.writeText(inviteMessage());
      setReferralMessage('Invite message copied. Share it with a friend.');
    } catch { /* Native sharing was cancelled. */ }
  };

  const chooseInviteContact = async () => {
    if (inviteContactBusy) return;
    setInviteContactBusy(true);
    const selected = await pickSingleContact();
    setInviteContactBusy(false);
    if (!selected) return;
    setInviteContact(selected);
    setReferralMessage(`Ready to invite ${selected.name || selected.phone}. Nothing is sent until you confirm in your messaging app.`);
  };

  const textInviteContact = () => {
    if (!inviteContact || !referralCode) return;
    const destination = inviteContact.phone.replace(/\D/g, '');
    const body = encodeURIComponent(inviteMessage());
    window.location.href = `sms:${destination}?body=${body}`;
  };

  const toggleFavorite = async (product: any) => {
    if (!user) { setIsAuthModalOpen(true); return; }
    const productId = String(product.id);
    if (favoriteBusyId === productId) return;
    setFavoriteBusyId(productId);
    const isFavorite = favoriteIds.has(productId);
    const { error } = await supabase.rpc(isFavorite ? 'customer_remove_favorite' : 'customer_add_favorite', { p_product_id: product.id });
    setFavoriteBusyId(null);
    if (error) {
      if (process.env.NODE_ENV === 'development') console.error('Favorite update failed:', error.message);
      return showToast('Could not update favorites. Please try again.');
    }
    setFavoriteIds((current) => {
      const next = new Set(current);
      if (isFavorite) next.delete(productId); else next.add(productId);
      return next;
    });
    setFavoriteProducts((current) => isFavorite ? current.filter((entry) => String(entry.id) !== productId) : [product, ...current.filter((entry) => String(entry.id) !== productId)].slice(0, 100));
    showToast(isFavorite ? 'Removed from favorites.' : 'Added to favorites.');
  };
  
  const commitAddToCart = (product: any) => {
    if (!product?.vendor_id || product?.in_stock === false || Number(product?.quantity) <= 0) return showToast('This product is currently unavailable.');
    setCheckoutError(null);
    const existing = cart.find((entry) => String(entry.item.id) === String(product.id));
    const cartVendorIds = Array.from(new Set(cart.map((entry) => entry.item?.vendor_id).filter(Boolean)));
    if (product?.vendor_id && cartVendorIds.some((vendorId) => vendorId !== product.vendor_id)) return showToast('Checkout supports one store at a time.');
    if (existing && product.quantity !== null && existing.qty >= Number(product.quantity)) return showToast('Maximum available quantity already in your cart.');
    setCart(prev => { const current = prev.find((entry) => String(entry.item.id) === String(product.id)); return current ? prev.map(c => String(c.item.id) === String(product.id) ? { ...c, qty: c.qty + 1 } : c) : [...prev, { item: product, qty: 1 }]; });
    showToast(`${product.name} added`);
  };

  const addToCart = (product: any) => {
    if (!product?.vendor_id || product?.in_stock === false || Number(product?.quantity) <= 0) return showToast('This product is currently unavailable.');
    if (deliveryServiceability !== 'ELIGIBLE') {
      setPendingAddProduct(product);
      showToast(deliveryServiceability === 'OUTSIDE_SERVICE_AREA'
        ? 'Choose a delivery location inside the Jagtial service area to add physical products.'
        : 'Set your delivery location first. We will check whether Zeshu delivers there.');
      handleAutoDetectLocation();
      return;
    }
    commitAddToCart(product);
  };
  const removeFromCart = (productId: any) => { setCheckoutError(null); setCart(prev => { const existing = prev.find(c => c.item.id === productId); if (existing && existing.qty > 1) { return prev.map(c => c.item.id === productId ? { ...c, qty: c.qty - 1 } : c); } else { const newCart = prev.filter(c => c.item.id !== productId); if (newCart.length === 0) setIsCartOpen(false); return newCart; } }); };
  const clearCart = () => {
    if (!cart.length || !window.confirm('Clear every item from your cart?')) return;
    setCheckoutError(null);
    setCart([]);
    showToast('Cart cleared.');
  };

  // Reward redemption display math; checkout remains server-authoritative.
  const itemTotal = cart.reduce((acc, curr) => acc + (curr.item.price * curr.qty), 0);
  // Quote is advisory; checkout independently recomputes the fee from the saved
  // location and authoritative product prices. Never assume free shipping.
  const hasIndiaCartProduct = cart.some(entry => entry.item?.delivery_mode === 'INDIA_STANDARD');
  const [localDeliveryQuote, setLocalDeliveryQuote] = useState<{
    policy: 'LEGACY' | 'PAID_LOCAL_PILOT';
    eligible: boolean;
    deliveryFee: number;
    handlingFee: number;
    reason: string;
  } | null>(null);
  const [localQuotePending, setLocalQuotePending] = useState(false);
  useEffect(() => {
    if (itemTotal <= 0 || hasIndiaCartProduct) {
      setLocalDeliveryQuote(null);
      setLocalQuotePending(false);
      return;
    }
    const controller = new AbortController();
    const address = addresses.find(a => a.id === selectedAddressId) || addresses.find(a => a.is_default);
    setLocalQuotePending(true);
    setLocalDeliveryQuote(null);
    void fetch('/api/local-delivery-quote', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({
        subtotal: itemTotal,
        latitude: typeof address?.latitude === 'number' ? address.latitude : null,
        longitude: typeof address?.longitude === 'number' ? address.longitude : null,
      }),
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('Local quote unavailable');
      return response.json();
    }).then(data => {
      if (!controller.signal.aborted && data && typeof data.deliveryFee === 'number' && typeof data.handlingFee === 'number') {
        setLocalDeliveryQuote(data);
      }
    }).catch(() => { if (!controller.signal.aborted) setLocalDeliveryQuote(null); })
      .finally(() => { if (!controller.signal.aborted) setLocalQuotePending(false); });
    return () => controller.abort();
  }, [itemTotal, hasIndiaCartProduct, addresses, selectedAddressId]);
  const localQuoteReady = hasIndiaCartProduct || (!localQuotePending && localDeliveryQuote?.eligible === true);
  const deliveryCharge = localDeliveryQuote?.eligible ? localDeliveryQuote.deliveryFee : 0;
  const platformHandlingFee = localDeliveryQuote?.eligible ? localDeliveryQuote.handlingFee : 0;
  const freeDeliveryThreshold = 299;

  const copyPaymentReference = async (paymentId: unknown) => {
    const value = String(paymentId || '').trim();
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      showToast('Payment reference copied.');
    } catch {
      showToast(`Payment reference: ${value}`);
    }
  };

  const maskedPhone = (phone: string | undefined) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 4) return 'Protected account';
    return `+91 ••••••${digits.slice(-4)}`;
  };
  
  const getCustomerFirstName = (customer: any) => {
    const metadata = customer?.user_metadata;
    const raw = metadata?.first_name || metadata?.full_name || metadata?.name;
    const first = typeof raw === 'string' ? raw.trim().split(/\s+/)[0] : '';
    return first || 'there';
  };

  const zeshuCashMax = itemTotal > 0 ? Math.max(0, Math.min(rewardBalance, 20, Math.floor(itemTotal * 0.1))) : 0;
  const requestedZeshuCash = useZeshuCash ? Math.max(0, Math.min(Number(zeshuCashAmount || zeshuCashMax), zeshuCashMax)) : 0;
  const finalCartTotal = itemTotal > 0 ? (itemTotal + deliveryCharge + platformHandlingFee - requestedZeshuCash) : 0;
  const cartItemCount = cart.reduce((sum, entry) => sum + Number(entry.qty || 0), 0);
  const selectedDeliveryAddress = addresses.find((address) => address.id === selectedAddressId) || addresses.find((address) => address.is_default);
  const deliveryAddressSummary = currentAddress !== 'Location not set' && currentAddress.trim() ? currentAddress : selectedDeliveryAddress ? formatAddress(selectedDeliveryAddress) : '';
  const liveDeliveryStatus = ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(trackedOrder?.status);
  const hasLiveRiderCoordinates = Number.isFinite(Number(liveRider?.current_latitude)) && Number.isFinite(Number(liveRider?.current_longitude));
  const liveRiderMapUrl = hasLiveRiderCoordinates ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${liveRider.current_latitude},${liveRider.current_longitude}`)}` : '';
  const riderFreshness = hasLiveRiderCoordinates ? getRiderLocationFreshness(liveRider?.location_updated_at, riderFreshnessNow) : null;
  const activeOrder = myOrders.find((order) => ACTIVE_ORDER_STATUSES.includes(order?.status));

  const refreshCartAvailability = async () => {
    const ids = cart.map((entry) => entry.item?.id).filter(Boolean);
    if (!ids.length) return true;
    const { data, error } = await supabase.from('products').select('*').in('id', ids);
    if (error) return true; // Server reservation remains authoritative if this advisory refresh fails.
    const currentById = new Map((data || []).map((product: any) => [String(product.id), product]));
    const changed = cart.some((entry) => {
      const current = currentById.get(String(entry.item.id));
      return !current || current.price !== entry.item.price || current.in_stock === false || (current.quantity !== null && Number(current.quantity) < entry.qty);
    });
    if (!changed) return true;
    const changedNames: string[] = [];
    const nextCart = cart.flatMap((entry) => {
      const current = currentById.get(String(entry.item.id));
      if (!current || current.in_stock === false || (current.quantity !== null && Number(current.quantity) <= 0)) {
        changedNames.push(String(current?.name || entry.item?.name || 'An item'));
        return [];
      }
      const availableQuantity = current.quantity === null ? entry.qty : Math.max(0, Math.min(entry.qty, Number(current.quantity)));
      if (availableQuantity !== entry.qty || current.price !== entry.item.price) changedNames.push(String(current.name || entry.item?.name || 'An item'));
      return [{ ...entry, item: current, qty: availableQuantity }].filter((item) => item.qty > 0);
    });
    setCart(nextCart);
    showToast(`Some items in your cart have changed availability. Please review the updated quantities.${changedNames.length ? ` (${changedNames.join(', ')})` : ''}`);
    return false;
  };

  const validateCartFreshness = refreshCartAvailability;

  const handleCartCheckout = async (abandonPreviousCheckout = false, bypassOpeningGuard = false, automaticRecoveryTried = false) => {
    if (process.env.NODE_ENV === 'development') {
      console.info('Checkout button pressed', {
        cartLength: cart.length,
        cartProductIds: cart.map((entry) => String(entry.item?.id ?? '')),
        cartQuantities: cart.map((entry) => entry.qty),
        hasDeliveryAddress: currentAddress.trim().length > 0 && currentAddress !== 'Location not set',
        deliveryAddressLength: currentAddress.trim().length,
        hasAuthenticatedUser: Boolean(user),
      });
    }
    if (isCheckoutOpening && !bypassOpeningGuard) return;
    setCheckoutError(null);
    if (!cart.length || finalCartTotal === 0) return showCheckoutError('Add an available product before checkout.', 'INVALID_CHECKOUT_DATA');
    if (!hasIndiaCartProduct && !localQuoteReady) {
      return showCheckoutError('Confirm a Jagtial delivery address to see your final delivery and platform charges.', 'LOCAL_DELIVERY_QUOTE_UNAVAILABLE');
    }
    if (!user) return setIsAuthModalOpen(true);
    if (!currentAddress.trim() || currentAddress === 'Location not set' || currentAddress === 'Current GPS Location Synced') {
      setIsCartOpen(true);
      return showCheckoutError('Enter a delivery address before checkout.', 'INVALID_CHECKOUT_DATA');
    }
    if (currentAddress === 'Fetching precise location...') return showCheckoutError('Enter a delivery address before checkout.', 'INVALID_CHECKOUT_DATA');
    const checkoutDeliveryModes = new Set(cart.map((entry) => String(entry.item?.delivery_mode || 'LOCAL_STANDARD')));
    const checkoutHasIndia = checkoutDeliveryModes.has('INDIA_STANDARD');
    const checkoutHasLocal = [...checkoutDeliveryModes].some((mode) => mode !== 'INDIA_STANDARD');
    if (checkoutHasIndia && checkoutHasLocal) {
      setIsCartOpen(true);
      return showCheckoutError(CHECKOUT_ERROR_MESSAGES.MIXED_FULFILLMENT_UNSUPPORTED, 'MIXED_FULFILLMENT_UNSUPPORTED');
    }
    if (checkoutHasIndia) {
      if (!selectedAddressId || !/^\d{6}$/.test(String(selectedDeliveryAddress?.postal_code || ''))) {
        setIsCartOpen(true);
        return showCheckoutError(CHECKOUT_ERROR_MESSAGES.INDIA_PINCODE_REQUIRED, 'INDIA_PINCODE_REQUIRED');
      }
    } else if (selectedDeliveryAddress?.city && !isJagtialDeliveryCity(selectedDeliveryAddress.city)) {
      setIsCartOpen(true);
      return showCheckoutError(CHECKOUT_ERROR_MESSAGES.OUTSIDE_SERVICE_AREA, 'OUTSIDE_SERVICE_AREA');
    }
    if (!(await validateCartFreshness())) return showCheckoutError('Some items in your cart have changed availability. Please review the updated quantities.', 'PRODUCT_UNAVAILABLE');
    const checkoutVendorIds = cart.map((entry) => entry.item?.vendor_id).filter(Boolean).map(String);
    if (checkoutVendorIds.length !== cart.length || new Set(checkoutVendorIds).size !== 1) {
      return showCheckoutError(CHECKOUT_ERROR_MESSAGES.MULTI_VENDOR_CART, 'MULTI_VENDOR_CART');
    }
    // Razorpay's client script must load before we reserve inventory or create
    // a gateway order. In embedded Android browsers the script can be blocked,
    // causing orphaned PAYMENT_PENDING reservations with zero gateway attempts.
    // Avoid creating those reservations unless the payment UI can initialize.
    if (typeof (window as any).Razorpay !== 'function') {
      setIsCartOpen(true);
      return showCheckoutError(CHECKOUT_ERROR_MESSAGES.CHECKOUT_SDK_NOT_READY, 'CHECKOUT_SDK_NOT_READY');
    }
    setIsCheckoutOpening(true);
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const orderResponse = await fetch('/api/create-razorpay-order', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` }, body: JSON.stringify({ cartItems: cart, deliveryAddress: currentAddress, deliveryAddressId: selectedDeliveryAddress?.id || null, zeshuCashAmount: requestedZeshuCash, abandonPreviousCheckout }) });
      let orderData: any;
      try {
        orderData = await orderResponse.json();
      } catch {
        setIsLoading(false);
        setIsCheckoutOpening(false);
        showCheckoutError(CHECKOUT_ERROR_MESSAGES.CHECKOUT_INTERNAL_ERROR, 'CHECKOUT_RESPONSE_INVALID', undefined);
        return;
      }
      if (!orderResponse.ok || !orderData?.success) {
        const code = typeof orderData?.code === 'string' ? orderData.code : 'CHECKOUT_INTERNAL_ERROR';
        if (code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' || code === 'PREVIOUS_PAYMENT_REQUIRES_REVIEW') {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          setIsCheckingPaymentStatus(false);
          // A prior captured payment is never treated as unpaid, even when its
          // basket differs from the one the customer is buying today.
          showCheckoutError(
            code === 'PREVIOUS_TEST_PAYMENT_RECOVERED'
              ? 'Your earlier TEST payment was safely linked to its order. Your current basket has not been charged. You can review your orders or continue with this basket.'
              : 'Your earlier test payment was received but its order needs support review. Please do not pay again until it is resolved.',
            code,
            typeof orderData?.requestId === 'string' ? orderData.requestId : undefined,
          );
          if (code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' && user) {
            const { data: refreshedOrders } = await supabase.from('orders')
              .select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
            if (refreshedOrders) setMyOrders(refreshedOrders);
          }
          return;
        }
        if (code === 'ABANDONABLE_PAYMENT_CHECKOUT' && !abandonPreviousCheckout && !automaticRecoveryTried) {
          // The backend must verify the prior Razorpay order before superseding it.
          // Customer already asked to buy the current basket; no extra button needed.
          return await handleCartCheckout(true, true, true);
        }
        if ((code === 'PAYMENT_RECONCILIATION_REQUIRED' || code === 'ACTIVE_PAYMENT_CHECKOUT') && !automaticRecoveryTried) {
          // Reconcile silently on the BACKEND. Customers click Pay only once.
          // A bounded retry smooths transient gateway read errors, never a charge.
          setIsCheckingPaymentStatus(true);
          let safeForAnotherAttempt = false;
          try {
            if (session?.access_token) {
              for (let check = 0; check < 2; check++) {
                const statusResponse = await fetch('/api/checkout/payment-status', {
                  method: 'GET',
                  cache: 'no-store',
                  headers: { Authorization: `Bearer ${session.access_token}` },
                }).catch(() => null);
                const statusData = await statusResponse?.json().catch(() => ({}));
                if (statusResponse?.ok && statusData?.safeToRetry === true) {
                  safeForAnotherAttempt = true;
                  break;
                }
                // A definitive safety hold must never trigger an automatic charge.
                if (statusResponse?.ok && statusData?.status === 'CANNOT_CONFIRM') break;
                if (check === 0) await new Promise(resolve => setTimeout(resolve, 650));
              }
            }
          } finally {
            setIsCheckingPaymentStatus(false);
          }
          if (safeForAnotherAttempt) {
            setIsLoading(false);
            setIsCheckoutOpening(false);
            // New checkout rechecks state and stock again. At most one replay.
            return await handleCartCheckout(false, true, true);
          }
        }
        if (code === 'PAYMENT_RECONCILIATION_REQUIRED' || code === 'ACTIVE_PAYMENT_CHECKOUT' || code === 'ABANDONABLE_PAYMENT_CHECKOUT') {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showCheckoutError(
            "We couldn't open secure checkout just now. Your basket is saved. Please try again shortly, or contact support if money was deducted.",
            'CHECKOUT_SAFETY_HOLD',
            typeof orderData?.requestId === 'string' ? orderData.requestId : undefined,
          );
          return;
        }
        setIsLoading(false);
        setIsCheckoutOpening(false);
        const serverMessage = typeof orderData?.message === 'string' && orderData.message.trim()
          ? orderData.message.trim()
          : checkoutFailureMessage(code);
        showCheckoutError(serverMessage, code, typeof orderData?.requestId === 'string' ? orderData.requestId : undefined);
        return;
      }
      const orderId = orderData.orderId || orderData.id || orderData.order?.id;
      const reservationId = orderData.reservationId;
      if (typeof orderId !== 'string' || typeof reservationId !== 'string' || !Number.isSafeInteger(Number(orderData.amount)) || Number(orderData.amount) <= 0) throw new Error('Unable to prepare a verified payment checkout.');

      const resolvedFulfillmentMode = String(orderData.fulfillmentMode || 'LOCAL_STANDARD');
      if (resolvedFulfillmentMode === 'INDIA_STANDARD') {
        const shippingCharge = Math.max(0, Number(orderData.shippingCharge || 0));
        const payableNow = Math.max(0, Number(orderData.totalAmount || Number(orderData.amount) / 100));
        const etaDays = Number(orderData.estimatedDeliveryDays);
        const courierName = typeof orderData.courierName === 'string' && orderData.courierName.trim()
          ? orderData.courierName.trim()
          : 'selected courier';
        const shippingLine = orderData.freeShipping === true || shippingCharge === 0
          ? 'Shipping: FREE'
          : `Shipping: ₹${shippingCharge.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
        const etaLine = Number.isFinite(etaDays) && etaDays >= 0
          ? `Estimated delivery: about ${Math.ceil(etaDays)} day${Math.ceil(etaDays) === 1 ? '' : 's'}`
          : 'Estimated delivery will be shown by the courier after dispatch';
        const confirmed = window.confirm(
          `India delivery summary\n\n${shippingLine}\nCourier: ${courierName}\n${etaLine}\nPayable now: ₹${payableNow.toLocaleString('en-IN', { maximumFractionDigits: 2 })}\n\nContinue to secure payment?`,
        );
        if (!confirmed) {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showToast('Payment not started. Your checkout can be resumed if you continue later.');
          return;
        }
      } else if (checkoutDeliveryModes.size === 1 && checkoutDeliveryModes.has('LOCAL_30_MIN') && resolvedFulfillmentMode === 'LOCAL_STANDARD') {
        const confirmed = window.confirm('30-minute delivery is not available right now. Continue with standard local delivery instead?');
        if (!confirmed) {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showToast('Payment not started. Try again when 30-minute capacity is available.');
          return;
        }
      }

      if (orderData.stagingPaymentSimulator === true) {
        const confirmed = window.confirm(
          'STAGING TEST ONLY\n\nNo real money will be charged and Razorpay will not be contacted.\n\nSimulate a successful test payment and create this order in the isolated staging database?',
        );
        if (!confirmed) {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showToast('Staging test payment cancelled. No money was charged.');
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showCheckoutError('Your staging session has expired. Please sign in again.', 'SESSION_EXPIRED');
          return;
        }

        const simulationResponse = await fetch('/api/staging/complete-test-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ reservationId, orderId }),
        });
        const simulationData = await simulationResponse.json().catch(() => ({}));
        if (!simulationResponse.ok || simulationData?.success !== true || !simulationData?.order) {
          setIsLoading(false);
          setIsCheckoutOpening(false);
          showCheckoutError(
            typeof simulationData?.error === 'string' ? simulationData.error : 'The staging test order could not be completed.',
            'STAGING_TEST_CHECKOUT_FAILED',
          );
          return;
        }

        setCart([]);
        setIsCartOpen(false);
        setCheckoutError(null);
        setTrackedOrder(simulationData.order);
        setMyOrders((current) => [simulationData.order, ...current.filter((order) => order.id !== simulationData.order.id)]);
        setIsTrackingOpen(true);
        setIsLoading(false);
        setIsCheckoutOpening(false);
        showToast('Staging test order placed. No real payment was taken.');
        return;
      }

      let paymentSucceeded = false;
      let paymentAttemptFailed = false;
      const isTestPayment = String(orderData.keyId || '').startsWith('rzp_test_');
      setTestCheckoutReady(isTestPayment);
      if (isTestPayment) showToast('TEST: Choose Netbanking, then Success on the mock bank page. Do not use a real UPI app.');
      const options = {
        key: orderData.keyId, amount: Number(orderData.amount), currency: orderData.currency || 'INR', name: "Zeshu Super App", order_id: orderId,
        description: isTestPayment ? 'Sandbox only: use Netbanking mock-bank Success, not real UPI.' : 'Zeshu order',
        retry: { enabled: true },
        handler: async function (response: any) {
          paymentSucceeded = true;
          setIsLoading(true);
          const { data: { session } } = await supabase.auth.getSession();
          if (!session?.user || typeof response?.razorpay_payment_id !== 'string' || typeof response?.razorpay_order_id !== 'string' || typeof response?.razorpay_signature !== 'string') {
            showToast('Payment succeeded, but verification details were incomplete. Do not pay again.');
            setIsLoading(false);
            setIsCheckoutOpening(false);
            return;
          }
          const pendingConfirmation: PendingGroceryConfirmation = {
            userId: session.user.id,
            reservationId,
            paymentId: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          };
          writeBrowserStorage('session', PENDING_GROCERY_CONFIRMATION_KEY, JSON.stringify(pendingConfirmation));
          await confirmPendingGroceryOrder(pendingConfirmation);
          setIsLoading(false);
          setIsCheckoutOpening(false);
        },
        modal: {
          ondismiss: () => {
            if (paymentSucceeded || paymentAttemptFailed) return;
            setCheckoutError(null);
            // Dismissal can be intentional. Keep the cart without a scary
            // status prompt; the next checkout performs server-side checks.
            showToast('Checkout closed. Your basket is saved.');
            setIsLoading(false);
            setIsCheckoutOpening(false);
          },
        },
        theme: { color: "#075E45" },
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', (event: any) => {
        paymentAttemptFailed = true;
        const safe = (value: unknown) => typeof value === 'string' && /^[a-zA-Z0-9_ -]{1,64}$/.test(value) ? value.trim() : '';
        const code = safe(event?.error?.code), reason = safe(event?.error?.reason), step = safe(event?.error?.step);
        if (code || reason || step) console.info('[Zeshu checkout gateway diagnostics]', { code, reason, step });
        setIsLoading(false);
        setIsCheckoutOpening(false);
        setIsCartOpen(true);
        // Never initiate another charge automatically. Check the provider via
        // our authenticated, read-only backend before allowing the next tap.
        setIsCheckingPaymentStatus(true);
        setCheckoutError(null);
        void (async () => {
          try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.access_token) throw new Error('Session unavailable');
            const result = await fetch('/api/checkout/payment-status', {
              headers: { Authorization: `Bearer ${session.access_token}` },
              cache: 'no-store',
            });
            const confirmation = await result.json().catch(() => ({}));
            if (!result.ok || confirmation.safeToRetry !== true) throw new Error('Confirmation unavailable');
            // Only a provably unpaid order can be retried on a NEW customer tap.
            setCheckoutError(null);
          } catch {
            setCheckoutError({
              code: 'CHECKOUT_SAFETY_HOLD',
              message: "We couldn't reopen secure checkout right now. Your basket is saved. If your bank shows a debit, contact support before trying again.",
            });
          } finally {
            setIsCheckingPaymentStatus(false);
          }
        })();
        // Razorpay's own hosted UI may show a declined attempt, which Zeshu
        // cannot and must not misrepresent as a successful payment.
      });
      rzp.open();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const lower = message.toLowerCase();
      const stockFailure = lower.includes('stock') || lower.includes('quantity') || lower.includes('unavailable') || lower.includes('no longer available');
      if (stockFailure) await refreshCartAvailability();
      const safeMessage = lower.includes('price') ? 'A product price changed. Review your cart and try again.' : stockFailure ? 'One or more products are no longer available in that quantity.' : CHECKOUT_ERROR_MESSAGES.CHECKOUT_INTERNAL_ERROR;
      showCheckoutError(safeMessage, stockFailure ? 'INSUFFICIENT_STOCK' : 'CHECKOUT_INTERNAL_ERROR');
      setIsCheckoutOpening(false);
    }
    setIsLoading(false);
  };

  const handleRechargeCheckout = () => {
    showToast('Recharge fulfillment is currently unavailable. No payment has been started.');
  };

  const handleMobileTestPayment = async () => {
    if (testRechargeLoading || !planDiscovery || !rechargeAmount) return;
    setTestRechargeLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { showToast('Your customer session has expired. Please sign in again.'); setTestRechargeLoading(false); return; }
      const response = await fetch('/api/recharge/create-test-payment', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ mobile: rechargeNumber, planId: selectedPlanId, amount: Number(rechargeAmount) }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Test payment is unavailable.');
      const options = {
        key: data.keyId, amount: data.amount, currency: data.currency || 'INR', name: 'Zeshu Super App', description: 'Mobile recharge test payment', order_id: data.orderId,
        handler: async (paymentResponse: any) => {
          const verification = await fetch('/api/recharge/verify-test-payment', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(paymentResponse) });
          const result = await verification.json();
          showToast(result.paymentVerified ? 'Test payment successful. Recharge was not submitted to the operator.' : 'Test payment could not be verified.');
          setTestRechargeLoading(false);
        },
        modal: { ondismiss: () => setTestRechargeLoading(false) },
        theme: { color: '#075E45' },
      };
      const razorpay = new (window as any).Razorpay(options);
      razorpay.open();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Test payment is unavailable.');
      setTestRechargeLoading(false);
    }
  };

  return (
    <div data-zeshu-experience="glossy" className="zeshu-experience min-h-screen bg-[#F7F9F5] font-sans antialiased text-[#111827] overflow-x-clip relative">
      {locationSelectorOpen && <LocationSelector open={locationSelectorOpen} initial={locationSelection} onClose={() => { setLocationSelectorOpen(false); setPendingAddProduct(null); }} onExploreDigital={() => { setLocationSelectorOpen(false); setPendingAddProduct(null); setActiveTab('recharge'); }} onConfirm={(selection, address) => {
        setDeliveryServiceability('ELIGIBLE');
        setLocationSelection(selection);
        setLocationAccuracy(selection.accuracy);
        const details = selection.addressDetails;
        setAddressForm((current) => ({
          ...current,
          latitude: String(selection.latitude),
          longitude: String(selection.longitude),
          address_line: details?.addressLine || current.address_line,
          city: details?.city || current.city,
          state: details?.state || current.state,
          postal_code: details?.postalCode || current.postal_code,
        }));
        const displayAddress = (selection.displayAddress || details?.formattedAddress || address).trim();
        if (displayAddress) setCurrentAddress(displayAddress);
        try {
          window.localStorage.setItem(LAST_CONFIRMED_LOCATION_KEY, JSON.stringify({
            latitude: selection.latitude,
            longitude: selection.longitude,
            ...(displayAddress && displayAddress !== 'Move the map to your delivery location' && displayAddress !== 'Selected location' ? { displayAddress } : {}),
            accuracy: selection.accuracy,
            source: selection.source,
            confirmed_at: new Date().toISOString(),
          }));
        } catch { /* localStorage may be unavailable */ }
        setLocationSelectorOpen(false);
        if (pendingAddProduct) {
          commitAddToCart(pendingAddProduct);
          setPendingAddProduct(null);
        }
        setAddressFormOpen(true);
        showToast(details ? 'Delivery available. Address details were filled from the map.' : 'Delivery available. Add your house or flat details.');
      }} />}
      {isOffline && <div role="status" aria-live="polite" className="fixed left-1/2 top-20 z-[145] -translate-x-1/2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-bold text-amber-900 shadow-sm">You&apos;re offline. Live location and ETA may be delayed.</div>}
      <div className={`fixed bottom-32 left-1/2 -translate-x-1/2 z-[150] transition-all duration-500 ${toastMessage ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-10 scale-95 pointer-events-none'}`}>
        <div className="bg-[#1F2937]/95 backdrop-blur-xl text-white px-6 py-3.5 rounded-full font-bold text-sm shadow-2xl flex items-center gap-2.5 border border-white/10"><CheckCircle size={18} className="text-[#10B981]"/>{toastMessage}</div>
      </div>

      <header data-zeshu-home-header="true" className="sticky top-0 z-40 w-full border-b border-emerald-100 bg-[linear-gradient(180deg,#ffffff_0%,#f8fffb_100%)] pt-[env(safe-area-inset-top)] shadow-[0_8px_26px_rgba(0,70,46,.09)] lg:pt-0">
        <div className="max-w-[1400px] mx-auto px-3 md:px-8 py-2.5 lg:py-2 lg:min-h-[88px] flex flex-col lg:flex-row items-center justify-between gap-3 lg:gap-4 2xl:gap-8">
          <div className="flex min-w-0 flex-nowrap items-center justify-between w-full lg:w-auto gap-1.5 sm:gap-3 lg:items-center">
            <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 sm:gap-4 lg:w-auto lg:gap-6">
              <button aria-label="Go to Zeshu home" className="flex shrink-0 items-center gap-2 lg:gap-3 lg:border-r border-gray-200/60 lg:pr-6 active:scale-[0.97] transition-transform" onClick={goToHome}>
                <span className="relative block h-[59px] w-[57px] shrink-0 overflow-hidden rounded-[14px] bg-emerald-900 shadow-[0_4px_10px_rgba(0,76,44,.14)] sm:h-[64px] sm:w-[62px] lg:h-[70px] lg:w-[66px]"><img src="/zeshu-bag-logo.svg" alt="ZESHU" className="absolute inset-0 h-full w-full object-contain"/><ReferenceArtwork slice="logo" className="absolute inset-0 h-full w-full"/></span>
              </button>
              <button type="button" aria-label="Detect or change delivery location" className="flex min-w-0 flex-1 flex-col cursor-pointer rounded-lg bg-transparent px-0.5 py-2 text-left transition-transform active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45] lg:max-w-[220px]" onClick={handleAutoDetectLocation}>
                <div className="flex min-w-0 items-center gap-1.5 text-[12px] font-black md:text-[15px]"><span className="truncate">{currentAddress !== 'Location not set' ? t('Deliver to') : t('Set your address')}</span><MapPin size={14} className="shrink-0 text-[#075E45]"/></div>
                <div className="mt-0.5 flex min-w-0 items-center text-[10px] font-medium text-[#6B7280] md:text-xs"><span className="truncate">{currentAddress === 'Location not set' ? t("See what's available near you") : currentAddress}</span><ChevronDown size={14} className="ml-1 shrink-0"/></div>
              </button>
            </div>
            <div className="flex shrink-0 items-center lg:hidden"><LanguageSwitcher compact /></div>
          </div>

          <div className="w-full min-w-0 lg:flex-1 max-w-3xl order-last lg:order-none mt-0.5 lg:mt-0">
            <div className="flex min-h-[47px] items-center rounded-[19px] border border-[#e4e8e9] bg-white px-3 py-2.5 shadow-[0_3px_11px_rgba(0,50,40,.1)] transition focus-within:border-[#075E45] focus-within:ring-2 focus-within:ring-[#075E45]/15 md:px-4 md:py-3">
              <Search className="text-[#9CA3AF] w-[18px] h-[18px] md:w-[22px] md:h-[22px]" />
              <input aria-label="Search Zeshu" type="search" placeholder={t('Search milk, atta, snacks, recharge...')} className="min-w-0 bg-transparent border-none outline-none flex-1 ml-2 md:ml-3 text-[14px] md:text-[16px] font-medium" value={searchQuery} onChange={(e) => { const value = e.target.value; setSearchQuery(value); setVoiceSearchMessage(''); if (value.trim()) setActiveTab('home'); }} />
              {searchQuery && <button type="button" aria-label="Clear search" className="text-gray-500 p-1" onClick={() => setSearchQuery('')}><X size={16}/></button>}
              <button type="button" aria-label={isVoiceListening ? 'Stop voice search' : 'Search by voice'} aria-pressed={isVoiceListening} className={`ml-1 rounded-full p-1.5 text-[#075E45] transition ${isVoiceListening ? 'bg-[#d9f4e3] animate-pulse' : 'hover:bg-[#e5f4ea]'}`} onClick={toggleVoiceSearch}><Mic size={18} aria-hidden="true" /></button>
            </div>
            {(isVoiceListening || voiceSearchMessage) && <p className="mt-1 px-2 text-xs font-bold text-[#075E45]" role="status" aria-live="polite">{isVoiceListening ? 'Listening…' : voiceSearchMessage}</p>}
          </div>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button type="button" aria-label={t('Bills & Services')} onClick={() => openServices()} aria-current={activeTab === 'recharge' ? 'page' : undefined} className={`flex items-center gap-2 rounded-full border px-3 2xl:px-4 py-2.5 text-sm font-black transition-all active:scale-95 ${activeTab === 'recharge' ? 'border-[#075E45] bg-emerald-50 text-[#075E45]' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50'}`}>
              <Smartphone size={18} /><span className="hidden 2xl:inline">{t('Bills & Services')}</span>
            </button>
            <Link href="/scanner" aria-label={t('Scan')} className="flex items-center gap-2 bg-[#075E45] text-white px-3 2xl:px-4 py-2.5 rounded-full font-black text-sm transition-all active:scale-95 shadow-sm">
              <QrCode size={18} /><span className="hidden 2xl:inline">{t('Scan')}</span>
            </Link>
            <button aria-label={user ? t('Account') : t('Login')} onClick={() => user ? openAccountHome() : setIsAuthModalOpen(true)} className="flex items-center gap-2 rounded-full px-2 py-2.5 text-[#4B5563] font-extrabold text-sm active:scale-95"><User size={20}/><span className="hidden 2xl:inline">{user ? t('Account') : t('Login')}</span></button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto w-full md:px-8 py-4 md:py-8 flex gap-8">
        {activeTab === 'home' && normalizedSearch === '' && (
          <aside className="sticky top-[120px] hidden h-[calc(100vh-120px)] w-[244px] shrink-0 overflow-y-auto pr-4 no-scrollbar lg:block">
            <div className="mb-4 px-3">
              <h3 className="text-lg font-black tracking-tight text-[#111827]">{t('Shop by Category')}</h3>
              <p className="mt-1 text-xs font-semibold leading-5 text-slate-400">{t('Everyday essentials, grouped the way customers shop.')}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              {mobileProductCategories.map((cat) => {
                const definition = categoryDefinition(cat);
                const count = Number(categoryProductCounts[cat] || 0);
                const isSelected = activeCategory === cat;
                return (
                  <button key={cat} type="button" onClick={() => setActiveCategory(cat)} aria-pressed={isSelected} className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] ${isSelected ? 'border-emerald-100 bg-emerald-50 text-[#075E45] shadow-[inset_4px_0_0_0_#075E45]' : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-white'}`}>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg ${isSelected ? 'bg-white' : 'bg-slate-100 group-hover:bg-emerald-50'}`} aria-hidden="true">{definition.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black">{t(definition.label)}</span>
                      {cat !== 'All' && <span className={`mt-0.5 block text-[10px] font-bold ${count > 0 ? 'text-slate-400' : 'text-amber-600'}`}>{count > 0 ? `${count} ${t('available')}` : t('Coming soon')}</span>}
                    </span>
                    {cat === 'All' && <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black text-slate-500">{count}</span>}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 pb-32">
           {activeTab === 'home' && normalizedSearch === '' && (
             <HomeBusinessHub
               categoryProductCounts={categoryProductCounts}
               nationwideCheckoutEnabled={fulfillmentStatus.nationwide_checkout_enabled}
               onShopNearby={() => {
                 setFulfillmentFilter('ALL');
                 setActiveCategory('All');
                 requestAnimationFrame(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
               }}
               onBrowseCatalog={() => {
                 setFulfillmentFilter(fulfillmentStatus.nationwide_checkout_enabled ? 'INDIA' : 'ALL');
                 setActiveCategory('All');
                 requestAnimationFrame(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
               }}
               onOpenServices={() => openServices()}
               onSelectCategory={(category) => {
                 const matched = productCategories.find((item) => item.toLowerCase() === category.toLowerCase() || (category === 'Fruits' && /fruit|vegetable|produce/i.test(item)) || (category === 'Snacks' && /snack|biscuit|chip/i.test(item)) || (category === 'Dairy' && /dairy|milk/i.test(item)) || (category === 'Drinks' && /drink|beverage/i.test(item)));
                 setActiveCategory(matched || 'All');
                 setFulfillmentFilter('ALL');
                 requestAnimationFrame(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
               }}
             />
           )}

           {activeTab === 'home' && normalizedSearch === '' && <GreenImpactBanner />}

           {activeTab === 'home' && normalizedSearch === '' && (
             <nav
               data-customer-department-nav="primary"
               aria-label="Zeshu customer departments"
               className="mt-4 mb-3 hidden flex-wrap gap-1.5 border-y border-slate-200 bg-white px-3 py-1.5 md:mb-4 md:flex md:rounded-xl md:border md:px-3 md:py-2"
             >
               <button type="button" onClick={() => { setActiveCategory('All'); setFulfillmentFilter('ALL'); requestAnimationFrame(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }} className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-emerald-50 hover:text-[#075E45]">{t('Shop')}</button>
               <Link href="/fashion" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-fuchsia-50 hover:text-fuchsia-800">Zeshu Fashion</Link>
               <Link href="/pay" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-amber-50 hover:text-amber-800">Zeshu Pay <span className="hidden font-bold text-slate-400 lg:inline">· {t('Recharge & bills')}</span></Link>
               <Link href="/move" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-sky-50 hover:text-sky-800">Zeshu Move</Link>
               <Link href="/dine" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-orange-50 hover:text-orange-800">Zeshu Dine</Link>
               <Link href="/pharmacy" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-emerald-50 hover:text-[#075E45]">Zeshu Pharmacy <span className="font-bold text-slate-500">· {t("Partner pilot")}</span></Link>
               <Link href="/services" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-teal-50 hover:text-teal-800">Zeshu Services</Link>
               <Link href="/weddings" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-amber-50 hover:text-amber-800">Zeshu Weddings</Link>
               <Link href="/interiors" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-amber-50 hover:text-amber-800">Zeshu Interiors</Link>
               <Link href="/help" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-slate-800 transition hover:bg-slate-100">{t('Customer Service')}</Link>
               <span className="my-1 hidden w-px shrink-0 bg-slate-200 md:block" aria-hidden="true" />
               <Link href="/partners" className="shrink-0 rounded-lg px-3 py-2 text-xs font-black text-[#075E45] transition hover:bg-emerald-50">{t('Sell on Zeshu')}</Link>
             </nav>
           )}

           {activeTab === 'home' && <div data-category-strip="marketplace" className="mb-5 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar md:px-0 lg:hidden" aria-label={t('Shop by Category')}>{mobileProductCategories.map((category) => { const definition = categoryDefinition(category); const selected = activeCategory === category; return <button type="button" key={category} onClick={() => setActiveCategory(category)} aria-pressed={selected} className={`flex min-w-[76px] flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center text-[10px] font-black transition ${selected ? 'border-[#075E45] bg-emerald-50 text-[#075E45]' : 'border-slate-200 bg-white text-slate-600'}`}><span className={`grid h-9 w-9 place-items-center rounded-full text-base ${selected ? 'bg-white' : 'bg-slate-50'}`} aria-hidden="true">{definition.icon}</span><span className="line-clamp-2 leading-3">{t(definition.label)}</span></button>; })}</div>}
           {activeTab === 'home' && <section className="mb-3 px-4 md:px-0" aria-label="Delivery choices"><div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-[0_1px_4px_rgba(15,23,42,.03)]"><div className="flex gap-2 overflow-x-auto no-scrollbar"><button type="button" onClick={() => setFulfillmentFilter('ALL')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-black ${fulfillmentFilter === 'ALL' ? 'bg-[#075E45] text-white' : 'bg-[#f1f5f2] text-[#52645a]'}`}>{t('All delivery')}</button><button type="button" onClick={() => setFulfillmentFilter('FRESH')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-black ${fulfillmentFilter === 'FRESH' ? 'bg-[#075E45] text-white' : 'bg-emerald-50 text-emerald-700'}`}>⚡ {t('30-min Fresh')}</button><button type="button" onClick={() => setFulfillmentFilter('INDIA')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-black ${fulfillmentFilter === 'INDIA' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700'}`}>🇮🇳 {t('India Delivery')}{fulfillmentStatus.nationwide_checkout_enabled ? '' : ` · ${t('soon')}`}</button></div><p className="mt-2 text-[11px] font-semibold leading-5 text-slate-500">{fulfillmentFilter === 'FRESH' ? t('Fresh items show ~30 min only when your location, store and active rider availability qualify.') : fulfillmentFilter === 'INDIA' ? t('Only profitable, shelf-stable products approved for nationwide shipping appear here. Shipping prices will come from a real courier quote before payment.') : t('Fresh locally. India-wide only where delivery remains sensible for both the customer and Zeshu.')}</p></div></section>}
           {activeTab === 'home' && <>
             <div className="mb-5 flex items-center justify-between gap-3 px-4 md:px-0">
               <button type="button" aria-expanded={isProductFiltersOpen} aria-controls="product-filters" onClick={() => setIsProductFiltersOpen((current) => !current)} className="inline-flex items-center gap-2 rounded-xl border border-[#dce8df] bg-white px-3 py-2.5 text-xs font-black text-[#075E45] shadow-sm"><SlidersHorizontal size={16} aria-hidden="true" /> {t('Filters')}{activeProductFilterCount > 0 && <span className="rounded-full bg-[#075E45] px-1.5 py-0.5 text-[10px] text-white">{activeProductFilterCount}</span>}</button>
               {productSort !== 'recommended' && <span className="text-xs font-bold text-slate-500">{t('Sorted by')} {t(productSort === 'name' ? 'name' : productSort === 'price_asc' ? 'lowest price' : 'highest price')}</span>}
             </div>
             {isProductFiltersOpen && <div id="product-filters" className="mb-5 rounded-2xl border border-[#dce8df] bg-white p-4 shadow-sm">
               <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-black text-slate-900">{t('Filter products')}</h3><button type="button" onClick={clearProductFilters} className="text-sm font-black text-[#075E45] md:text-base">{t('Clear all')}</button></div>
               <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                 <label className="text-xs font-black text-slate-600">{t('Category')}<select value={activeCategory} onChange={(event) => setActiveCategory(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="All">{t('All categories')}</option>{productCategories.filter((category) => category !== 'All').map((category) => <option key={category} value={category}>{categoryDefinition(category).label}</option>)}</select></label>
                 <label className="text-xs font-black text-slate-600">{t('Brand')}<select value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="ALL">{t('All brands')}</option>{productBrands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}</select></label>
                 <label className="text-xs font-black text-slate-600">{t('Price')}<select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value as typeof priceFilter)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="ALL">{t('Any price')}</option><option value="UNDER_100">{t('Under ₹100')}</option><option value="100_299">₹100–₹299</option><option value="300_499">₹300–₹499</option><option value="500_PLUS">₹500+</option></select></label>
                 <label className="text-xs font-black text-slate-600">{t('Availability')}<select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value as typeof availabilityFilter)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="ALL">{t('All products')}</option><option value="AVAILABLE">{t('In stock / available')}</option></select></label>
                 <label className="text-xs font-black text-slate-600">{t('Rating')}<select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value as typeof ratingFilter)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="ALL">{t('Any rating')}</option><option value="4_PLUS">{t('4★ & up')}</option><option value="3_PLUS">{t('3★ & up')}</option></select><span className="mt-1 block text-[10px] font-semibold text-slate-400">{t('Verified delivered-order ratings only')}</span></label>
                 <label className="text-xs font-black text-slate-600">{t('Sort')}<select value={productSort} onChange={(event) => setProductSort(event.target.value as typeof productSort)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value="recommended">{t('Recommended')}</option><option value="top_rated">{t('Top rated')}</option><option value="price_asc">{t('Price: Low to High')}</option><option value="price_desc">{t('Price: High to Low')}</option><option value="name">{t('Name A-Z')}</option></select></label>
               </div>
             </div>}
           </>}
             {normalizedSearch && (serviceSearchMatches.length > 0 || siteShortcutMatches.length > 0) && <section className="mb-5 mx-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 md:mx-0" aria-labelledby="zeshu-search-shortcuts-title">
               <div className="flex items-center justify-between gap-3"><div><h3 id="zeshu-search-shortcuts-title" className="text-sm font-black text-slate-900">{t('Also on Zeshu')}</h3><p className="mt-1 text-xs leading-5 text-slate-600">{t('We matched your words to products and Zeshu services.')}</p></div><span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#075E45]">{t('Smart search')}</span></div>
               <div className="mt-3 flex flex-wrap gap-2">
                 {serviceSearchMatches.map(({ service }) => <button type="button" key={service.id} onClick={() => { setActiveService(service.id); setActiveTab('recharge'); setSearchQuery(''); }} className="rounded-xl bg-white px-3 py-2.5 text-xs font-black text-[#075E45] shadow-sm">{t(service.label)}</button>)}
                 {siteShortcutMatches.map(({ shortcut }) => <Link key={shortcut.id} href={shortcut.href} className="rounded-xl bg-white px-3 py-2.5 text-xs font-black text-[#075E45] shadow-sm">{t(shortcut.label)}</Link>)}
               </div>
             </section>}
          {activeTab === 'recharge' ? (
             <div className="bg-white rounded-[32px] shadow-xl border border-[#E3EAE4] max-w-2xl mx-auto overflow-hidden animate-in slide-in-from-bottom-4">
               <div className="flex overflow-x-auto bg-[#F7F9F5] p-3 gap-2 border-b border-[#E3EAE4] no-scrollbar">
                     {SERVICES.map((s) => (
                   <button key={s.id} onClick={() => { setActiveService(s.id); setSelectedOperator(''); setPlans([]); setFetchedBill(null); setRechargeNumber(''); setRechargeAmount(''); setSelectedPlanId(''); setMedResults(null); setMedSearchQuery(''); }} className={`flex items-center gap-2 px-5 py-3 rounded-[16px] whitespace-nowrap text-sm font-bold transition-all active:scale-95 ${activeService === s.id ? 'bg-white shadow-md text-[#111827]' : 'text-[#6B7280] hover:bg-[#E5E7EB]'}`}>
                     {s.icon} {s.id === 'upi' ? t('UPI Tools · Soon') : t(s.label)}
                   </button>
                 ))}
               </div>
               
               <div className="p-5 md:p-8 space-y-5">
                 <div className="flex justify-end">
                   <Link href={`/help?service=${encodeURIComponent(currentServiceObj.label)}`} className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]">
                     <MessageCircle size={14} aria-hidden="true" /> {t('Get help')}
                   </Link>
                 </div>
                 {unavailableService && ['pharmacy', 'upi'].includes(activeService) ? (
                   <div className="rounded-3xl border border-[#cfe7d8] bg-[#f4fbf6] p-6 text-center md:p-10">
                     <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e1f3e7] text-[#075E45]"><Info size={24}/></div>
                    <h2 className="text-xl font-black text-[#183524]">{activeService === 'pharmacy' ? t('Licensed pharmacy fulfillment is being onboarded. No medicine payment or prescription transaction is available.') : `${t(currentServiceObj.label)} ${t('is not available yet')}`}</h2>
                     <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#587065]">{activeService === 'pharmacy' ? t('You can return to groceries while our verified pharmacy fulfillment network is being prepared. No medicine payment or delivery can be started here.') : t("We're connecting verified providers before enabling this service. No payment can be started from this screen.")}</p>
                     <button onClick={() => setActiveTab('home')} className="mt-6 rounded-xl bg-[#075E45] px-5 py-3 text-sm font-bold text-white active:scale-[.98]">{t('Continue shopping')}</button>
                     {activeService === 'pharmacy' && <Link href="/pharmacy" className="ml-3 inline-flex rounded-xl border border-[#075E45] bg-white px-5 py-3 text-sm font-bold text-[#075E45]">Explore Zeshu Pharmacy</Link>}
                   </div>
                 ) : activeService === 'gas' ? (
                   <div className="space-y-5"><button type="button" onClick={() => void loadPipedGasOperators()} disabled={pipedGasLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{pipedGasLoading ? t('Loading providers...') : t('Load Piped Gas providers')}</button>{pipedGasOperators.length > 0 && <div className="space-y-2"><label htmlFor="piped-gas-search" className="sr-only">{t('Search Piped Gas providers')}</label><input id="piped-gas-search" value={pipedGasSearch} onChange={(event) => setPipedGasSearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{pipedGasOperators.filter((operator: any) => operator.name.toLowerCase().includes(pipedGasSearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => { setPipedGasOperator(operator); setPipedGasConsumerNumber(''); setPipedGasInfo(null); }} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-emerald-50 ${pipedGasOperator?.operatorCode === operator.operatorCode ? 'bg-emerald-50 text-[#075E45]' : ''}`}>{operator.name}</button>)}</div></div>}<div><label htmlFor="piped-gas-consumer" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{t('Consumer / connection number')}</label><input id="piped-gas-consumer" value={pipedGasConsumerNumber} onChange={(event) => setPipedGasConsumerNumber(event.target.value.slice(0, 80))} placeholder={t('Enter consumer number')} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold" /></div><button type="button" onClick={() => void fetchPipedGasDetails()} disabled={pipedGasLoading || !pipedGasOperator} className="w-full rounded-2xl bg-[#075E45] p-4 text-sm font-black text-white disabled:opacity-50">{pipedGasLoading ? t('Checking details...') : t('Check Piped Gas bill')}</button>{pipedGasInfo && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><p className="mb-3 text-sm font-black text-[#173d27]">{t('Piped Gas details')}</p>{Object.entries(pipedGasInfo).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-emerald-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-600">{electricityLabels[key] || key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}<p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('Piped Gas payment is not enabled yet.')}</p></div>}</div>
                 ) : activeService === 'lpg' ? (
                   <div className="space-y-5"><button type="button" onClick={() => void loadLpgOperators()} disabled={lpgLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{lpgLoading ? t('Loading providers...') : t('Load LPG providers')}</button>{lpgOperators.length > 0 && <div className="space-y-2"><label htmlFor="lpg-search" className="sr-only">{t('Search LPG providers')}</label><input id="lpg-search" value={lpgSearch} onChange={(event) => setLpgSearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{lpgOperators.filter((operator: any) => operator.name.toLowerCase().includes(lpgSearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => setLpgOperator(operator)} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-emerald-50 ${lpgOperator?.operatorCode === operator.operatorCode ? 'bg-emerald-50 text-[#075E45]' : ''}`}>{operator.name}</button>)}</div></div>}<p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-black text-amber-900">{t('LPG account lookup is being prepared for this provider.')}</p><p className="rounded-xl bg-slate-50 p-4 text-center text-sm font-black text-slate-700">{t('LPG booking and payment are not enabled yet.')}</p></div>
                 ) : activeService === 'fastag' ? (
                   <div className="space-y-5">
                     <button type="button" onClick={() => void loadFastagOperators()} disabled={fastagLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{fastagLoading ? t('Loading providers...') : t('Load FASTag providers')}</button>
                     {fastagOperators.length > 0 && <div className="space-y-2"><label htmlFor="fastag-search" className="sr-only">{t('Search FASTag providers')}</label><input id="fastag-search" value={fastagSearch} onChange={(event) => setFastagSearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{fastagOperators.filter((operator: any) => operator.name.toLowerCase().includes(fastagSearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => { setFastagOperator(operator); setFastagVehicleNumber(''); setFastagInfo(null); }} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-emerald-50 ${fastagOperator?.operatorCode === operator.operatorCode ? 'bg-emerald-50 text-[#075E45]' : ''}`}>{operator.name}</button>)}</div></div>}
                     <div><label htmlFor="fastag-vehicle" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{t('Vehicle registration number')}</label><input id="fastag-vehicle" value={fastagVehicleNumber} onChange={(event) => setFastagVehicleNumber(event.target.value.slice(0, 15))} placeholder={t('Enter vehicle number')} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold uppercase outline-none focus:border-[#075E45]" /></div>
                     <button type="button" onClick={() => void fetchFastagDetails()} disabled={fastagLoading || !fastagOperator} className="w-full rounded-2xl bg-[#075E45] p-4 text-sm font-black text-white disabled:opacity-50">{fastagLoading ? t('Checking details...') : t('Check FASTag details')}</button>
                     {fastagInfo && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><p className="mb-3 text-sm font-black text-[#173d27]">{t('FASTag details')}</p>{Object.entries(fastagInfo).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-emerald-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-600">{electricityLabels[key] || key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}<p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('FASTag payment is not enabled yet.')}</p></div>}
                   </div>
                 ) : activeService === 'broadband' ? (
                   <div className="space-y-5">
                     <button type="button" onClick={() => void loadBroadbandOperators()} disabled={broadbandLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{broadbandLoading ? t('Loading providers...') : t('Load Broadband providers')}</button>
                     {broadbandOperators.length > 0 && <div className="space-y-2"><label htmlFor="broadband-search" className="sr-only">{t('Search Broadband providers')}</label><input id="broadband-search" value={broadbandSearch} onChange={(event) => setBroadbandSearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{broadbandOperators.filter((operator: any) => operator.name.toLowerCase().includes(broadbandSearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => { setBroadbandOperator(operator); setBroadbandConsumerNumber(''); setBroadbandBillerInfo(null); setBroadbandInfo(null); }} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-emerald-50 ${broadbandOperator?.operatorCode === operator.operatorCode ? 'bg-emerald-50 text-[#075E45]' : ''}`}>{operator.name}</button>)}</div></div>}
                     {broadbandOperator && <button type="button" onClick={() => void loadBroadbandBillerInfo()} disabled={broadbandLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{broadbandLoading ? t('Loading required details...') : t('Load required details')}</button>}
                     {broadbandBillerInfo?.billFetchAvailable === false && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('Bill lookup is currently unavailable for this provider.')}</p>}
                     {broadbandBillerInfo?.billFetchAvailable === true && broadbandBillerInfo?.fields?.length === 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('This broadband provider does not currently expose the account details required for bill lookup.')}</p>}
                     {broadbandBillerInfo?.fields?.length === 1 && <div><label htmlFor="broadband-consumer-number" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{broadbandBillerInfo.fields[0].label}</label><input id="broadband-consumer-number" inputMode={broadbandBillerInfo.fields[0].fieldType === 'NUMERIC' ? 'numeric' : 'text'} maxLength={broadbandBillerInfo.fields[0].maxLength || 80} value={broadbandConsumerNumber} onChange={(event) => setBroadbandConsumerNumber(event.target.value)} placeholder={t('Enter the required value')} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold outline-none focus:border-[#075E45]" /></div>}
                     {broadbandBillerInfo?.fields?.length > 1 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('This broadband provider requires additional verification details that Zeshu does not support yet.')}</p>}
                     <button type="button" onClick={() => void fetchBroadbandDetails()} disabled={broadbandLoading || !broadbandOperator || !broadbandBillerInfo || broadbandBillerInfo.fields?.length !== 1 || broadbandBillerInfo.billFetchAvailable === false} className="w-full rounded-2xl bg-[#075E45] p-4 text-sm font-black text-white disabled:opacity-50">{broadbandLoading ? t('Fetching details...') : t('Fetch Broadband Bill')}</button>
                     {broadbandInfo && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><p className="mb-3 text-sm font-black text-[#312E81]">{t('Broadband bill details')}</p>{Object.entries(broadbandInfo).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-emerald-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-600">{electricityLabels[key] || key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}<p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('Broadband payment is not enabled yet.')}</p></div>}
                   </div>
                 ) : activeService === 'water' ? (
                   <div className="space-y-5">
                     <button type="button" onClick={() => void loadWaterOperators()} disabled={waterLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{waterLoading ? t('Loading providers...') : t('Load Water providers')}</button>
                     {waterOperators.length > 0 && <div className="space-y-2"><label htmlFor="water-search" className="sr-only">{t('Search Water providers')}</label><input id="water-search" value={waterSearch} onChange={(event) => setWaterSearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{waterOperators.filter((operator: any) => operator.name.toLowerCase().includes(waterSearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => { setWaterOperator(operator); setWaterBillNumber(''); setWaterBillerInfo(null); setWaterBill(null); }} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-cyan-50 ${waterOperator?.operatorCode === operator.operatorCode ? 'bg-cyan-50 text-[#087c8c]' : ''}`}>{operator.name}</button>)}</div></div>}
                     {waterOperator && <button type="button" onClick={() => void loadWaterBillerInfo()} disabled={waterLoading} className="w-full rounded-2xl border-2 border-dashed border-[#A5F3FC] bg-[#ECFEFF] p-4 text-sm font-black text-[#0E7490] disabled:opacity-50">{waterLoading ? t('Loading required details...') : t('Load required details')}</button>}
                     {waterBillerInfo?.billFetchAvailable === false && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('Bill lookup is currently unavailable for this provider.')}</p>}
                     {waterBillerInfo?.billFetchAvailable === true && waterBillerInfo?.fields?.length === 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('This water provider does not currently expose the account details required for bill lookup.')}</p>}
                     {waterBillerInfo?.fields?.length === 1 && <div><label htmlFor="water-bill-number" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{waterBillerInfo.fields[0].label}</label><input id="water-bill-number" inputMode={waterBillerInfo.fields[0].fieldType === 'NUMERIC' ? 'numeric' : 'text'} maxLength={waterBillerInfo.fields[0].maxLength || 80} value={waterBillNumber} onChange={(event) => setWaterBillNumber(event.target.value)} placeholder={t('Enter the required value')} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold outline-none focus:border-[#0891B2]" /></div>}
                     {waterBillerInfo?.fields?.length > 1 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('This water provider requires additional verification details that Zeshu does not support yet.')}</p>}
                     <button type="button" onClick={() => void fetchWaterBillDetails()} disabled={waterLoading || !waterOperator || !waterBillerInfo || waterBillerInfo.fields?.length !== 1 || waterBillerInfo.billFetchAvailable === false} className="w-full rounded-2xl bg-[#075E45] p-4 text-sm font-black text-white disabled:opacity-50">{waterLoading ? t('Fetching bill...') : t('Fetch Water Bill')}</button>
                     {waterBill && <div className="rounded-2xl border border-cyan-100 bg-cyan-50 p-5"><p className="mb-3 text-sm font-black text-[#164e63]">{t('Water bill details')}</p>{Object.entries(waterBill).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-cyan-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-600">{electricityLabels[key] || key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}<p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('Water payment is not enabled yet.')}</p></div>}
                   </div>
                 ) : activeService === 'electricity' ? (
                   <div className="space-y-5">
                     <div><label htmlFor="electricity-provider" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{t('Select electricity provider')}</label><button type="button" id="electricity-provider" onClick={() => void loadElectricityOperators()} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-left font-bold">{electricityOperator?.name || (electricityLoading ? t('Loading providers...') : t('Load providers'))}</button></div>
                     {electricityOperators.length > 0 && <div className="space-y-2"><label htmlFor="electricity-search" className="sr-only">{t('Search electricity providers')}</label><input id="electricity-search" value={electricitySearch} onChange={(event) => setElectricitySearch(event.target.value)} placeholder={t('Search providers...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" /><div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">{electricityOperators.filter((operator: any) => operator.name.toLowerCase().includes(electricitySearch.toLowerCase())).map((operator: any) => <button type="button" key={operator.operatorCode} onClick={() => { setElectricityOperator(operator); setElectricityBill(null); setElectricityBillerInfo(null); setElectricityBillNumber(''); }} className={`block w-full px-4 py-3 text-left text-sm font-bold hover:bg-emerald-50 ${electricityOperator?.operatorCode === operator.operatorCode ? 'bg-emerald-50 text-[#075E45]' : ''}`}>{operator.name}</button>)}</div></div>}
                     {electricityOperator && <button type="button" onClick={() => void loadElectricityBillerInfo()} disabled={electricityLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-black text-[#075E45] disabled:opacity-50">{electricityLoading ? t('Loading required details...') : t('Load required details')}</button>}
                     {electricityBillerInfo?.billFetchAvailable === false && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('Bill lookup is currently unavailable for this provider.')}</p>}
                     {electricityBillerInfo?.fields?.length === 1 && <div><label htmlFor="electricity-bill-number" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{electricityBillerInfo.fields[0].label}</label><input id="electricity-bill-number" inputMode={electricityBillerInfo.fields[0].fieldType === 'NUMERIC' ? 'numeric' : 'text'} maxLength={electricityBillerInfo.fields[0].maxLength || 80} value={electricityBillNumber} onChange={(event) => setElectricityBillNumber(event.target.value.slice(0, electricityBillerInfo.fields[0].maxLength || 80))} placeholder={t('Enter the required value')} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold outline-none focus:border-[#075E45]" /></div>}
                     {electricityBillerInfo?.fields?.length > 1 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-black text-amber-900">{t('This provider requires additional verification details that Zeshu does not support yet.')}</p>}
                     <button type="button" onClick={() => void fetchElectricityBillDetails()} disabled={electricityLoading || !electricityOperator || !electricityBillerInfo || electricityBillerInfo.fields?.length !== 1 || electricityBillerInfo.billFetchAvailable === false} className="w-full rounded-2xl bg-[#075E45] p-4 text-sm font-black text-white disabled:opacity-50">{electricityLoading ? t('Fetching bill...') : t('Fetch Bill')}</button>
                     {electricityBill && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><p className="mb-3 text-sm font-black text-[#173d27]">{t('Electricity bill details')}</p>{Object.entries(electricityBill).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-emerald-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-600">{electricityLabels[key] || key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}<p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('Electricity payment is not enabled yet.')}</p></div>}
                   </div>
                 ) : activeService === 'dth' ? (
                   <div className="space-y-5">
                     <div><label htmlFor="dth-number" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#6B7280]">{t('DTH Subscriber / Customer ID')}</label><input id="dth-number" type="tel" inputMode="numeric" maxLength={20} placeholder={t('Enter your DTH customer ID')} value={rechargeNumber} onChange={(event) => setRechargeNumber(event.target.value.replace(/\D/g, '').slice(0, 20))} className="w-full rounded-2xl border border-gray-200 bg-[#F7F9F5] p-4 text-lg font-bold outline-none focus:border-[#075E45]" /></div>
                     <button type="button" onClick={() => void detectDthOperator()} disabled={dthLoading} className="w-full rounded-2xl border-2 border-dashed border-[#BFE0CA] bg-[#EEF7F1] p-4 text-sm font-bold text-[#075E45] disabled:opacity-50">{dthLoading ? t('Checking provider...') : t('Detect Operator')}</button>
                     {dthOperator && <div className="space-y-3 rounded-2xl bg-[#F4FBF6] p-4"><p className="text-xs font-black uppercase tracking-wider text-[#075E45]">{t('Detected provider')}</p><p className="font-black text-slate-900">{dthOperator.operator}</p><div className="flex flex-col gap-2 sm:flex-row"><button type="button" onClick={() => void fetchDthPlansForCustomer()} disabled={dthLoading} className="flex-1 rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white disabled:opacity-50">{t('View Plans')}</button><button type="button" onClick={() => void fetchDthAccountInfo()} disabled={dthLoading} className="flex-1 rounded-xl border border-[#075E45] px-4 py-3 text-sm font-black text-[#075E45] disabled:opacity-50">{t('Check account details')}</button></div><p className="text-xs text-slate-500">{t('Account lookup uses a provider verification request.')}</p></div>}
                     {dthInfo && <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="mb-3 text-sm font-black text-slate-900">{t('Account details')}</p>{Object.entries(dthInfo).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0"><span className="font-bold text-slate-500">{key}</span><span className="text-right font-black text-slate-900">{value}</span></div>)}</div>}
                     {dthPlans.length > 0 && <div className="space-y-3"><label htmlFor="dth-search" className="sr-only">{t('Search DTH packs')}</label><input id="dth-search" value={dthSearch} onChange={(event) => setDthSearch(event.target.value)} placeholder={t('Search DTH packs...')} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" />{Array.from(new Set(dthPlans.map((plan: any) => String(plan.language || '').trim()).filter(Boolean))).length > 0 && <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">{['All', ...Array.from(new Set(dthPlans.map((plan: any) => String(plan.language || '').trim()).filter(Boolean)))].map((language) => <button type="button" key={language} onClick={() => setDthLanguageFilter(language)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-black ${dthLanguageFilter === language ? 'bg-[#075E45] text-white' : 'bg-slate-100 text-slate-600'}`}>{language}</button>)}</div>}{dthSelectionMessage && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-black text-emerald-700">{dthSelectionMessage}</p>}{dthPlans.filter((plan: any) => (dthLanguageFilter === 'All' || plan.language === dthLanguageFilter) && `${plan.name} ${plan.language} ${plan.channels} ${plan.paidChannels} ${plan.hdChannels} ${plan.pricingOptions?.map((option: any) => `${option.amount} ${option.duration}`).join(' ')}`.toLowerCase().includes(dthSearch.toLowerCase())).map((plan: any) => <div key={plan.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><p className="text-lg font-black text-slate-900">{plan.name}</p><p className="mt-1 text-sm font-bold text-slate-600">{[plan.language, plan.channels && `${plan.channels} channels`, plan.paidChannels && `${plan.paidChannels} paid`, plan.hdChannels && `${plan.hdChannels} HD`].filter(Boolean).join(' · ')}</p>{plan.lastUpdated && <p className="mt-1 text-xs text-slate-500">Last updated: {plan.lastUpdated}</p>}<div className="mt-3 flex flex-wrap gap-2">{plan.pricingOptions.map((option: any) => <button type="button" key={`${plan.id}-${option.amount}-${option.duration}`} onClick={() => { setSelectedDthPlanId(`${plan.id}-${option.amount}-${option.duration}`); setDthSelectionMessage(`₹${option.amount} / ${option.duration} selected`); }} className={`rounded-xl px-3 py-2 text-xs font-black ${selectedDthPlanId === `${plan.id}-${option.amount}-${option.duration}` ? 'bg-[#075E45] text-white' : 'border border-[#075E45] text-[#075E45]'}`}>₹{option.amount} / {option.duration} · Select</button>)}</div></div>)}</div>}
                     {dthPlans.length > 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-sm font-black text-amber-900">{t('DTH payment is not enabled yet.')}</p>}
                   </div>
                 ) : activeService === 'pharmacy' ? (
                   <div className="space-y-5">
                     <div>
                       <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2 block">{currentServiceObj.inputLabel}</label>
                       <div className="relative flex items-center">
                         <input type="text" placeholder={t('Search medicines')} className="w-full p-4 bg-[#F7F9F5] border border-gray-200/80 rounded-2xl focus:border-[#059669] focus:bg-white focus:ring-4 focus:ring-[#059669]/10 outline-none font-bold text-lg transition-all" value={medSearchQuery} onChange={(e) => setMedSearchQuery(e.target.value)} />
                       </div>
                     </div>
                     <button disabled={isLoading} onClick={handleMedicineSearch} className="w-full p-4 border-2 border-dashed border-[#A7F3D0] rounded-2xl text-[#059669] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-sm font-bold transition-all active:scale-[0.98] flex justify-center items-center gap-2">
                       {isLoading ? <div className="animate-spin h-5 w-5 border-2 border-[#059669] border-t-transparent rounded-full"></div> : t('Search Local Pharmacies')}
                     </button>

                     {medResults && medResults.routing_type === 'local' && (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 animate-in fade-in">
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="font-black text-xl text-gray-900">{t('Available Locally!')}</h3>
                            <span className="bg-emerald-100 text-emerald-700 text-xs font-black px-3 py-1 rounded-lg flex items-center gap-1"><Truck size={14}/> {medResults.fulfillment.eta}</span>
                          </div>
                          {medResults.products.map((med: any) => (
                            <div key={med.id} className="flex justify-between items-center py-3 border-b border-[#E3EAE4] last:border-0">
                              <div>
                                <p className="font-bold text-gray-900">{med.name}</p>
                                {med.requires_rx && <p className="text-[10px] text-red-500 font-bold mt-1">💊 {t('Rx Required')}</p>}
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-black text-lg">₹{med.discount_price}</span>
                                <button onClick={() => addToCart({id: med.id, name: med.name, price: med.discount_price, image_url: 'https://cdn-icons-png.flaticon.com/512/2950/2950660.png', category: 'Pharmacy'})} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold active:scale-95 text-xs shadow-sm">{t('ADD')}</button>
                              </div>
                            </div>
                          ))}
                        </div>
                     )}
                   </div>
                 ) : (
                   <>
                     <div>
                       <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2 block">{currentServiceObj.inputLabel}</label>
                       <div className="relative flex items-center">
                         <input type="tel" inputMode="numeric" maxLength={10} placeholder={t('10-digit mobile number')} className="w-full p-4 pr-14 bg-[#F7F9F5] border border-gray-200 rounded-2xl focus:border-[#075E45] font-bold text-lg outline-none" value={rechargeNumber} onChange={(e) => setRechargeNumber(e.target.value.replace(/\D/g, '').slice(0, 10))} />
                         {activeService === 'mobile' && (
                           <button onClick={handleContactPicker} className="absolute right-3 p-2 bg-[#EEF7F1] text-[#075E45] rounded-xl hover:bg-[#DCEEE2] transition-colors active:scale-95 shadow-sm border border-[#DCEEE2]" title="Search Contact">
                             <BookUser size={20} />
                           </button>
                         )}
                       </div>
                     </div>
                     {activeService !== 'upi' && activeService !== 'mobile' && (
                       <div>
                         <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2 block">{t('Operator')}</label>
                         <select className="w-full p-4 bg-[#F7F9F5] border border-gray-200 rounded-2xl focus:border-[#075E45] font-bold text-[#374151] outline-none" value={selectedOperator} onChange={(e) => setSelectedOperator(e.target.value)}>
                           <option value="">{t('Select Provider')}</option>
                           {Object.keys(OPERATORS_DATA[activeService] || {}).map(op => <option key={op} value={op}>{op}</option>)}
                         </select>
                       </div>
                     )}
                     <button disabled={isLoading || (activeService === 'mobile' && planDiscoveryLoading)} onClick={activeService === 'upi' ? () => {} : isPlanBased ? fetchOffers : fetchBillDetails} className="w-full p-4 border-2 border-dashed border-[#BFE0CA] rounded-2xl text-[#075E45] bg-[#EEF7F1] hover:bg-[#E4F3E9] text-sm font-bold active:scale-[0.98]" aria-live="polite">
                       {planDiscoveryLoading ? 'Finding the best plans for you...' : isLoading ? 'Fetching...' : activeService === 'mobile' ? 'View Plans' : 'Fetch Details'}
                     </button>
                     {activeService === 'mobile' && planDiscoveryError && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{planDiscoveryError}</div>}
                     {activeService === 'mobile' && planDiscovery && <div className="space-y-4" aria-live="polite">
                       <div className="rounded-2xl bg-[#F4FBF6] p-4"><p className="text-xs font-black uppercase tracking-wider text-[#075E45]">{t('Detected network')}</p><p className="mt-1 font-black text-slate-900">{planDiscovery.operator}</p><p className="text-sm font-bold text-slate-600">{planDiscovery.circle}</p></div>
                       <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">{PRIMARY_PLAN_FILTERS.map((category) => <button type="button" key={category} onClick={() => setSelectedPlanCategory(category)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-black ${selectedPlanCategory === category ? 'bg-[#075E45] text-white' : 'bg-slate-100 text-slate-600'}`}>{category}</button>)}<button type="button" onClick={() => setShowMorePlanCategories((current) => !current)} className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700">More {showMorePlanCategories ? '−' : '+'}</button></div>
                       {showMorePlanCategories && <div className="flex flex-wrap gap-2 rounded-xl bg-slate-50 p-3">{planCategories.length === 0 ? <span className="text-xs text-slate-500">{t('No additional provider categories.')}</span> : planCategories.map((category) => <button type="button" key={category} onClick={() => setSelectedPlanCategory(category)} className={`rounded-full px-3 py-2 text-xs font-black ${selectedPlanCategory === category ? 'bg-[#075E45] text-white' : 'bg-white text-slate-600'}`}>{category}</button>)}</div>}
                       <div className="flex flex-col gap-2 sm:flex-row"><label className="sr-only" htmlFor="plan-search">{t('Search plans')}</label><input id="plan-search" value={planSearch} onChange={(event) => setPlanSearch(event.target.value)} placeholder={t('Search plans, OTT, data, validity...')} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-[#075E45]" /><label className="sr-only" htmlFor="plan-sort">{t('Sort plans')}</label><select id="plan-sort" value={planSort} onChange={(event) => setPlanSort(event.target.value as typeof planSort)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"><option value="recommended">{t('Recommended')}</option><option value="low">{t('Price: Low to High')}</option><option value="high">{t('Price: High to Low')}</option><option value="validity">{t('Validity: Longest first')}</option></select></div>
                       {planSelectionMessage && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-black text-emerald-700">{planSelectionMessage}</p>}
                       {planDiscovery.specialOffers?.length > 0 && (selectedPlanCategory === 'All' || selectedPlanCategory === 'Special Offers') && <div className="space-y-2"><p className="text-sm font-black text-amber-700">{t('Special offer for this number')}</p>{planDiscovery.specialOffers.map((offer: any) => <div key={offer.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="flex items-center justify-between gap-3"><p className="font-black">₹{offer.amount}</p><button type="button" onClick={() => { setSelectedPlanId(String(offer.id)); setRechargeAmount(String(offer.amount)); setPlanSelectionMessage(`₹${offer.amount} plan selected`); }} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-black text-white">{t('Use this plan')}</button></div><p className="mt-1 text-xs text-amber-900">{offer.description}</p></div>)}</div>}
                       {visiblePlans.length === 0 && selectedPlanCategory !== 'Special Offers' && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('No matching plans were returned.')}</p>}
                       <div className="space-y-2">{visiblePlans.map((plan: any) => { const expanded = expandedPlanIds.has(plan.id); return <div key={plan.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-lg font-black text-slate-900">₹{plan.amount}</p><p className="text-sm font-black text-slate-700">{plan.validity}</p><p className="mt-1 text-xs font-black text-[#075E45]">{plan.category}</p></div><button type="button" onClick={() => { setSelectedPlanId(String(plan.id)); setRechargeAmount(String(plan.amount)); setPlanSelectionMessage(`₹${plan.amount} plan selected`); }} className="shrink-0 rounded-lg bg-[#075E45] px-3 py-2 text-xs font-black text-white">{t('Use this plan')}</button></div><p className={`mt-2 text-sm leading-5 text-slate-600 ${expanded ? '' : 'line-clamp-3'}`}>{plan.description}</p>{plan.description?.length > 180 && <button type="button" onClick={() => setExpandedPlanIds((current) => { const next = new Set(current); expanded ? next.delete(plan.id) : next.add(plan.id); return next; })} className="mt-2 text-xs font-black text-[#075E45]">{expanded ? 'Show less' : 'View details'}</button>}</div>; })}</div>
                       {visiblePlans.length < filteredPlans.length && <button type="button" onClick={() => setPlanVisibleCount((count) => count + 20)} className="w-full rounded-xl border border-[#075E45] px-4 py-3 text-sm font-black text-[#075E45]">{t('Show more plans')}</button>}
                     </div>}
                     
                     {fetchedBill && !isPlanBased && (
                       <div className="bg-[#ECFDF5] border border-[#A7F3D0] p-6 rounded-2xl shadow-sm">
                         <div className="flex justify-between border-b border-[#D1FAE5] pb-3 mb-3"><span className="text-xs font-bold text-[#059669] uppercase">{t('Customer Name')}</span><span className="font-bold text-[#111827]">{fetchedBill.Name || 'N/A'}</span></div>
                         <div className="flex justify-between border-b border-[#D1FAE5] pb-3 mb-3"><span className="text-xs font-bold text-[#059669] uppercase">{t('Due Date')}</span><span className="font-bold text-[#DC2626]">{fetchedBill.DueDate || 'N/A'}</span></div>
                         <div className="flex justify-between"><span className="text-xs font-bold text-[#047857] uppercase">{t('Total Due')}</span><span className="font-black text-xl text-[#111827]">₹{fetchedBill.DueAmount || '0'}</span></div>
                       </div>
                     )}

                     <div className={(fetchedBill && !isPlanBased) || activeService === 'upi' ? 'opacity-60 pointer-events-none' : ''}>
                       <label className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2 block">{t('Amount')}</label>
                       <div className="relative">
                         <span className="absolute left-4 top-4 text-xl font-bold text-gray-400">₹</span>
                         <input type="number" className="w-full p-4 pl-10 bg-white border border-gray-200 rounded-xl focus:border-[#075E45] focus:ring-2 focus:ring-[#075E45]/20 outline-none font-black text-2xl transition-all shadow-sm" value={rechargeAmount} onChange={(e) => setRechargeAmount(e.target.value)} readOnly={(fetchedBill && !isPlanBased) || activeService === 'upi'} />
                       </div>
                     </div>

                     {activeService === 'mobile' ? <div className="mt-4 space-y-3"><div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center"><p className="text-sm font-black text-amber-900">{t('Test payment')}</p><p className="mt-1 text-xs font-bold text-amber-800">{t('No real recharge will be submitted.')}</p></div><button type="button" onClick={() => void handleMobileTestPayment()} disabled={testRechargeLoading || !rechargeAmount || !selectedPlanId || !planDiscovery} className="w-full rounded-2xl bg-[#075E45] py-4 text-lg font-black text-white disabled:opacity-50">{testRechargeLoading ? t('Opening test payment...') : t('Continue to Test Payment')}</button></div> : activeService !== 'upi' && <button type="button" onClick={handleRechargeCheckout} disabled={isLoading || !rechargeAmount} className="w-full bg-gradient-to-r from-[#059669] to-[#047857] hover:to-[#065F46] text-white py-5 rounded-2xl font-black text-lg shadow-[0_8px_20px_-6px_rgba(5,150,105,0.4)] mt-4 transition-all active:scale-[0.98] disabled:opacity-50">{t('Recharge fulfillment unavailable')}</button>}
                   </>
                 )}
               </div>
             </div>
          ) : (
            <>
              {normalizedSearch === '' && (
                <div className="mb-10 space-y-5 md:space-y-8">
                  {visibleMarketingBanners.length > 0 && <div id="sponsored-promotions" className="flex gap-4 overflow-x-auto px-4 pb-2 no-scrollbar snap-x md:gap-5 md:px-0 md:pb-4" aria-label="Sponsored promotions">
                    {visibleMarketingBanners.map((campaign) => (
                      <button type="button" key={campaign.id} onClick={() => handleCampaignClick(campaign)} className="group relative h-[140px] min-w-[280px] cursor-pointer snap-center overflow-hidden rounded-[16px] border border-[#E3EAE4]/50 bg-slate-100 text-left shadow-lg transition-all hover:-translate-y-1 md:h-[200px] md:min-w-[480px] md:rounded-[24px]">
                        <picture>
                          {campaign.mobile_image_url && <source media="(max-width: 767px)" srcSet={campaign.mobile_image_url} />}
                          <img src={campaign.desktop_image_url || campaign.mobile_image_url} alt={campaign.headline || campaign.name || 'Sponsored promotion'} className="h-full w-full object-cover" />
                        </picture>
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-800 shadow-sm">{t('Sponsored')}</span>
                        {(campaign.headline || campaign.cta_label) && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-white"><span className="block text-sm font-black md:text-base">{campaign.headline || campaign.name}</span><span className="mt-1 block text-[11px] font-bold text-white/90">{campaign.cta_label || 'Shop now'} →</span></span>}
                      </button>
                    ))}
                  </div>}

                  <section className="mx-4 hidden rounded-2xl border border-[#dce8df] bg-white p-3 shadow-sm md:mx-0 md:block" aria-label="Delivery and nationwide tools">
                    <button type="button" onClick={handleAutoDetectLocation} className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#f3faf5] px-3 py-2.5 text-left">
                      <span className="flex min-w-0 items-center gap-2"><MapPin size={17} className="shrink-0 text-[#075E45]" aria-hidden="true"/><span className="min-w-0"><span className="block text-xs font-black text-[#173d27]">{deliveryServiceability === 'ELIGIBLE' ? t('Delivery available') : t('Jagtial delivery')}</span><span className="block truncate text-[11px] font-medium text-slate-500">{deliveryServiceability === 'ELIGIBLE' ? currentAddress : t('Set a pin to check serviceability')}</span></span></span><ChevronRight size={16} className="shrink-0 text-[#075E45]" aria-hidden="true"/>
                    </button>
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label="Nationwide tools and offers">
                      <button type="button" onClick={() => setActiveTab('recharge')} className="whitespace-nowrap rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]">{t('India-wide services')}</button>
                      <Link href="/scanner" className="whitespace-nowrap rounded-xl bg-slate-100 px-3 py-2 text-xs font-black text-slate-700">{t('Scan QR')}</Link>
                      {visibleMarketingBanners.length > 0 && <button type="button" onClick={() => document.getElementById('sponsored-promotions')?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-800">{t('Offers')}</button>}
                      {!isInstalledSurface && <Link href="/app" className="whitespace-nowrap rounded-xl bg-[#075E45] px-3 py-2 text-xs font-black text-white">{t('Get Zeshu')}</Link>}
                    </div>
                    <p className="mt-2 px-1 text-[10px] font-semibold leading-4 text-slate-400">{t('Physical delivery requires a serviceable Jagtial pin. Digital tools can be used across India where the relevant service is available.')}</p>
                  </section>

                  {activeOrder && <button type="button" onClick={() => { setTrackedOrder(activeOrder); setIsTrackingOpen(true); }} className="mx-4 flex w-[calc(100%-2rem)] items-center justify-between gap-4 rounded-2xl border border-[#cfe8d7] bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md md:mx-0 md:w-full">
                    <span><span className="block text-[10px] font-black uppercase tracking-[.16em] text-[#075E45]">{t('Your active order')}</span><span className="mt-1 block text-lg font-black text-slate-900">{t(ORDER_STATUS_LABELS[activeOrder.status] || 'Order in progress')}</span><span className="mt-1 block text-xs font-medium text-slate-500">{t('Order')} #{activeOrder.id?.split('-')[0]?.toUpperCase()} · {t('Tap to view details')}</span></span><ChevronRight className="shrink-0 text-[#075E45]" size={22}/>
                  </button>}

                </div>
              )}
              {user && (availableFavoriteProducts.length > 0 || availableRecentlyPurchased.length > 0 || frequentCategories.length > 0) && normalizedSearch === '' && (
                <section className="mx-4 mb-6 rounded-[20px] border border-[#dce8df] bg-[#f7fbf8] p-4 md:mx-0" aria-labelledby="quick-picks-title">
                  <div className="flex items-center justify-between"><h2 id="quick-picks-title" className="text-lg font-black tracking-tight text-[#173d27]">{t('Quick Picks')}</h2><span className="text-[10px] font-black uppercase tracking-wider text-[#5d8069]">{t('For you')}</span></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {availableRecentlyPurchased.length > 0 && <button type="button" onClick={() => document.getElementById('recently-purchased')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#075E45] shadow-sm">{t('Buy Again')}</button>}
                    {availableFavoriteProducts.length > 0 && <button type="button" onClick={() => document.getElementById('favorites')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#075E45] shadow-sm">{t('Favorites')}</button>}
                    {frequentCategories.map((category) => <button type="button" key={category} onClick={() => { setActiveCategory(category); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }} className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#075E45] shadow-sm">{category}</button>)}
                  </div>
                </section>
              )}
              {user && availableFavoriteProducts.length > 0 && normalizedSearch === '' && (
                <section id="favorites" className="mx-4 mb-8 rounded-[24px] border border-[#dce8df] bg-white p-5 md:mx-0 md:p-7" aria-labelledby="favorites-title">
                  <div className="flex items-center justify-between gap-3"><div><h2 id="favorites-title" className="text-xl font-black tracking-tight">{t('Your Favorites')}</h2><p className="mt-1 text-xs text-slate-500">{t('Live prices and availability from your saved products.')}</p></div><HeartHandshake size={22} className="text-[#075E45]" /></div>
                  <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
                    {availableFavoriteProducts.slice(0, 10).map((product: any) => {
                      const unavailable = product.in_stock === false || (product.quantity !== null && Number(product.quantity) <= 0) || !product.vendor_id;
                      const inCart = cart.find((entry) => String(entry.item.id) === String(product.id));
                      return <div key={product.id} className="rounded-2xl border border-slate-100 p-3"><div className="flex h-24 items-center justify-center rounded-xl bg-slate-50"><img src={product.image_url || 'https://via.placeholder.com/120'} alt={product.name} className="h-full w-full object-contain" /></div><p className="mt-2 line-clamp-2 text-xs font-black text-slate-800">{product.name}</p><p className="mt-1 text-sm font-black text-slate-900">₹{product.price}</p>{unavailable ? <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] font-black text-red-600">{t('Unavailable')}</span><button type="button" onClick={() => void toggleFavorite(product)} className="text-[10px] font-black text-slate-500">{t('Remove')}</button></div> : <button type="button" onClick={() => addToCart(product)} className="mt-2 w-full rounded-lg bg-[#eef8f1] py-2 text-[10px] font-black text-[#075E45]">{inCart ? `${t('In cart')} (${inCart.qty})` : t('ADD')}</button>}</div>;
                    })}
                  </div>
                </section>
              )}
              {user && availableRecentlyPurchased.length > 0 && normalizedSearch === '' && (
                <section id="recently-purchased" className="mx-4 mb-8 rounded-[24px] border border-[#dce8df] bg-white p-5 md:mx-0 md:p-7" aria-labelledby="recently-purchased-title">
                  <div className="flex items-center justify-between gap-3"><div><h2 id="recently-purchased-title" className="text-xl font-black tracking-tight">{t('Recently Purchased')}</h2><p className="mt-1 text-xs text-slate-500">{t('Current prices and availability from your delivered orders.')}</p></div><span className="rounded-lg bg-[#eef8f1] px-2 py-1 text-xs font-black text-[#075E45]">{t('Buy Again')}</span></div>
                  <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
                    {availableRecentlyPurchased.map((product: any) => {
                      const unavailable = product.in_stock === false || (product.quantity !== null && Number(product.quantity) <= 0) || !product.vendor_id;
                      const inCart = cart.find((entry) => String(entry.item.id) === String(product.id));
                      return <div key={product.id} className="rounded-2xl border border-slate-100 p-3"><div className="flex h-24 items-center justify-center rounded-xl bg-slate-50"><img src={product.image_url || 'https://via.placeholder.com/120'} alt={product.name} className="h-full w-full object-contain" /></div><p className="mt-2 line-clamp-2 text-xs font-black text-slate-800">{product.name}</p><p className="mt-1 text-sm font-black text-slate-900">₹{product.price}</p>{unavailable ? <span className="mt-2 block text-[10px] font-black text-red-600">{t('Currently unavailable')}</span> : <button type="button" onClick={() => addToCart(product)} className="mt-2 w-full rounded-lg bg-[#eef8f1] py-2 text-[10px] font-black text-[#075E45]">{inCart ? `In cart (${inCart.qty})` : 'ADD'}</button>}</div>;
                    })}
                  </div>
                </section>
              )}
              <div id="products" className="px-4 md:px-0">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-3 md:mb-5 md:pb-4">
                  <div><h2 className="text-xl font-black tracking-tight text-slate-950 md:text-2xl">{focusedCampaignId ? t('Sponsored selection') : normalizedSearch ? `${t('Results for')} “${searchQuery.trim()}”` : t(categoryDefinition(activeCategory).label)}</h2>{focusedCampaignId ? <button type="button" onClick={() => setFocusedCampaignId(null)} className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-800">{t('Clear sponsored selection')}</button> : normalizedSearch && <p className="mt-1 text-xs font-medium text-slate-500">{t('Matches names, brands, categories, related words and spelling mistakes.')}</p>}</div>
                  <div className="flex items-center gap-2"><span className="text-[#6B7280] font-bold text-xs md:text-sm bg-gray-100 px-3 py-1 rounded-xl">{filteredProducts.length > 0 || normalizedSearch ? `${filteredProducts.length} ${t('items')}` : t('Growing')}</span></div>
                </div>
                
                {productsLoading ? (
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5" aria-label={t('Loading products')} aria-busy="true">{Array.from({ length: 6 }, (_, index) => <div key={index} className="min-h-[270px] animate-pulse rounded-2xl border border-slate-200 bg-white p-2.5 md:p-3"><div className="aspect-square rounded-2xl bg-[#edf2ed]" /><div className="mt-4 h-4 w-4/5 rounded bg-[#edf2ed]" /><div className="mt-3 h-3 w-2/5 rounded bg-[#edf2ed]" /><div className="mt-8 h-10 rounded-xl bg-[#edf2ed]" /></div>)}</div>
                ) : contentError ? (
                  <div className="bg-white p-12 md:p-20 rounded-[32px] border border-[#dce8df] text-center flex flex-col items-center justify-center gap-4"><AlertCircle size={32} className="text-[#075E45]"/><h3 className="text-xl font-black">{t("Couldn't load products")}</h3><p className="text-gray-500 text-sm">{t('Check your connection and try again.')}</p><button onClick={() => { setContentError(false); window.location.reload(); }} className="rounded-xl bg-[#075E45] px-4 py-2.5 text-sm font-bold text-white">{t('Try again')}</button></div>
                ) : filteredProducts.length === 0 ? (
                  <div className="bg-white p-12 md:p-20 rounded-[32px] border-2 border-dashed border-gray-200 text-center flex flex-col items-center justify-center gap-4">
                     {activeProductFilterCount > 0 && <button type="button" onClick={clearProductFilters} className="order-3 rounded-xl border border-[#075E45] px-4 py-2 text-xs font-black text-[#075E45]">{t('Clear filters')}</button>}
                     <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center"><Search size={32} className="text-gray-300"/></div>
                     <h3 className="text-xl font-black">{activeCategory !== 'All' && Number(categoryProductCounts[activeCategory] || 0) === 0 && !normalizedSearch ? t('Products coming soon.') : `${t('No products found')}${normalizedSearch ? ` — ${t('Results for')} “${searchQuery.trim()}”` : ''}.`}</h3>
                      <p className="text-gray-500 text-sm">{activeCategory !== 'All' && Number(categoryProductCounts[activeCategory] || 0) === 0 && !normalizedSearch ? t('We will add verified products here when they are available.') : normalizedSearch ? t('Check the closest catalog suggestions below, or clear filters to widen the search.') : t('Try clearing search or browsing another category.')}</p>
                      {normalizedSearch && searchRecommendations.length > 0 && serviceSearchMatches.length === 0 && siteShortcutMatches.length === 0 && <div className="w-full max-w-xl rounded-2xl bg-[#f7fbf8] p-4"><p className="text-xs font-black uppercase tracking-wider text-[#52645a]">{t('Closest matches')}</p><div className="mt-3 flex flex-wrap justify-center gap-2">{searchRecommendations.map((product) => <button type="button" key={String(product.id)} onClick={() => { clearProductFilters(); setSearchQuery(String(product.name || '')); }} className="rounded-xl border border-[#cfe8d7] bg-white px-3 py-2 text-xs font-black text-[#075E45]">{String(product.name)}</button>)}</div></div>}
                     <div className="flex flex-wrap justify-center gap-2"><button type="button" onClick={() => setSearchQuery('')} className="rounded-xl bg-[#075E45] px-4 py-2 text-xs font-black text-white">{t('Clear search')}</button><button type="button" onClick={() => setActiveCategory('All')} className="rounded-xl border border-[#075E45] px-4 py-2 text-xs font-black text-[#075E45]">{t('Browse all categories')}</button>{activeCategory !== 'All' && Number(categoryProductCounts[activeCategory] || 0) === 0 && !normalizedSearch && <Link href="/partners" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-black text-blue-700">{t('Sell on Zeshu')}</Link>}{user && recentlyPurchased.length > 0 && <button type="button" onClick={() => document.getElementById('recently-purchased')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-black text-slate-700">{t('Recently purchased')}</button>}</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                    {filteredProducts.map((p) => {
                      const inCart = cart.find(c => c.item.id === p.id);
                      const aggregate = productAggregates[String(p.id)];
                      return <ProductCard key={p.id} product={p} quantity={inCart?.qty} onAdd={() => addToCart(p)} onRemove={() => removeFromCart(p.id)} isFavorite={favoriteIds.has(String(p.id))} favoriteBusy={favoriteBusyId === String(p.id)} onFavoriteToggle={() => void toggleFavorite(p)} reviewAverage={aggregate?.average_rating} reviewCount={aggregate?.review_count} onReviews={() => void openPublicReviews(p)} sponsored={sponsoredProductIds.has(String(p.id))} localThirtyMinuteAvailable={Boolean(fulfillmentStatus.vendor_30_min[String(p.vendor_id || '')])} nationwideCheckoutEnabled={fulfillmentStatus.nationwide_checkout_enabled} seller={marketplaceSellers[String(p.vendor_id || '')] || null} />;
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      {!isCartOpen && !isAccountOpen && !isAuthModalOpen && !locationSelectorOpen && !isTrackingOpen && <button type="button" aria-label={cart.length > 0 ? `Open cart, total ₹${finalCartTotal}` : 'Open cart'} onClick={() => setIsCartOpen(true)} className="fixed bottom-6 left-6 z-40 hidden items-center gap-2 rounded-full bg-[linear-gradient(135deg,#079665,#005b3e)] px-5 py-3 text-sm font-black text-white shadow-[0_10px_28px_rgba(0,69,41,.25)] lg:flex"><ShoppingBag size={19}/><span>{t('Cart')}</span>{cartItemCount > 0 && <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{cartItemCount}</span>}</button>}
      {!isCartOpen && !isAccountOpen && !isAuthModalOpen && !locationSelectorOpen && !isTrackingOpen && <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(15,23,42,.08)] backdrop-blur lg:hidden" aria-label="Primary navigation">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          <button type="button" onClick={goToHome} aria-current={activeTab === 'home' ? 'page' : undefined} className={"relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-black " + (activeTab === 'home' ? 'text-[#075E45]' : 'text-slate-500')}><Home size={22} fill={activeTab==='home' ? 'currentColor' : 'none'} aria-hidden="true" /><span>{t('Home')}</span>{activeTab==='home' && <span className="absolute bottom-0 h-[3px] w-10 rounded-full bg-[#075E45]"/>}</button>
          <button type="button" onClick={() => openServices()} aria-current={activeTab === 'recharge' ? 'page' : undefined} className={"flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-black " + (activeTab === 'recharge' ? 'text-[#075E45]' : 'text-slate-500')}><Grid2X2 size={22} aria-hidden="true" /><span>{t('Services')}</span></button>
          <Link href="/scanner" aria-label="Scan QR" className="mx-auto -mt-6 flex min-h-[70px] flex-col items-center justify-end gap-1 text-[10px] font-black text-[#075E45]"><span className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_22%,#10c17b,#007049_66%,#005d3c)] text-white shadow-[0_5px_14px_rgba(0,97,62,.38)] active:scale-95"><QrCode size={27} aria-hidden="true" /></span><span>{t('Scan')}</span></Link>
          <button type="button" onClick={() => user ? openAccountHome() : setIsAuthModalOpen(true)} className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-black text-slate-500"><User size={19} aria-hidden="true" /><span>{t('Account')}</span></button>
          <button type="button" onClick={() => setIsCartOpen(true)} className="relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-black text-slate-500"><span className="relative"><ShoppingBag size={19} aria-hidden="true" />{cart.length > 0 && <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[8px] font-black text-white">{cartItemCount}</span>}</span><span>{t('Cart')}</span></button>
        </div>
      </nav>}


      <div className="border-t border-slate-200 bg-[#f7f9f8] px-4 pb-28 pt-5 text-center text-[11px] text-slate-600 md:hidden">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link href="/help" className="font-semibold hover:underline">{t('Help & Support')}</Link>
            <Link href="/policies" className="font-semibold hover:underline">{t('Policies & Trust Center')}</Link>
            <Link href="/business-details" className="font-semibold hover:underline">Business &amp; GST</Link>
            <Link href="/partners" className="font-semibold hover:underline">{t('Work with Zeshu')}</Link>
          </div>
          <p className="mt-3">© {new Date().getFullYear()} Zeshu · {t('Based in Jagtial, Telangana')}</p>
        </div>
        <div className="hidden md:block">
          <footer className="border-t border-slate-700 bg-[#172337] text-slate-200">
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="w-full bg-[#30445f] px-4 py-3 text-center text-xs font-bold text-white transition hover:bg-[#405776]">{t('Back to top')}</button>
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-5 gap-y-10 px-4 py-9 sm:gap-x-10 sm:px-8 lg:grid-cols-4 lg:gap-x-14 lg:py-12">
          <div className="min-w-0"><h2 className="mb-4 text-sm font-black text-white">{t('Explore Zeshu')}</h2><nav aria-label="Explore Zeshu" className="flex flex-col items-start gap-2.5 text-xs leading-5 sm:text-sm sm:leading-6">
            <button type="button" onClick={() => { setActiveTab('home'); setActiveCategory('All'); setFulfillmentFilter('ALL'); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }} className="text-left hover:underline">{t('Shop')}</button>
            <Link href="/fashion" className="hover:underline">Zeshu Fashion</Link>
            <Link href="/pay" className="hover:underline">Zeshu Pay</Link>
            <Link href="/move" className="hover:underline">Zeshu Move</Link>
            <Link href="/services" className="hover:underline">{t('Zeshu Services')}</Link>
            <Link href="/dine" className="hover:underline">Zeshu Dine</Link>
          </nav></div>
          <div className="min-w-0"><h2 className="mb-4 text-sm font-black text-white">{t('Customer Service')}</h2><nav aria-label="Customer Service" className="flex flex-col items-start gap-2.5 text-xs leading-5 sm:text-sm sm:leading-6">
            <Link href="/help" className="hover:underline">{t('Help & Support')}</Link>
            <Link href="/policies" className="hover:underline">{t('Policies & Trust Center')}</Link>
            <Link href="/business-details" className="hover:underline">Business &amp; GST</Link>
            <a href="mailto:support@zeshu.in" className="break-all hover:underline">support@zeshu.in</a>
          </nav></div>
          <div className="min-w-0"><h2 className="mb-4 text-sm font-black text-white">{t('Work with Zeshu')}</h2><nav aria-label="Work with Zeshu" className="flex flex-col items-start gap-2.5 text-xs leading-5 sm:text-sm sm:leading-6">
            <Link href="/partners#fashion-sellers" className="hover:underline">{t('Sell on Zeshu')}</Link>
            <Link href="/earn" className="hover:underline">{t('Earn with Zeshu')}</Link>
            <Link href="/partners" className="hover:underline">{t('Promote with Zeshu')}</Link>
            <Link href="/partners" className="hover:underline">{t('Brands & Partners')}</Link>
          </nav></div>
          <div className="min-w-0"><h2 className="mb-4 text-sm font-black text-white">{t('About Zeshu')}</h2><div className="flex flex-col items-start gap-2.5 text-xs leading-5 sm:text-sm sm:leading-6">
            <p>{t('Based in Jagtial, Telangana')}</p>
            <p>{t('Local shopping in Jagtial, Move & Courier across supported Telangana zones, and digital services across India where providers are available.')}</p>
            <Link href="/app" className="hover:underline">{t('Get Zeshu')}</Link>
          </div></div>
        </div>
        <div className="border-t border-white/15 bg-[#223148] px-5 py-5 text-center text-xs text-slate-200"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2"><Link href="/help" className="hover:underline">{t('Help & Support')}</Link><Link href="/policies" className="hover:underline">{t('Policies & Trust Center')}</Link><Link href="/business-details" className="hover:underline">Business &amp; GST</Link><Link href="/app" className="hover:underline">{t('Get Zeshu')}</Link><span>{t('Based in Jagtial, Telangana')}</span></div></div>
        <div className="border-t border-white/15 px-5 py-8 text-center text-xs leading-6 text-slate-300">
          <Link href="/" className="inline-flex items-center gap-2 text-base font-black tracking-wider text-white"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[#087a55]">Z</span>ZESHU</Link>
          <p className="mt-3">© {new Date().getFullYear()} Zeshu · {t('Service availability varies by location and verified provider or seller coverage.')}</p>
        </div>
      </footer>
        </div>

      {/* Compact mobile mini-cart: visible without covering primary navigation. */}
      {!isCartOpen && !isAccountOpen && !isAuthModalOpen && !locationSelectorOpen && !isTrackingOpen && cart.length > 0 && activeTab === 'home' && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          aria-label={`View cart with ${cartItemCount} item${cartItemCount === 1 ? '' : 's'}, total ₹${finalCartTotal}`}
          className="fixed left-3 right-3 z-50 mx-auto flex min-h-14 max-w-md items-center justify-between gap-3 rounded-full border border-white/20 bg-[#075E45]/90 px-3.5 py-2.5 text-left text-white shadow-[0_10px_30px_rgba(8,116,67,.28)] backdrop-blur-xl transition-all active:scale-[0.98] lg:hidden"
          style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom))' }}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/16 ring-1 ring-white/15">
              <ShoppingBag size={18} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-black leading-tight">{cartItemCount} {t(cartItemCount === 1 ? 'item' : 'items')} · ₹{finalCartTotal}</span>
              <span className="mt-0.5 block text-[10px] font-bold leading-none text-emerald-50/90">{t('Ready when you are')}</span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/14 px-3 py-2 text-xs font-black">
            {t('View cart')} <ChevronRight size={15} aria-hidden="true" />
          </span>
        </button>
      )}

      {/* --- LIVE ORDER TRACKING SCREEN --- */}
      {isTrackingOpen && trackedOrder && (
        <div role="dialog" aria-modal="true" aria-labelledby="tracking-title" className="fixed inset-0 bg-black/40 z-[120] flex items-center justify-center p-3 md:p-6">
          <div className="flex h-full max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-[#F7F9F5] shadow-2xl">
          <div className="flex shrink-0 items-center justify-between bg-white px-6 py-5 shadow-sm">
            <div>
              <h2 id="tracking-title" className="text-xl font-black tracking-tighter text-gray-900">{t(ORDER_STATUS_LABELS[trackedOrder.status] || 'Order details')}</h2>
              <p className="text-xs font-bold text-gray-500">{t('Order')} #{trackedOrder.id?.split('-')[0]?.toUpperCase()}</p>
            </div>
            <button ref={modalCloseRef} aria-label={t('Close order tracking')} onClick={() => setIsTrackingOpen(false)} className="p-2.5 bg-gray-100 rounded-full active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><X size={20}/></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="p-6 text-center text-gray-500">
            <div className="mx-auto max-w-sm rounded-3xl border border-[#dce9e0] bg-[#f4fbf6] p-6"><Truck size={36} className="mx-auto mb-3 text-[#075E45]"/><p className="font-bold text-[#183524]">{t(trackedOrder.status === 'CANCELLED' ? 'This order was cancelled.' : 'Your order updates here as it progresses.')}</p><p className="text-xs mt-2">{t(trackedOrder.status === 'CANCELLED' ? 'No delivery is scheduled.' : 'Status updates are based on the latest order record.')}</p></div>
            {liveDeliveryStatus && <div className="mx-auto mt-5 max-w-sm rounded-3xl border border-[#cfe8d7] bg-white p-5 text-left shadow-sm">
              <div className="flex items-center gap-2 text-[#064936]"><MapPin size={18}/><h3 className="font-black">{t('Rider location')}</h3></div>
              <p className="mt-2 text-sm font-bold text-[#26372b]">{t(ORDER_STATUS_LABELS[trackedOrder.status] || 'Order in progress')}</p>
              {riderLocationState === 'loading' ? <p className="mt-3 text-sm text-[#587065]">{t('Location updating...')}</p> : liveRider ? <>
                <div className="mt-3 flex items-center gap-2 text-sm"><span className={`h-2.5 w-2.5 rounded-full ${liveRider.is_active ? 'bg-[#13a657]' : 'bg-slate-400'}`}/><span className="font-bold text-[#26372b]">{liveRider.full_name || t('Your rider')} {t(liveRider.is_active ? 'online' : 'offline')}</span></div>
                {riderFreshness ? <p className="mt-2 text-sm font-bold text-[#064936]">{t(riderFreshness.label)}{riderFreshness.ageMinutes !== undefined ? ` · ${t('Updated')} ${riderFreshness.ageMinutes} ${t('min ago')}` : ''}</p> : <p className="mt-2 text-sm text-[#587065]">{t('Location freshness unavailable.')}</p>}
              {hasLiveRiderCoordinates ? <a href={liveRiderMapUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white active:scale-95"><MapPin size={16}/>{t('Open rider location in Maps')}</a> : <p className="mt-3 text-sm text-[#587065]">{t('Rider location not available yet.')}</p>}
                {etaState === 'loading' && <p className="mt-3 text-sm font-bold text-[#587065]">{t('Updating arrival estimate…')}</p>}
                {etaState === 'available' && etaDetails && <p className="mt-3 text-sm font-black text-[#064936]">{t('Estimated arrival')}: {Math.max(1, Math.round(Number(etaDetails.durationSeconds || 0) / 60))} min · {Math.max(0, (Number(etaDetails.distanceMeters || 0) / 1000)).toFixed(1)} km</p>}
                {etaState === 'fallback' && etaDetails && <p className="mt-3 text-sm font-bold text-[#587065]">{t('Estimated arrival')}: {t('about')} {Math.max(1, Math.round(Number(etaDetails.durationSeconds || 0) / 60))} min ({t('approximate')})</p>}
                {etaState === 'unavailable' && <p className="mt-3 text-sm text-[#587065]">{t('Arrival estimate is temporarily unavailable.')}</p>}
              </> : <p className="mt-3 text-sm text-[#587065]">{t('Rider location not available yet.')}</p>}
            </div>}
            {trackedOrder.status === 'READY_FOR_PICKUP' && <p className="mx-auto mt-5 max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-slate-600">{t('A rider is assigned. Live tracking starts after pickup.')}</p>}
          </div>
          <div className="bg-white p-6 md:p-8">
            <div className="mb-6 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left" aria-label="Customer order receipt and payment summary">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-widest text-slate-500">{t('Payment receipt and order summary')}</p>
              <div className="flex items-center justify-between gap-4"><span className="text-xs font-black uppercase tracking-wider text-slate-500">{t('Order total')}</span><span className="text-lg font-black text-slate-900">₹{Number(trackedOrder.total_paid || 0).toFixed(0)}</span></div>
              {Array.isArray(trackedOrder.items) && trackedOrder.items.length > 0 && <div className="mt-3 space-y-2 text-left">{trackedOrder.items.map((entry: any, index: number) => { const qty = Number(entry.qty ?? entry.quantity ?? 1); const price = Number(entry.item?.price ?? entry.item_snapshot?.price ?? entry.unit_price ?? entry.price ?? 0); return <div key={index} className="flex justify-between gap-3 text-xs text-slate-600"><span>{qty}× {entry.item?.name || entry.item_snapshot?.name || entry.name || 'Item'}</span><span className="font-black text-slate-800">₹{price.toFixed(0)}</span></div>; })}</div>}
              {trackedOrder.delivery_fee != null && <div className="mt-3 flex justify-between text-xs text-slate-600"><span>{t('Delivery fee')}</span><span className="font-black">₹{Number(trackedOrder.delivery_fee).toFixed(0)}</span></div>}
              {Number(trackedOrder.shipping_snapshot?.platform_handling_fee || 0) > 0 && <div className="mt-1 flex justify-between text-xs text-slate-600"><span>{t('Platform handling (tax inclusive)')}</span><span className="font-black">₹{Number(trackedOrder.shipping_snapshot.platform_handling_fee).toFixed(2)}</span></div>}
              {trackedOrder.status === 'DELIVERED' && rewardHistory.find((entry) => entry.order_id === trackedOrder.id && entry.event_type === 'ORDER_REWARD') && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-black text-emerald-700">{t('You earned')} ₹{Number(rewardHistory.find((entry) => entry.order_id === trackedOrder.id && entry.event_type === 'ORDER_REWARD')?.amount || 0).toFixed(2)} {t('Zeshu Cash on this delivered order.')}</p>}
              {Number(trackedOrder.zeshuCashUsed || 0) > 0 && <p className="mt-3 text-sm font-black text-emerald-700">₹{Number(trackedOrder.zeshuCashUsed).toFixed(0)} {t('Zeshu Cash used.')}</p>}
              {trackedOrder.status !== 'DELIVERED' && Number(trackedOrder.pendingReward || 0) > 0 && <p className="mt-2 text-sm font-bold text-slate-600">{t('Earn')} ₹{Number(trackedOrder.pendingReward).toFixed(0)} {t('Zeshu Cash after delivery.')}</p>}
              {trackedOrder.delivery_address && <p className="mt-3 text-xs text-slate-600"><span className="font-black">{t('Delivered to:')}</span> {trackedOrder.delivery_address}</p>}
              {trackedOrder.payment_id && <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500"><span><span className="font-black">{t('Payment reference:')}</span> {String(trackedOrder.payment_id).slice(0, 8)}…</span><button type="button" onClick={() => void copyPaymentReference(trackedOrder.payment_id)} className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-black text-slate-700">{t('Copy')}</button></div>}
              {trackedOrder.created_at && <p className="mt-2 text-[11px] font-medium text-slate-500">{t('Placed')} {new Date(trackedOrder.created_at).toLocaleString()}</p>}
            </div>
            <OrderStatusTimeline status={trackedOrder.status} />
            {trackedOrder.status === 'DELIVERED' && <><ReviewForm overall={reviewOverall} delivery={reviewDelivery} store={reviewStore} comment={reviewComment} products={reviewProducts} existingReview={reviewExisting} loading={reviewLoading} error={reviewError} success={reviewSuccess} onOverallChange={setReviewOverall} onDeliveryChange={setReviewDelivery} onStoreChange={setReviewStore} onCommentChange={setReviewComment} onProductChange={(id, value) => setReviewProducts((current) => current.map((item) => item.id === id ? { ...item, rating: value } : item))} onProductCommentChange={(id, value) => setReviewProducts((current) => current.map((item) => item.id === id ? { ...item, comment: value } : item))} onSubmit={() => void submitReview()} /><div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={reorderingId === trackedOrder.id} onClick={() => void reorder(trackedOrder)} className="rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white disabled:opacity-60">{reorderingId === trackedOrder.id ? t('Adding…') : t('Buy again')}</button><button type="button" onClick={() => { setIsTrackingOpen(false); setActiveTab('home'); }} className="rounded-xl border border-[#075E45] px-4 py-3 text-sm font-black text-[#075E45]">{t('Continue shopping')}</button></div></>}
          </div>
          </div>
          </div>
        </div>
      )}

      {publicReviewProduct && <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="public-reviews-title"><div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="flex shrink-0 items-center justify-between border-b p-5"><div><h2 id="public-reviews-title" className="text-xl font-black">Reviews for {publicReviewProduct.name}</h2><p className="mt-1 text-xs text-slate-500">{t('Verified purchases only')}</p></div><button type="button" aria-label="Close reviews" onClick={() => setPublicReviewProduct(null)} className="rounded-xl bg-slate-100 p-2"><X size={18} /></button></div><div className="min-h-0 flex-1 overflow-y-auto p-5">{publicReviewsLoading ? <p className="py-8 text-center text-sm text-slate-500">{t('Loading reviews…')}</p> : publicReviews.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{t('No written reviews yet.')}</p> : <div className="space-y-3">{publicReviews.map((review: any, index) => <article key={`${review.updated_at || review.created_at}-${index}`} className="rounded-2xl border border-slate-100 p-4"><p className="text-amber-500">{'★'.repeat(Number(review.rating || 0))}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{review.comment}</p><div className="mt-3 flex items-center justify-between text-[11px] text-slate-500"><span>{t('Verified purchase')}</span><time>{new Date(review.updated_at || review.created_at).toLocaleDateString()}</time></div></article>)}</div>}</div></div></div>}

      {/* --- CART DRAWER WITH SMOOTH EDGES --- */}
      {isCartOpen && (
        <>
          <div className="fixed inset-0 bg-[#111827]/40 backdrop-blur-sm z-[60]" onClick={() => setIsCartOpen(false)}></div>
          <div role="dialog" aria-modal="true" aria-labelledby="cart-title" className="fixed right-0 top-0 z-[70] flex h-full w-full flex-col overflow-hidden bg-[#F7F8F4] shadow-2xl animate-in slide-in-from-right duration-500 md:w-[600px] lg:w-[640px] md:rounded-l-[32px]">
            <div className="flex items-center justify-between border-b bg-white px-5 py-5 md:px-7 md:py-6">
              <div className="flex items-baseline gap-2.5"><h2 id="cart-title" className="text-2xl font-black tracking-tighter md:text-3xl">{t('My Cart')}</h2><span className="text-sm font-bold text-slate-500 md:text-base">{cart.reduce((total, entry) => total + entry.qty, 0)} {t('items')}</span></div>
              <button ref={modalCloseRef} aria-label="Close cart" onClick={() => setIsCartOpen(false)} className="p-2.5 bg-[#F3F4F6] rounded-full active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><X size={20}/></button>
            </div>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-6 pt-4 md:px-6 md:pt-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
                <p className="font-black">🌱 Zeshu Green</p>
                <p className="mt-1 text-xs leading-5">Your shopping helps Zeshu work towards a greener future. Our first goal is to explore planting 1–2 suitable local trees after 1,000 eligible delivered orders—not one tree per order. No extra checkout fee.</p>
                <Link href="/green" className="mt-2 inline-flex text-xs font-black text-emerald-800 underline underline-offset-2">See our transparent planting plan</Link>
              </div>
              {cart.length === 0 && <div className="rounded-3xl border border-dashed border-[#cbd8cf] bg-white p-10 text-center"><ShoppingBag size={32} className="mx-auto mb-3 text-[#075E45]"/><h3 className="font-black">{t('Your cart is empty')}</h3><p className="mt-2 text-sm text-gray-500">{t('Add essentials when you are ready.')}</p><button onClick={() => setIsCartOpen(false)} className="mt-5 rounded-xl bg-[#075E45] px-4 py-2.5 text-sm font-bold text-white">{t('Browse products')}</button></div>}
              {cartFulfillmentGroups.map((group) => (
                <section key={group.key} className="overflow-hidden rounded-3xl border border-[#dce8df] bg-[#f8fbf8]">
                  <div className="flex items-center justify-between gap-2 border-b border-[#e6eee8] px-5 py-4 md:px-6">
                    <div>
                      <p className="text-sm font-black text-[#075E45] sm:text-xs">{t(group.label)}</p>
                      <p className="mt-1 text-xs font-semibold text-slate-500 md:text-sm">{group.entries.reduce((total, entry) => total + entry.qty, 0)} {t('items')}</p>
                    </div>
                    {group.key === 'LOCKED' && <span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-black text-slate-500">{t('Coming soon')}</span>}
                  </div>
                  <div className="space-y-3 p-3 md:p-4">
                    {group.entries.map((c) => {
                      const seller = marketplaceSellers[String(c.item.vendor_id || '')];
                      return <div key={String(c.item.id)} className="flex min-h-[92px] items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm md:min-h-[100px] md:gap-4 md:p-4">
                        <img src={c.item.image_url} className="h-16 w-16 shrink-0 object-contain md:h-20 md:w-20" alt={c.item.name}/>
                        <div className="min-w-0 flex-1"><h4 className="truncate text-[15px] font-black text-slate-900 md:text-base">{c.item.name}</h4><p className="mt-1 text-sm font-medium text-slate-500">₹{c.item.price} x {c.qty}</p>{seller?.business_name && <p className="mt-1 truncate text-[10px] font-semibold text-slate-400">{t('Sold by')} {seller.business_name}</p>}</div>
                        <div className="flex h-11 items-center rounded-xl bg-[#075E45] px-1.5 text-white shadow-sm md:h-12 md:px-2"><button type="button" onClick={() => removeFromCart(c.item.id)} className="min-h-10 min-w-9 px-2 text-base md:min-h-11 md:min-w-10">-</button><span className="min-w-7 px-1.5 text-center text-base font-black md:min-w-8">{c.qty}</span><button type="button" disabled={c.item.quantity !== null && c.qty >= Number(c.item.quantity)} onClick={() => addToCart(c.item)} className="min-h-10 min-w-9 px-2 text-base disabled:cursor-not-allowed disabled:opacity-40 md:min-h-11 md:min-w-10">+</button></div>
                      </div>;
                    })}
                  </div>
                </section>
              ))}
              {cart.length > 0 && <section className="rounded-2xl border border-[#dce8df] bg-white">
                <div className="flex items-center justify-between gap-4 p-4 md:p-5">
                  <span className="flex min-w-0 items-center gap-3"><MapPin size={22} className="shrink-0 text-[#075E45]" aria-hidden="true" /><span className="min-w-0"><span className="block text-sm font-black text-slate-900 md:text-base">{t('Delivery Address')}</span><span className="mt-1 block truncate text-xs font-medium text-slate-500 md:text-sm">{deliveryAddressSummary || t('Add delivery address')}</span></span></span>
                  <button type="button" onClick={openCartAddressChooser} className="shrink-0 rounded-xl px-2 py-2 text-sm font-black text-[#075E45] transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]">{t(deliveryAddressSummary ? 'Change' : 'Add')}</button>
                </div>
              </section>}
              {cart.length > 0 && smartAddOns.length > 0 && <div className="rounded-2xl border border-[#dce8df] bg-white p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-black text-slate-900">{t('Complete your basket')}</h3><span className="text-[11px] font-bold text-slate-500">{t('Current stock only')}</span></div><div className="mt-3 grid grid-cols-2 gap-2">{smartAddOns.map((product) => <div key={product.id} className="rounded-xl border border-slate-100 p-2"><img src={product.image_url} alt={product.name} className="h-16 w-full object-contain" /><p className="mt-1 line-clamp-2 text-xs font-bold">{product.name}</p><div className="mt-2 flex items-center justify-between"><span className="text-xs font-black">₹{product.price}</span><button type="button" onClick={() => addToCart(product)} className="rounded-lg bg-[#F1F8DC] px-2 py-1 text-[10px] font-black text-[#064936]">{t('ADD')}</button></div></div>)}</div></div>}
              {cart.length > 0 && <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <button type="button" aria-expanded={expandedCartSection === 'CASH'} aria-controls="cart-cash-details" onClick={() => setExpandedCartSection((current) => current === 'CASH' ? null : 'CASH')} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                  <span className="flex min-w-0 items-center gap-3"><Ticket size={20} className="shrink-0 text-emerald-700" aria-hidden="true" /><span className="min-w-0"><span className="block text-sm font-black text-emerald-900">{t('ZESHU CASH')}</span><span className="mt-1 block truncate text-xs font-bold text-emerald-700">₹{rewardBalance.toFixed(2)} {t('available')}{requestedZeshuCash > 0 ? ` · ₹${requestedZeshuCash} ${t('applied')}` : ''}</span></span></span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-black text-emerald-700">{t(expandedCartSection === 'CASH' ? 'Hide' : 'View')} <ChevronDown size={16} className={`transition-transform ${expandedCartSection === 'CASH' ? 'rotate-180' : ''}`} aria-hidden="true" /></span>
                </button>
                {expandedCartSection === 'CASH' && <div id="cart-cash-details" className="border-t border-emerald-100 p-4">
                  {rewardBalance > 0 && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-black text-emerald-800">{t('Zeshu Cash')}</p><p className="text-xs font-bold text-emerald-700">{t('Available')}: ₹{rewardBalance.toFixed(2)}</p></div><button type="button" disabled={itemTotal <= 0 || zeshuCashMax < 1} onClick={() => { setUseZeshuCash((current) => !current); if (!useZeshuCash) setZeshuCashAmount(String(zeshuCashMax)); }} className={`rounded-xl px-3 py-2 text-xs font-black ${useZeshuCash ? 'bg-emerald-700 text-white' : 'bg-white text-emerald-700'} disabled:cursor-not-allowed disabled:opacity-50`}>{t(useZeshuCash ? 'REMOVE' : 'USE')}</button></div><p className="mt-2 text-[11px] font-bold text-emerald-700">{t('₹1 Zeshu Cash = ₹1. Final payable stays at least ₹1.')}</p>{useZeshuCash && <div className="mt-3 flex items-center gap-2"><input type="number" min="1" max={zeshuCashMax} step="1" value={zeshuCashAmount} onChange={(event) => setZeshuCashAmount(event.target.value)} className="w-24 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-black" /><span className="text-xs font-bold text-emerald-700">{t('You can use up to')} ₹{zeshuCashMax} {t('on this order')}</span></div>}</div>}
                  {rewardBalance <= 0 && <p className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700">{t('Earn Zeshu Cash on eligible delivered orders and use it at checkout.')}</p>}
                </div>}
              </section>}
              {cart.length > 0 && <section className="overflow-hidden rounded-2xl border border-[#dce8df] bg-white shadow-sm">
                <div className="flex w-full items-center justify-between gap-3 p-4">
                  <span className="flex min-w-0 items-center gap-3"><Receipt size={20} className="shrink-0 text-[#075E45]" aria-hidden="true" /><span className="min-w-0"><span className="block text-sm font-black text-slate-900">{t('Price Details')}</span><span className="mt-1 block truncate text-xs font-bold text-slate-500">{t('Full breakdown shown before payment')}</span></span></span>
                  <span className="shrink-0 text-sm font-black text-slate-900">₹{finalCartTotal}</span>
                </div>
                <div id="cart-price-details" className="space-y-3 border-t border-[#dce8df] p-4">
                  {itemTotal > 0 && <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                    {hasIndiaCartProduct ? 'Nationwide shipping is confirmed at checkout when available.' :
                      localQuotePending ? 'Checking local delivery charges…' :
                      !localDeliveryQuote?.eligible ? 'Confirm a supported Jagtial delivery address to see the final fees.' :
                      localDeliveryQuote.policy === 'PAID_LOCAL_PILOT'
                        ? 'Local delivery is based on the selected delivery area. No automatic free delivery threshold.'
                        : itemTotal >= freeDeliveryThreshold ? 'Free delivery on this eligible local basket.' : `Add ₹${freeDeliveryThreshold - itemTotal} more for free delivery.`}
                  </div>}
                  <div className="flex justify-between text-[#4B5563]"><span>{t('Subtotal')}</span><span className="font-bold">₹{itemTotal}</span></div>
                  <div className="flex justify-between text-[#059669]"><span>{t('Delivery charge')}</span><span className="font-black">{localQuotePending || (!hasIndiaCartProduct && !localDeliveryQuote?.eligible) ? 'Checking…' : hasIndiaCartProduct ? 'Quoted at checkout' : deliveryCharge === 0 ? t('FREE') : `₹${deliveryCharge}`}</span></div>
                  {platformHandlingFee > 0 && <div className="flex justify-between text-[#4B5563]"><span>{t('Platform handling (tax inclusive)')}</span><span className="font-black">₹{platformHandlingFee}</span></div>}
                  {requestedZeshuCash > 0 && <div className="flex justify-between text-emerald-700"><span>Zeshu Cash</span><span className="font-black">-₹{requestedZeshuCash}</span></div>}
                  <div className="border-t pt-4 flex justify-between font-black text-xl"><span>{t('Grand total')}</span><span>₹{finalCartTotal}</span></div>
                  <p className="text-center text-[11px] font-bold text-slate-500">{t('No hidden fees. Know your full cost before checkout.')}</p>
                </div>
              </section>}
            </div>
            <div className="sticky bottom-0 z-10 mt-3 border-t bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-8px_24px_rgba(23,32,28,.08)] backdrop-blur md:mt-4 md:px-6 md:pb-4 md:pt-3">
              <div className="mb-2 flex items-center justify-between gap-3"><span className="min-w-0 truncate text-[10px] font-medium text-slate-500 md:text-xs">{t('Stock and price are checked again before payment.')}</span><button type="button" onClick={clearCart} disabled={!cart.length || isCheckoutOpening} className="shrink-0 text-[10px] font-black text-red-600 disabled:text-slate-300 md:text-xs">{t('Clear cart')}</button></div>
              <details className="group mb-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-[10px] text-slate-600 md:text-xs"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-black text-emerald-800"><span className="flex items-center gap-2"><ShieldCheck size={15} aria-hidden="true" /> {t('Secure checkout')}</span><ChevronDown size={15} aria-hidden="true" className="text-emerald-700 transition-transform group-open:rotate-180" /></summary><div className="pt-2 leading-5"><p>{t('Your final total and stock are verified before payment, and the order is confirmed only after server-side payment verification.')}</p><p className="mt-1 font-bold text-slate-500">{t('Never share your OTP, card CVV or UPI PIN with Zeshu support.')}</p><button type="button" onClick={() => { setIsCartOpen(false); openAiSupport(); }} className="mt-2 rounded-lg bg-white px-3 py-2 text-[10px] font-black text-emerald-800 shadow-sm md:text-xs">{t('Payment help')}</button></div></details>
              {checkoutError && checkoutError.code !== 'PAYMENT_RECONCILIATION_REQUIRED' && <div
                role={checkoutError.code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' ? 'status' : 'alert'}
                aria-live={checkoutError.code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' ? 'polite' : 'assertive'}
                className={`mb-3 rounded-2xl border px-4 py-4 text-sm shadow-sm ${checkoutError.code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-amber-200 bg-[linear-gradient(145deg,#fff,#fff8e7)] text-amber-950'}`}>
                <p className="font-black">{checkoutError.code === 'PREVIOUS_TEST_PAYMENT_RECOVERED' ? 'Earlier test order safely recovered' : checkoutError.code === 'PREVIOUS_PAYMENT_REQUIRES_REVIEW' ? 'Previous payment needs support review' : checkoutError.code === 'CHECKOUT_SAFETY_HOLD' ? 'Checkout is temporarily unavailable' : checkoutError.code?.startsWith('RAZORPAY_') ? 'Try another payment method' : 'Please review your checkout'}</p>
                <p className="mt-1.5 text-xs font-medium leading-5">{checkoutError.message}</p>
                {checkoutError.code?.startsWith('RAZORPAY_') && <p className="mt-2 text-xs text-slate-600">Your cart is saved. If a bank debit appears, contact support before retrying. Zeshu cannot confirm a successful payment from this message.</p>}
                <div className="mt-3 flex flex-wrap gap-2">{checkoutError.code === 'PREVIOUS_TEST_PAYMENT_RECOVERED'
  ? <><button type="button" onClick={() => { setCheckoutError(null); setIsCartOpen(false); setIsAccountOpen(true); setAccountView('ORDERS'); }} className="rounded-xl bg-[#075E45] px-3 py-2 text-xs font-black text-white">View recovered order</button><button type="button" onClick={() => setCheckoutError(null)} className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-black text-emerald-900">Continue with current basket</button></>
  : checkoutError.code === 'PREVIOUS_PAYMENT_REQUIRES_REVIEW'
    ? <span className="text-xs font-bold text-amber-900">Do not start another payment.</span>
    : <button type="button" onClick={() => setCheckoutError(null)} className="rounded-xl bg-[#075E45] px-3 py-2 text-xs font-black text-white">Review basket</button>}<Link href="/help" className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-black text-[#075E45]">Contact support</Link></div>
                {checkoutError.requestId && <p className="mt-2 text-[10px] font-medium text-amber-700">Reference: {checkoutError.requestId}</p>}
              </div>}
              <p className="mb-2 text-center text-[9px] leading-4 text-slate-500 md:text-[10px] md:leading-4">{t("By proceeding, you agree to Zeshu's")} <Link href="/policies#terms" className="font-black text-[#075E45] underline underline-offset-2">{t('Terms')}</Link>, <Link href="/policies#privacy" className="font-black text-[#075E45] underline underline-offset-2">{t('Privacy Policy')}</Link>, {t('and')} <Link href="/policies#cancellation-refunds" className="font-black text-[#075E45] underline underline-offset-2">{t('Cancellation & Refund Policy')}</Link>.</p>
              {(testCheckoutReady || String(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').startsWith('rzp_test_')) && <div role="note" data-test-checkout-guide="true" className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold leading-5 text-amber-900">
                <p className="font-black">Razorpay TEST MODE · No real money is collected.</p>
                <details className="mt-1"><summary className="cursor-pointer font-semibold underline underline-offset-2">How to complete a test purchase</summary><p className="mt-2">Use Chrome, choose Netbanking, then Success on Razorpay&apos;s mock bank page. Do not use a real UPI app.</p><button type="button" onClick={() => {
                  if (!navigator.clipboard?.writeText) { showToast('Open https://zeshu.in directly in Chrome.'); return; }
                  void navigator.clipboard.writeText('https://zeshu.in/').then(() => showToast('Zeshu link copied. Paste it into Chrome.')).catch(() => showToast('Open https://zeshu.in directly in Chrome.'));
                }} className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-[11px] font-black text-emerald-800">Copy website link</button></details>
              </div>}
              <button disabled={cart.length === 0 || !localQuoteReady || isLoading || isCheckoutOpening || isCheckingPaymentStatus || checkoutError?.code === 'PREVIOUS_PAYMENT_REQUIRES_REVIEW'} onClick={() => void handleCartCheckout()} className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-[#075E45] px-5 py-3.5 text-white font-black shadow-[0_8px_20px_rgba(7,94,69,.18)] disabled:bg-[#a7b6ac] md:px-6 md:text-base">
                <span>{isCheckingPaymentStatus ? t('Securing your checkout…') : isLoading ? t('Preparing secure checkout…') : t('Proceed to secure payment')}</span><span>₹{finalCartTotal}</span>
              </button>
            </div>
          </div>
        </>
      )}

      {addressPendingDelete && <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/60 p-4"><div role="dialog" aria-modal="true" aria-labelledby="remove-address-title" className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"><h2 id="remove-address-title" className="text-xl font-black text-slate-900">{t('Remove saved address?')}</h2><p className="mt-3 text-sm font-bold text-slate-700">{addressPendingDelete.label} · {formatAddress(addressPendingDelete)}</p><p className="mt-2 text-sm leading-6 text-slate-600">{t('This address will be removed from your saved addresses.')}</p><div className="mt-6 flex justify-end gap-3"><button type="button" disabled={addressDeleting} onClick={() => setAddressPendingDelete(null)} className="rounded-xl px-4 py-3 text-sm font-black text-slate-600">{t('Cancel')}</button><button type="button" disabled={addressDeleting} onClick={() => void deleteAddress()} className="rounded-xl bg-red-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60">{addressDeleting ? t('Removing…') : t('Remove address')}</button></div></div></div>}
      {addressFormOpen && <div className="fixed inset-0 z-[130] flex items-end bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:justify-center sm:p-4">
        <form onSubmit={saveAddress} role="dialog" aria-modal="true" aria-labelledby="address-form-title" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:rounded-3xl">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:rounded-t-3xl">
            <div><h2 id="address-form-title" className="text-xl font-black text-slate-900">{editingAddress ? t('Edit address') : t('Add delivery address')}</h2><p className="mt-1 text-xs font-medium text-slate-500">{t('We detect your location first, then you only confirm the entrance and house details.')}</p></div>
            <button type="button" aria-label="Close address form" onClick={() => setAddressFormOpen(false)} className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-slate-100"><X size={18} /></button>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <section className={"rounded-2xl border p-4 " + (addressForm.latitude && addressForm.longitude ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50')} aria-label="Pinned delivery location">
              <div className="flex items-start gap-3">
                <span className={"mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (addressForm.latitude && addressForm.longitude ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')}><MapPin size={20} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-900">{addressForm.latitude && addressForm.longitude ? t('Location detected · confirm the entrance') : t('Detect your delivery location')}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{[addressForm.address_line, addressForm.landmark, addressForm.city, addressForm.state, addressForm.postal_code].filter(Boolean).join(', ') || t('Use the map so Zeshu can fill your area, city, state and PIN code automatically.')}</p>
                </div>
              </div>
              <button type="button" onClick={openAddressMapForForm} className="mt-3 w-full rounded-xl border border-[#075E45] bg-white px-4 py-3 text-sm font-black text-[#075E45]">{addressForm.latitude && addressForm.longitude ? t('Adjust pin on map') : t('Detect / choose on map')}</button>
            </section>

            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-wider text-slate-500">{t('Save as')}</p>
              <div className="flex gap-2">
                {['Home', 'Work', 'Other'].map((label) => <button type="button" key={label} onClick={() => setAddressForm({ ...addressForm, label })} className={'rounded-full px-4 py-2 text-xs font-black transition ' + (addressForm.label === label ? 'bg-[#075E45] text-white' : 'border border-slate-200 bg-white text-slate-600')}>{t(label)}</button>)}
              </div>
              {!['Home', 'Work', 'Other'].includes(addressForm.label) && <label className="mt-3 block text-xs font-black text-slate-600">{t('Custom label')}<input required aria-label="Address label" value={addressForm.label} onChange={(event) => setAddressForm({ ...addressForm, label: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-black text-slate-600">{t('Recipient name')} <span className="font-medium text-slate-400">{t('(optional)')}</span><input autoComplete="name" aria-label={t('Recipient name')} placeholder={t('Who should receive the order?')} value={addressForm.recipient_name} onChange={(event) => setAddressForm({ ...addressForm, recipient_name: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>
              <label className="text-xs font-black text-slate-600">{t('Phone')} <span className="font-medium text-slate-400">{t('(optional)')}</span><input type="tel" inputMode="tel" autoComplete="tel" maxLength={15} aria-label={t('Phone')} placeholder={t('Delivery contact number')} value={addressForm.phone} onChange={(event) => setAddressForm({ ...addressForm, phone: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>

              <label className="text-xs font-black text-slate-600 sm:col-span-2">{t('House / flat, street or area')}<input required autoComplete="street-address" aria-label="Address line" placeholder={t('Add house / flat number if the map did not include it')} value={addressForm.address_line} onChange={(event) => setAddressForm({ ...addressForm, address_line: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /><span className="mt-1.5 block text-[11px] font-medium leading-4 text-slate-400">{t('The map fills the street/area when available. Please add your exact house or flat number.')}</span></label>
              <label className="text-xs font-black text-slate-600 sm:col-span-2">{t('Landmark')} <span className="font-medium text-slate-400">{t('(optional)')}</span><input aria-label={t('Landmark')} placeholder={t('Near school, hospital, shop, mosque, etc.')} value={addressForm.landmark} onChange={(event) => setAddressForm({ ...addressForm, landmark: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>

              <label className="text-xs font-black text-slate-600">{t('City')}<input required autoComplete="address-level2" aria-label={t('City')} placeholder={t('City')} value={addressForm.city} onChange={(event) => setAddressForm({ ...addressForm, city: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>
              <label className="text-xs font-black text-slate-600">{t('State')}<input required autoComplete="address-level1" aria-label={t('State')} placeholder={t('State')} value={addressForm.state} onChange={(event) => setAddressForm({ ...addressForm, state: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>
              <label className="text-xs font-black text-slate-600 sm:col-span-2">{t('PIN code')} <span className="font-medium text-slate-400">{t('(optional)')}</span><input inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-label={t('PIN code')} placeholder={t('6-digit PIN code')} value={addressForm.postal_code} onChange={(event) => setAddressForm({ ...addressForm, postal_code: event.target.value.replace(/\D/g, '').slice(0, 6) })} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#075E45]" /></label>
            </div>

            <label className="flex min-h-12 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={addressForm.is_default} onChange={(event) => setAddressForm({ ...addressForm, is_default: event.target.checked })} className="h-5 w-5 accent-[#075E45]" /> {t('Make this my default address')}</label>
          </div>

          <div className="sticky bottom-0 flex gap-3 border-t border-slate-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:rounded-b-3xl">
            <button type="button" onClick={() => setAddressFormOpen(false)} className="min-h-12 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-black text-slate-600">{t('Cancel')}</button>
            <button disabled={addressSaving} className="min-h-12 flex-[1.4] rounded-xl bg-[#075E45] px-5 py-3 text-sm font-black text-white disabled:opacity-60">{addressSaving ? t('Checking & saving…') : t('Save address')}</button>
          </div>
        </form>
      </div>}

      {/* --- AUTH MODAL WITH SMOOTH EDGES --- */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="bg-white rounded-[32px] p-8 w-full max-w-sm relative shadow-2xl">
            <button ref={modalCloseRef} aria-label="Close sign in" onClick={() => { otpAbortRef.current?.abort(); setIsAuthModalOpen(false); }} className="absolute top-5 right-5 text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><X size={20}/></button>
            <h2 id="auth-title" className="text-2xl font-black text-center">{t('Sign in / Create account')}</h2>
            <p className="mt-2 mb-6 text-center text-sm font-bold text-slate-500">{t('New to Zeshu? Start here')}</p>
            {!otpSent ? (
              <div className="space-y-4">
                <input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full p-4 bg-[#F7F9F5] border rounded-2xl font-bold text-lg outline-none focus:border-[#075E45]" placeholder={t('Mobile Number')} />
                <button disabled={isLoading} onClick={() => void handleSendOtp()} className="w-full bg-[#111827] text-white font-bold py-4 rounded-2xl active:scale-95 transition-transform disabled:opacity-60">{isLoading ? t('Sending OTP…') : t('Get OTP')}</button>
                {stagingQaAvailable && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-xs font-black text-emerald-900">{t('Staging test mode')}</p>
                  <p className="mt-1 text-[11px] leading-4 text-emerald-800">Phone SMS is intentionally not configured on the isolated staging Supabase project. Use a safe staging-only customer session to test cart, address and checkout flow.</p>
                  <button type="button" disabled={stagingQaLoading} onClick={() => void handleStagingQaLogin()} className="mt-3 w-full rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white disabled:opacity-60">{stagingQaLoading ? 'Starting test session…' : 'Continue as staging test customer'}</button>
                </div>}
              </div>
            ) : (
              <div className="space-y-4">
                <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full p-4 bg-[#F7F9F5] border rounded-2xl text-center text-3xl font-black tracking-widest outline-none focus:border-[#075E45]" placeholder="------" aria-label="6-digit OTP" />
                <p className="text-center text-xs font-bold leading-5 text-slate-500" role="status">{otpAutoFillStatus || t('Enter the 6-digit OTP sent to your mobile.')}</p>
                <p className="text-center text-[10px] leading-4 text-slate-400">{t('On supported Android browsers, Zeshu can securely auto-fill the OTP without reading your SMS inbox.')}</p>
                <button disabled={isLoading || otp.length !== 6} onClick={() => void handleVerifyOtp()} className="w-full bg-[#075E45] text-white font-bold py-4 rounded-2xl active:scale-95 transition-transform disabled:opacity-60">{isLoading ? t('Verifying…') : t('Verify OTP')}</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- ACCOUNT DRAWER WITH SMOOTH EDGES --- */}
      {isAccountOpen && (
        <>
          <div className="fixed inset-0 bg-[#111827]/40 backdrop-blur-sm z-[60]" onClick={closeAccount}></div>
          <div role="dialog" aria-modal="true" aria-labelledby="account-title" className="fixed top-0 right-0 h-full w-full md:w-[460px] bg-[#F7F9F5] z-[70] shadow-2xl animate-in slide-in-from-right duration-500 flex flex-col md:rounded-l-[32px] overflow-hidden">
            <div className="bg-white px-6 py-5 flex justify-between items-center border-b">
              <h2 id="account-title" className="text-2xl font-black tracking-tighter">{t('My Account')}</h2>
              <button ref={modalCloseRef} aria-label="Close account" onClick={closeAccount} className="p-2.5 bg-[#F3F4F6] rounded-full active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><X size={20}/></button>
            </div>
            <div className="flex flex-1 flex-col overflow-y-auto p-6 space-y-6">
              {accountView === 'HOME' && <div className="bg-gradient-to-br from-[#075E45] to-[#065F38] p-6 rounded-[24px] text-white shadow-lg">
                 <div className="flex items-center gap-4 mb-6">
                   <div className="h-16 w-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md border border-white/30"><User size={32} className="text-white" aria-hidden="true"/></div>
                   <div>
                     <p className="text-emerald-100 text-sm font-bold uppercase tracking-wider">Hi, {getCustomerFirstName(user)}</p>
                     <p className="mt-1 text-sm font-bold text-white/90">{t('Manage your Zeshu account')}</p>
                     <p className="mt-1 text-xs font-bold text-emerald-100">{user?.phone ? maskedPhone(user.phone) : user?.email || 'Signed in securely'}</p>
                   </div>
                 </div>
              </div>}
              {accountView === 'HOME' && <div className="space-y-3" aria-label="Account menu">
                {[
                  { view: 'CASH', title: t('ZESHU CASH'), summary: `₹${rewardBalance.toFixed(2)} · Rewards & transaction history`, icon: <Ticket size={20} aria-hidden="true" /> },
                  { view: 'ORDERS', title: t('Your Orders & Buy Again'), summary: `${myOrders.length} orders`, icon: <Package size={20} aria-hidden="true" /> },
                  { view: 'ADDRESSES', title: t('Saved Addresses'), summary: `${addresses.length} saved`, icon: <MapPin size={20} aria-hidden="true" /> },
                  { view: 'REFERRAL', title: t('Invite & Earn'), summary: t('Share your Zeshu invite code'), icon: <HeartHandshake size={20} aria-hidden="true" /> },
                  { view: 'SUPPORT', title: t('Help & Support'), summary: t('Shopping, rides, courier, travel, payments & more'), icon: <PhoneCall size={20} aria-hidden="true" /> },
                  { view: 'POLICIES', title: t('Policies & Trust'), summary: t('Customer policies and service information'), icon: <ShieldCheck size={20} aria-hidden="true" /> },
                  { view: 'PASS', title: t('Zeshu Pass'), summary: t('Coming soon'), icon: <Crown size={20} aria-hidden="true" /> },
                  { view: 'SUBSCRIBE', title: t('Subscribe & Save'), summary: t('Coming soon'), icon: <History size={20} aria-hidden="true" /> },
                  { view: 'SERVICES', title: t('More from Zeshu'), summary: 'Rides, Rentals & Courier', icon: <Menu size={20} aria-hidden="true" /> },
                  { view: 'SETTINGS', title: t('Account Settings'), summary: t('Personal sign-in information'), icon: <BookUser size={20} aria-hidden="true" /> },
                ].map((item) => <button type="button" key={item.view} onClick={() => setAccountView(item.view as AccountView)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#075E45]">{item.icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-black text-slate-900">{item.title}</span><span className="mt-1 block truncate text-xs font-bold text-slate-500">{item.summary}</span></span><ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden="true" /></button>)}
              </div>}
              {accountView !== 'HOME' && <div className="flex items-center"><button type="button" onClick={() => setAccountView('HOME')} className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-black text-[#075E45] hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E45]"><span aria-hidden="true">←</span> {t('Back to My Account')}</button></div>}
              {accountView === 'ADDRESSES' && <section className="rounded-[24px] border border-slate-200 bg-white p-5" aria-labelledby="saved-addresses-title">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 id="saved-addresses-title" className="font-black text-slate-900">{t('Saved Addresses')}</h3><p className="mt-1 text-xs text-slate-500">{t('Choose a saved address at checkout.')}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => { openAddressForm(); handleAutoDetectLocation(); }} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">{t('Use my current location')}</button><button type="button" onClick={() => openAddressForm()} className="rounded-xl bg-[#075E45] px-3 py-2 text-xs font-black text-white">{t('+ Add Address')}</button></div></div>
                <div className="mt-4 space-y-3">{addresses.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('No saved addresses yet.')}</p> : addresses.map((address) => <div key={address.id} className="rounded-xl border border-slate-100 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-black text-slate-900">{address.label} {address.is_default && <span className="ml-1 rounded bg-emerald-100 px-2 py-1 text-[10px] text-emerald-700">{t('Default')}</span>}</p><p className="mt-1 text-xs text-slate-600">{address.recipient_name || t('Recipient')} · {formatAddress(address)}</p></div><button type="button" onClick={() => void deleteAddress(address.id)} className="text-xs font-black text-red-600">{t('Delete')}</button></div><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => openAddressForm(address)} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-black">{t('Edit')}</button>{!address.is_default && <button type="button" onClick={() => void setDefaultAddress(address.id)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">{t('Set default')}</button>}<button type="button" onClick={() => void useSavedAddressForCheckout(address, true)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]">{t('Use for checkout')}</button></div></div>)}</div>
              </section>}
              {accountView === 'REFERRAL' && <section className="rounded-[24px] border border-emerald-100 bg-white p-5" aria-labelledby="invite-earn-title">
                <h3 id="invite-earn-title" className="font-black text-slate-900">Invite &amp; Earn</h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">{t('Invite friends. Earn Zeshu Cash after their first eligible delivered order.')}</p>
                {referralCode && <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">{t('Your invite code')}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-white px-3 py-2 font-mono text-sm font-black text-emerald-800">{referralCode}</span>
                    <button type="button" onClick={() => void copyReferralCode()} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-black text-white">{referralCopied ? 'Copied' : 'Copy code'}</button>
                    <button type="button" onClick={() => void shareReferralCode()} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]"><Share2 size={14} aria-hidden="true" /> {t('Share app & code')}</button>
                  </div>
                  <div className="mt-3 rounded-xl border border-emerald-100 bg-white p-3">
                    <p className="text-xs font-black text-slate-800">{t('Invite someone from your phone')}</p>
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">{t('Zeshu only receives the contact you choose. Your full phonebook is never uploaded.')}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" disabled={inviteContactBusy} onClick={() => void chooseInviteContact()} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-black text-slate-700 disabled:opacity-60">{t(inviteContactBusy ? 'Opening contacts…' : inviteContact ? 'Choose another contact' : 'Choose contact')}</button>
                      {inviteContact && <button type="button" onClick={textInviteContact} className="rounded-lg bg-[#075E45] px-3 py-2 text-xs font-black text-white">{t('Text invite')}</button>}
                    </div>
                    {inviteContact && <p className="mt-2 text-xs font-bold text-emerald-800">{t('Selected')}: {inviteContact.name || t('Contact')} · ••••••{inviteContact.phone.slice(-4)}</p>}
                  </div>
                </div>}
                <div className="mt-3 rounded-xl border border-emerald-100 bg-slate-50 p-3"><p className="text-[11px] font-black uppercase tracking-wider text-slate-500">{t('Have a referral code?')}</p><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input value={referralInput} onChange={(event) => setReferralInput(event.target.value)} placeholder={t('Enter code')} aria-label="Referral code" className="min-w-0 flex-1 rounded-lg border border-emerald-100 bg-white px-3 py-2 text-xs font-bold uppercase outline-none" /><button type="button" disabled={referralApplying} onClick={() => void applyReferral()} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-black text-white disabled:opacity-60">{t(referralApplying ? 'Applying...' : 'Apply code')}</button></div></div>
                {referralMessage && <p className="mt-2 text-xs font-bold text-slate-600">{referralMessage}</p>}
              </section>}
              {accountView === 'SETTINGS' && <section className="rounded-[24px] border border-slate-200 bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h3 className="font-black text-slate-900">{t('Account settings')}</h3><p className="mt-1 text-xs text-slate-500">{t('Your sign-in details are protected and managed securely.')}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">{t('Secure')}</span></div><div className="mt-4 space-y-2 text-sm"><div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"><span className="font-bold text-slate-500">{t('Phone')}</span><span className="font-black text-slate-800">{user?.phone ? maskedPhone(user.phone) : t('Not added')}</span></div>{user?.email && <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"><span className="font-bold text-slate-500">{t('Email')}</span><span className="max-w-[60%] truncate font-black text-slate-800">{user.email}</span></div>}</div></section>}
              {accountView === 'CASH' && <section className="rounded-[24px] border border-emerald-100 bg-white p-5 shadow-sm" aria-labelledby="zeshu-cash-title">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-black tracking-[0.16em] text-emerald-700">{t('ZESHU CASH')}</p>
                    <h3 id="zeshu-cash-title" className="mt-1 text-3xl font-black text-slate-900">₹{rewardBalance.toFixed(2)}</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{t('Promotional reward value for eligible Zeshu purchases. It is not withdrawable bank cash.')}</p>
                  </div>
                  <button type="button" disabled={rewardHistoryLoading} onClick={() => void loadGrowthData()} className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800 disabled:opacity-60">{t(rewardHistoryLoading ? 'Refreshing…' : 'Refresh')}</button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-emerald-50 p-3"><p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">{t('Earned · recent')}</p><p className="mt-1 text-lg font-black text-slate-900">₹{recentRewardEarned.toFixed(2)}</p></div>
                  <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{t('Used · recent')}</p><p className="mt-1 text-lg font-black text-slate-900">₹{recentRewardUsed.toFixed(2)}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><Link href="/policies#zeshu-cash" className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-black text-slate-700">{t('How Zeshu Cash works')}</Link><button type="button" onClick={() => { setAccountView('SUPPORT'); setSupportSubject('Zeshu Cash / rewards'); }} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">{t('Reward help')}</button></div>
                {(() => { const count = myOrders.filter((order) => order.status === 'DELIVERED' && new Date(order.created_at || 0).getMonth() === new Date().getMonth() && new Date(order.created_at || 0).getFullYear() === new Date().getFullYear()).length; return <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-black text-emerald-700">{count < 3 ? `Complete ${3 - count} more delivered order(s) for the monthly ₹5 bonus.` : count < 5 ? `Complete ${5 - count} more delivered order(s) for the monthly ₹10 bonus.` : 'Monthly milestone progress is complete.'}</p>; })()}
                <div className="mt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-black text-slate-900">{t('Transaction history')}</p><p className="mt-1 text-[11px] leading-4 text-slate-500">{t('Latest 100 Zeshu Cash ledger entries, including rewards, bonuses, referrals and checkout use.')}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-600">{rewardHistory.length}</span></div>
                  <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {(['ALL','EARNED','USED'] as const).map((filter) => <button type="button" key={filter} onClick={() => setRewardHistoryFilter(filter)} className={`whitespace-nowrap rounded-full px-3 py-2 text-xs font-black ${rewardHistoryFilter === filter ? 'bg-[#075E45] text-white' : 'bg-slate-100 text-slate-600'}`}>{t(filter === 'ALL' ? 'All activity' : filter === 'EARNED' ? 'Earned' : 'Used')}</button>)}
                  </div>
                  <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {rewardHistoryLoading ? <p className="rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-500">{t('Refreshing transactions…')}</p> : filteredRewardHistory.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('No Zeshu Cash activity in this filter yet.')}</p> : filteredRewardHistory.map((entry, index) => { const amount = Number(entry?.amount || 0); const order = entry?.order_id ? myOrders.find((item) => item.id === entry.order_id) : null; return <article key={`${entry.event_type}-${entry.created_at || index}-${index}`} className="rounded-xl border border-slate-100 bg-white p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><p className="truncate text-sm font-black text-slate-900">{rewardEventLabel(entry)}</p><p className="mt-1 text-[11px] leading-4 text-slate-500">{entry?.created_at ? new Date(entry.created_at).toLocaleString() : 'Date unavailable'}{entry?.order_id ? ` · Order #${String(entry.order_id).split('-')[0].toUpperCase()}` : ''}</p>{entry?.description && entry.description !== rewardEventLabel(entry) && <p className="mt-1 text-xs leading-5 text-slate-600">{entry.description}</p>}</div>
                        <span className={`shrink-0 text-sm font-black ${amount >= 0 ? 'text-emerald-700' : 'text-slate-800'}`}>{amount >= 0 ? '+' : '-'}₹{Math.abs(amount).toFixed(2)}</span>
                      </div>
                      {order && <button type="button" onClick={() => { setTrackedOrder(order); setIsTrackingOpen(true); setIsAccountOpen(false); }} className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-black text-[#075E45]">{t('View related order')}</button>}
                    </article>; })}
                  </div>
                </div>
              </section>}
              {accountView === 'ORDERS' && <section className="rounded-[24px] border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3"><div><h3 className="font-black text-slate-900">{t('Orders & payments')}</h3><p className="mt-1 text-xs text-slate-500">{t('Your confirmed order history, totals and payment references.')}</p></div><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-black text-slate-600">{myOrders.length}</span></div>
                <div className="mt-4 space-y-3">
                  {ordersLoadError ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">{t('Recent orders are temporarily unavailable. Please try again later.')}</p> : myOrders.length === 0 ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('No confirmed grocery orders yet.')}</p> : myOrders.map((order) => { const status = String(order.status || 'PENDING'); const delivered = status === 'DELIVERED'; return <div key={order.id} className="rounded-xl border border-slate-100 bg-white p-3"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black text-slate-800">Order #{order.id?.split('-')[0]?.toUpperCase()}</p><p className="mt-1 text-[11px] font-medium text-slate-500">{order.created_at ? new Date(order.created_at).toLocaleString() : t('Order date unavailable')}</p></div><div className="text-right"><p className="text-sm font-black text-slate-900">₹{Number(order.total_paid || 0).toFixed(2)}</p><span className="mt-1 inline-block rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-black text-[#075E45]">{t(ORDER_STATUS_LABELS[status] || status.replaceAll('_', ' '))}</span></div></div><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => { setTrackedOrder(order); setIsTrackingOpen(true); setIsAccountOpen(false); }} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]">{delivered ? t('View order') : t('Track order')}</button>{delivered && <button type="button" disabled={reorderingId === order.id} onClick={() => void reorder(order)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700 disabled:opacity-60">{reorderingId === order.id ? t('Adding…') : t('Buy again')}</button>}</div></div>; })}
                </div>
              </section>}
              {accountView === 'ORDERS' && <section className="rounded-[24px] border border-slate-200 bg-white p-5"><h3 className="font-black text-slate-900">{t('Buy again')}</h3><p className="mt-1 text-xs text-slate-500">{t('Use current prices and availability from delivered orders.')}</p><div className="mt-3 space-y-2">{myOrders.filter((order) => order.status === 'DELIVERED').slice(0, 5).length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">{t('No delivered orders yet.')}</p> : myOrders.filter((order) => order.status === 'DELIVERED').slice(0, 5).map((order) => <button type="button" key={`reorder-${order.id}`} disabled={reorderingId === order.id} onClick={() => void reorder(order)} className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-3 text-left text-xs font-black disabled:opacity-60"><span>{t('Order')} #{order.id?.split('-')[0]?.toUpperCase()}</span><span className="text-[#075E45]">{reorderingId === order.id ? 'Adding...' : t('Reorder')}</span></button>)}</div></section>}
              {accountView === 'SUPPORT' && <section className="rounded-[24px] border border-slate-200 bg-white p-5" aria-labelledby="support-title">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 id="support-title" className="font-black text-slate-900">{t('Help & Support')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{t('Start a support conversation with the Zeshu team. Never share OTPs, passwords, or payment credentials.')}</p></div>{selectedSupportConversationId && <button type="button" onClick={startNewSupportConversation} className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-[#075E45]">{t('New conversation')}</button>}</div>
                {!selectedSupportConversationId && <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-black text-slate-900">Zeshu Assistant</p><span className="rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-800">{t('Smart help')}</span></div>
                      <p className="mt-1 text-xs leading-5 text-slate-600">Ask naturally about shopping, marketplace sellers, delivery, payments, recharge/bills, rides, courier/cargo, Car Share or travel. When relevant, Zeshu can check your recent order status, Zeshu Cash and the current in-stock catalog before answering. Money disputes, safety issues, refunds or protected account changes are transferred to a person with the context attached.</p>
                    </div>
                    <div className="flex items-center gap-2">{supportAssistantSource && <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#075E45]">{supportAssistantSource === 'ai' ? 'AI' : 'Guided help'}</span>}{supportAssistantMessages.length > 0 && <button type="button" onClick={clearSupportAssistantChat} className="rounded-lg bg-white px-2.5 py-1.5 text-[10px] font-black text-slate-500 shadow-sm">{t('Clear')}</button>}</div>
                  </div>
                  {supportAssistantMessages.length === 0 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label="Suggested questions">
                    {['Where is my latest order?','Can I book a bike ride now?','Can I send a parcel now?','Can I book trains on Zeshu?','What is my Zeshu Cash balance?','Do you have milk?','How do refunds work?'].map((question) => <button type="button" key={question} disabled={supportAssistantBusy} onClick={() => void askSupportAssistant(question)} className="whitespace-nowrap rounded-full border border-emerald-100 bg-white px-3 py-2 text-xs font-black text-[#075E45] shadow-sm disabled:opacity-50">{question}</button>)}
                  </div>}
                  {supportAssistantMessages.length > 0 && <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-xl bg-white/70 p-3" aria-live="polite">{supportAssistantMessages.map((message, index) => <div key={`${message.role}-${index}`} className={`rounded-xl p-3 text-sm leading-6 ${message.role === 'CUSTOMER' ? 'ml-6 bg-[#075E45] text-white' : 'mr-6 bg-white text-slate-700 shadow-sm'}`}><p className={`mb-1 text-[10px] font-black uppercase tracking-wider ${message.role === 'CUSTOMER' ? 'text-emerald-100' : 'text-[#075E45]'}`}>{message.role === 'CUSTOMER' ? 'You' : 'Zeshu Assistant'}</p><p className="whitespace-pre-wrap break-words">{message.body}</p></div>)}</div>}
                  {supportAssistantContextUsed.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5"><span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{t('Checked live')}</span>{supportAssistantContextUsed.map((item) => <span key={item} className="rounded-full bg-white px-2 py-1 text-[10px] font-black text-emerald-700">{item === 'orders' ? 'Orders' : item === 'rewards' ? 'Zeshu Cash' : item === 'catalog' ? 'Catalog' : item === 'move_services' ? 'Move & Travel status' : item}</span>)}</div>}
                  {supportAssistantSuggestions.length > 0 && !supportAssistantBusy && <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label="Follow-up questions">{supportAssistantSuggestions.map((question) => <button type="button" key={question} onClick={() => void askSupportAssistant(question)} className="whitespace-nowrap rounded-full bg-white px-3 py-2 text-xs font-black text-[#075E45] shadow-sm">{question}</button>)}</div>}
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={supportAssistantQuestion} maxLength={1200} onChange={(event) => { setSupportAssistantQuestion(event.target.value); setSupportAssistantAnswer(''); setSupportAssistantResolved(null); }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void askSupportAssistant(); } }} placeholder={t('Ask anything about Zeshu…')} aria-label="Ask Zeshu Assistant" className="min-w-0 flex-1 rounded-xl border border-emerald-100 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-400" /><button type="button" disabled={supportAssistantBusy || !supportAssistantQuestion.trim()} onClick={() => void askSupportAssistant()} className="rounded-xl bg-[#075E45] px-4 py-2.5 text-sm font-black text-white disabled:opacity-50">{supportAssistantBusy ? 'Checking…' : 'Send'}</button></div>
                  <p className="mt-2 text-[10px] leading-4 text-slate-400">Do not send OTPs, passwords, card numbers, CVV or UPI PIN. Zeshu Assistant uses only the minimum account context needed for your question.</p>
                  {supportAssistantResolved === false && supportAssistantAnswer && <button type="button" onClick={connectAssistantToHuman} className="mt-3 rounded-xl border border-[#075E45] bg-white px-4 py-2.5 text-xs font-black text-[#075E45]">{t('Open manual support form')}</button>}
                </div>}
                {SUPPORT_WHATSAPP_UI_ENABLED && <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div><p className="text-sm font-black text-slate-900">{t('WhatsApp support updates')}</p><p className="mt-1 text-xs leading-5 text-slate-600">Get transactional WhatsApp notifications when Zeshu Support replies or resolves your support request. No marketing messages.</p></div>
                    <button type="button" role="switch" aria-label="WhatsApp support updates" aria-checked={supportWhatsappEnabled} disabled={supportWhatsappPreferenceLoading || !supportWhatsappPreferenceLoaded || supportWhatsappPreferenceSaving || (!supportWhatsappPhoneAvailable && !supportWhatsappEnabled)} onClick={() => void updateSupportWhatsappPreference(!supportWhatsappEnabled)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${supportWhatsappEnabled ? 'bg-[#075E45]' : 'bg-slate-300'} disabled:cursor-not-allowed disabled:opacity-60`}>
                      <span aria-hidden="true" className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${supportWhatsappEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  {supportWhatsappPreferenceLoading && <p className="mt-2 text-xs font-medium text-slate-500">{t('Loading WhatsApp preference...')}</p>}
                  {supportWhatsappPreferenceLoaded && !supportWhatsappPhoneAvailable && <p className="mt-2 text-xs font-bold text-amber-800">{t('A verified phone number is required for WhatsApp support updates.')}</p>}
                  {supportWhatsappPreferenceSaving && <p className="mt-2 text-xs font-medium text-slate-500">{t('Saving preference...')}</p>}
                  {supportWhatsappPreferenceError && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{supportWhatsappPreferenceError}</p>}
                </div>}
                {!selectedSupportConversationId ? <>
                  <label htmlFor="support-category" className="sr-only">{t('Support category')}</label>
                  <select id="support-category" value={supportSubject} onChange={(event) => setSupportSubject(event.target.value)} className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-700">
                    <option value="Order issue">{t('Order issue')}</option><option value="Marketplace / seller issue">{t('Marketplace / seller issue')}</option><option value="Delivery issue">{t('Delivery issue')}</option><option value="Ride issue">{t('Ride issue')}</option><option value="Courier / Cargo issue">{t('Courier / Cargo issue')}</option><option value="Car Share issue">{t('Car Share issue')}</option><option value="Travel issue">{t('Travel issue')}</option><option value="Payment issue">{t('Payment issue')}</option><option value="Refund issue">{t('Refund issue')}</option><option value="Recharge/Bill issue">{t('Recharge/Bill issue')}</option><option value="Pharmacy / Health issue">{t('Pharmacy / Health issue')}</option><option value="Safety issue">{t('Safety issue')}</option><option value="Account issue">{t('Account issue')}</option><option value="Rewards / Referral issue">{t('Rewards / Referral issue')}</option><option value="Other">{t('Other')}</option>
                  </select>
                  <label htmlFor="support-details" className="sr-only">{t('Support details')}</label>
                  <textarea id="support-details" rows={3} maxLength={4000} value={supportMessage} onChange={(event) => setSupportMessage(event.target.value)} placeholder={t('Describe what you need help with')} className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#075E45]" />
                  <button type="button" disabled={supportBusy || !supportMessage.trim()} onClick={() => void submitSupportConversation()} className="mt-3 w-full rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">{supportBusy ? t('Saving...') : t('Send to support')}</button>
                </> : <div className="mt-4">
                  <button type="button" onClick={startNewSupportConversation} className="text-xs font-black text-[#075E45]">← {t('Back to conversations')}</button>
                  {supportThreadLoading && !supportThread ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('Loading conversation…')}</p> : supportThread ? <>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div><p className="font-black text-slate-900">{supportThread.conversation.subject}</p><p className="mt-1 text-xs font-bold text-slate-500">{supportThread.conversation.status === 'WAITING' ? 'WAITING FOR SUPPORT' : supportThread.conversation.status}</p></div>{supportThread.conversation.status !== 'RESOLVED' && <button type="button" disabled={supportThreadBusy || supportThread.conversation.status === 'WAITING'} onClick={() => void escalateSupportConversation()} className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-black text-amber-800 disabled:opacity-60">{supportThread.conversation.status === 'WAITING' ? t('Agent requested') : t('Talk to a person')}</button>}</div>
                    <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">{supportThread.messages.length === 0 ? <p className="text-sm text-slate-500">{t('No messages yet.')}</p> : supportThread.messages.map((message) => <div key={message.id} className={`rounded-xl p-3 text-sm ${message.sender_role === 'CUSTOMER' ? 'ml-6 bg-emerald-50 text-emerald-950' : 'mr-6 bg-white text-slate-800 shadow-sm'}`}><p className="mb-1 text-[10px] font-black uppercase tracking-wider text-slate-500">{message.sender_role === 'CUSTOMER' ? t('You') : message.sender_role === 'ADMIN' ? t('Zeshu support') : message.sender_role === 'AI' ? 'Zeshu Assistant' : t('Support')}</p><p className="whitespace-pre-wrap break-words">{message.body}</p></div>)}</div>
                    {supportThread.conversation.status === 'RESOLVED' ? <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">{t('This conversation is resolved. Start a new conversation if you need more help.')}</p> : <><label htmlFor="support-thread-message" className="sr-only">{t('Reply to support')}</label><textarea id="support-thread-message" rows={3} maxLength={4000} value={supportThreadMessage} onChange={(event) => setSupportThreadMessage(event.target.value)} placeholder={t('Reply to support')} className="mt-3 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#075E45]" /><button type="button" disabled={supportThreadBusy || !supportThreadMessage.trim()} onClick={() => void sendSupportThreadMessage()} className="mt-2 w-full rounded-xl bg-[#075E45] px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">{supportThreadBusy ? t('Sending...') : t('Send message')}</button></>}
                  </> : <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">{t('This conversation could not be loaded.')}</p>}
                </div>}
                {supportNotice && <p role="status" className="mt-2 text-xs font-bold text-slate-600">{supportNotice}</p>}
                {!selectedSupportConversationId && supportConversations.length > 0 && <div className="mt-4 space-y-2"><p className="text-[11px] font-black uppercase tracking-wider text-slate-500">{t('Your conversations')}</p>{supportConversations.slice(0, 10).map((conversation) => <button type="button" key={conversation.id} onClick={() => openSupportConversation(conversation.id)} className="flex w-full items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3 text-left text-xs transition hover:bg-slate-100"><span className="min-w-0"><span className="block truncate font-bold text-slate-700">{conversation.subject}</span><span className="mt-1 block text-[11px] text-slate-500">{conversation.status === 'WAITING' ? 'WAITING FOR SUPPORT' : conversation.status}</span></span><ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" /></button>)}</div>}
                <p className="mt-3 text-xs font-medium text-slate-500">{t('For urgent safety issues, contact support@zeshu.in. Never share OTPs or full payment credentials.')}</p>
              </section>}
              {accountView === 'POLICIES' && <section className="rounded-[24px] border border-slate-200 bg-white p-5"><h3 className="font-black text-slate-900">{t('Policies & Trust')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{t('Review customer-facing policies and service availability in the Trust Center.')}</p><Link href="/policies" className="mt-3 inline-flex rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-black text-[#075E45]">{t('Open Trust Center')}</Link></section>}
              {accountView === 'PASS' && <section className="rounded-[24px] border border-emerald-100 bg-emerald-50 p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-slate-900">{t('Zeshu Pass')}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{t('Membership benefits are being prepared for a future launch.')}</p></div><span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#075E45]">{t('Coming soon')}</span></div></section>}
              {accountView === 'SUBSCRIBE' && <section className="rounded-[24px] border border-amber-100 bg-amber-50 p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-slate-900">{t('Subscribe & Save')}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{t('Recurring plans and scheduled savings are not available yet.')}</p></div><span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700">{t('Coming soon')}</span></div></section>}
              {accountView === 'SERVICES' && <section className="rounded-[24px] border border-slate-200 bg-white p-5"><h3 className="font-black text-slate-900">{t('More from Zeshu')}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{t('More everyday services are on the way.')}</p><Link href="/move" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 transition hover:bg-emerald-100"><div><p className="text-sm font-black text-slate-900">{t('Move & Travel')}</p><p className="mt-1 text-[11px] font-bold text-slate-500">{t('Rides, courier, car share and travel')}</p></div><span className="inline-flex items-center gap-1 text-xs font-black text-[#075E45]">{t('Open Move & Travel')} <ChevronRight size={15} aria-hidden="true" /></span></Link></section>}
            </div>
            {accountView === 'HOME' && <div className="bg-white p-6 border-t shadow-2xl">
              <button onClick={handleLogout} className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-4 rounded-2xl flex justify-center items-center gap-2 transition-colors active:scale-95">
                <LogOut size={20} /> {t('Logout')}
              </button>
            </div>}
          </div>
        </>
      )}

      <Script id="razorpay-checkout-js" src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    </div>
  );
}

