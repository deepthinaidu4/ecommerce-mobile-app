export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: "CUSTOMER" | "ADMIN";
  isVerified: boolean;
  isActive: boolean;
  avatar?: string;
}

export interface Profile {
  id: string;
  userId: string;
  darkMode: boolean;
  notificationEnabled: boolean;
}

export interface Address {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
  label?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parentId?: string;
  isActive: boolean;
  children?: Category[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  altText?: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  price: string | number;
  stock: number;
  color?: string;
  size?: string;
}

export interface Offer {
  id: string;
  name: string;
  description?: string;
  offerType: "TODAYS_OFFER" | "FESTIVAL_OFFER" | "FLASH_SALE" | "SEASONAL_OFFER";
  discountType: "FLAT" | "PERCENTAGE";
  discountValue: string | number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  bannerImage?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  categoryId: string;
  category?: Category;
  brandId?: string;
  brand?: Brand;
  basePrice: string | number;
  salePrice?: string | number | null;
  sku: string;
  barcode?: string;
  stock: number;
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  colors?: string[];
  sizes?: string[];
  images: ProductImage[];
  variants: ProductVariant[];
  tags: string[];
  offerId?: string;
  offer?: Offer;
}

export interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  product: Product;
  variantId?: string | null;
  variant?: ProductVariant | null;
  quantity: number;
  createdAt?: string;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: "FLAT" | "PERCENTAGE";
  discountValue: string | number;
  minOrderAmount?: string | number | null;
  maxDiscountAmount?: string | number | null;
  usageLimit?: number | null;
  usageCount: number;
  perUserLimit: number;
  isActive: boolean;
  startDate: string;
  endDate: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  product?: Product;
  variantId?: string | null;
  quantity: number;
  price: string | number;
  total: string | number;
  name: string;
  image?: string | null;
  variantName?: string | null;
  reviewId?: string | null;
  review?: Review | null;
}

export interface TrackingStep {
  status: string;
  message: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderId: string;
  userId: string;
  addressId: string;
  address: Address;
  items: OrderItem[];
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELED" | "REFUNDED";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";
  paymentMethod: "COD" | "RAZORPAY" | "WALLET";
  paymentId?: string | null;
  razorpayOrderId?: string | null;
  subtotal: string | number;
  discount: string | number;
  deliveryCharge: string | number;
  gst: string | number;
  total: string | number;
  couponId?: string | null;
  couponDiscount: string | number;
  notes?: string | null;
  trackingHistory: TrackingStep[];
  canceledBy?: string | null;
  cancelReason?: string | null;
  deliveredAt?: string | null;
  canceledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  userId: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  productId: string;
  orderItemId?: string | null;
  rating: number;
  title: string;
  comment?: string | null;
  images: string[];
  isVerified: boolean;
  isApproved: boolean;
  isFeatured: boolean;
  helpful: number;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  image: string;
  mobileImage?: string | null;
  linkType: "NONE" | "PRODUCT" | "CATEGORY" | "URL";
  linkUrl?: string | null;
  productId?: string | null;
  categoryId?: string | null;
  position: number;
  isActive: boolean;
}

export interface Setting {
  id: string;
  storeName: string;
  storeEmail: string;
  storePhone: string;
  supportEmail?: string | null;
  supportPhone?: string | null;
  gstNumber?: string | null;
  gstPercentage: string | number;
  deliveryCharge: string | number;
  freeDeliveryAbove?: string | number | null;
  currency: string;
  currencySymbol: string;
  logoUrl?: string | null;
}

export interface Notification {
  id: string;
  userId?: string | null;
  title: string;
  body: string;
  data?: any;
  imageUrl?: string | null;
  type: "ORDER" | "PROMOTIONAL" | "SYSTEM" | "BROADCAST";
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}
