export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'CUSTOMER';
  isActive: boolean;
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
  status: 'PENDING' | 'PURCHASED' | 'SHIPPED' | 'COMPLETED' | 'REFUNDED' | 'CANCELLED';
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
  book: {
    title: string;
    author: string;
    coverImage?: string;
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
  usedAt?: string;
  createdAt: string;
  expiresAt?: string;
}

export interface ApiError {
  error: string;
  details?: Array<{ path: string; message: string }>;
}
