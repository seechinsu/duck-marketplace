export interface User {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'SELLER' | 'ADMIN';
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  stock: number;
  sku: string;
  slug: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  sellerId: string;
  categoryId: string;
  seller: User;
  category: Category;
  reviews: Review[];
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  total: number;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  user: User;
  items: OrderItem[];
}

export interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  createdAt: Date;
  orderId: string;
  productId: string;
  product: Product;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  productId: string;
  user: User;
}

export interface Address {
  id: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export interface WishlistItem {
  id: string;
  createdAt: Date;
  userId: string;
  productId: string;
  product: Product;
}

export interface CartItem {
  productId: string;
  quantity: number;
  product: Product;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
