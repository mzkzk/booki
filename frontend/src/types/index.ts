export const ALL_PERMISSIONS = [
  'manage_books',
  'manage_orders',
  'manage_codes',
  'manage_wallets',
  'view_reports',
  'manage_settings',
  'export_data',
  'manage_users',
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

export type UserRole = 'ADMIN' | 'EMPLOYEE' | 'CUSTOMER';

export type OrderStatusType =
  | 'PENDING'
  | 'APPROVED_FOR_PURCHASE'
  | 'AWAITING_SHIPPING'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'PURCHASED'
  | 'COMPLETED'
  | 'REFUNDED'
  | 'CANCELLED';

export const ORDER_LIFECYCLE_STEPS: OrderStatusType[] = [
  'PENDING',
  'APPROVED_FOR_PURCHASE',
  'AWAITING_SHIPPING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  permissions?: string[];
  managedById?: string | null;
  totalSpent?: number;
  createdAt?: string;
  wallet?: {
    balance: number;
  };
  _count?: {
    orders: number;
  };
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  price: number;
  stock: number;
  isAvailable: boolean;
  description?: string;
  coverImage?: string;
  section?: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  quantity: number;
  book: Book;
  createdAt: string;
}

export interface Order {
  id: string;
  total: number;
  status: OrderStatusType;
  reviewStatus?: 'OPEN' | 'CLOSED';
  isCharged?: boolean;
  stockDeducted?: boolean;
  createdAt: string;
  updatedAt: string;
  user?: {
    name: string;
    email: string;
  };
  items: OrderItem[];
}

export interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: number;
  price?: number;
  bookId?: string;
  book: {
    title: string;
    author: string;
    coverImage?: string;
    category?: string;
  };
}

export interface Wallet {
  id: string;
  balance: number;
  userId: string;
  transactions: TransactionHistory[];
}

export interface TransactionHistory {
  id: string;
  type: 'CREDIT' | 'DEBIT';
  reason: string;
  amount: number;
  balanceAfter: number;
  description?: string;
  createdAt: string;
  order?: Order;
  redeemCode?: {
    code: string;
  };
}

export interface RedeemCode {
  id: string;
  code: string;
  amount: number;
  isUsed: boolean;
  usedById?: string;
  usedBy?: {
    name?: string;
    email?: string;
  };
  usedAt?: string;
  createdAt: string;
  expiresAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  orderId?: string | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface ApiError {
  error: string;
  details?: Array<{ path: string; message: string }>;
}
