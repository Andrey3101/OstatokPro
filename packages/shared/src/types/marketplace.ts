import { z } from 'zod';

// Enum для маркетплейсов
export enum MarketplaceType {
  OZON = 'ozon',
  WILDBERRIES = 'wildberries',
  YANDEX_MARKET = 'yandex_market'
}

// Enum для типов интеграции
export enum IntegrationType {
  API = 'api',
  MANUAL = 'manual',
  EXCEL = 'excel',
  CSV = 'csv'
}

// Enum для статусов заказа
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  RETURNED = 'returned'
}

// Enum для статусов отгрузки
export enum ShipmentStatus {
  PENDING = 'pending',
  READY = 'ready',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered'
}

// Базовая схема для товара
export const ProductSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  weight: z.number().positive().optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive()
  }).optional(),
  images: z.array(z.string().url()).optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для остатков товара
export const InventorySchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  marketplaceId: z.string().uuid(),
  sku: z.string().min(1),
  quantity: z.number().int().min(0),
  reservedQuantity: z.number().int().min(0),
  availableQuantity: z.number().int().min(0),
  lastSyncAt: z.date(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для заказа
export const OrderSchema = z.object({
  id: z.string().uuid(),
  marketplaceId: z.string().uuid(),
  marketplaceOrderId: z.string().min(1),
  status: z.nativeEnum(OrderStatus),
  customerInfo: z.object({
    name: z.string().min(1),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    address: z.string().min(1)
  }),
  items: z.array(z.object({
    productId: z.string().uuid(),
    sku: z.string().min(1),
    quantity: z.number().int().positive(),
    price: z.number().positive(),
    commission: z.number().positive()
  })),
  totalAmount: z.number().positive(),
  commissionAmount: z.number().positive(),
  netAmount: z.number().positive(),
  orderDate: z.date(),
  deliveryDate: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для отгрузки
export const ShipmentSchema = z.object({
  id: z.string().uuid(),
  marketplaceId: z.string().uuid(),
  status: z.nativeEnum(ShipmentStatus),
  items: z.array(z.object({
    productId: z.string().uuid(),
    sku: z.string().min(1),
    quantity: z.number().int().positive()
  })),
  trackingNumber: z.string().optional(),
  shippingDate: z.date().optional(),
  deliveryDate: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для интеграции с маркетплейсом
export const MarketplaceIntegrationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.nativeEnum(MarketplaceType),
  integrationType: z.nativeEnum(IntegrationType),
  credentials: z.object({
    apiKey: z.string().optional(),
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    accessToken: z.string().optional(),
    refreshToken: z.string().optional(),
    expiresAt: z.date().optional()
  }),
  settings: z.object({
    autoSync: z.boolean().default(true),
    syncInterval: z.number().int().min(300).default(3600), // в секундах
    notifications: z.boolean().default(true)
  }),
  isActive: z.boolean().default(true),
  lastSyncAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для уведомлений
export const NotificationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: z.enum(['low_stock', 'order_received', 'shipment_due', 'daily_report']),
  title: z.string().min(1),
  message: z.string().min(1),
  data: z.record(z.any()).optional(),
  isRead: z.boolean().default(false),
  sentAt: z.date(),
  readAt: z.date().optional(),
  createdAt: z.date()
});

// Типы на основе схем
export type Product = z.infer<typeof ProductSchema>;
export type Inventory = z.infer<typeof InventorySchema>;
export type Order = z.infer<typeof OrderSchema>;
export type Shipment = z.infer<typeof ShipmentSchema>;
export type MarketplaceIntegration = z.infer<typeof MarketplaceIntegrationSchema>;
export type Notification = z.infer<typeof NotificationSchema>;

// Дополнительные типы
export interface MarketplaceApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SyncResult {
  success: boolean;
  syncedItems: number;
  errors: string[];
  duration: number; // в миллисекундах
}

export interface StockAlert {
  productId: string;
  sku: string;
  productName: string;
  currentQuantity: number;
  threshold: number;
  marketplace: MarketplaceType;
  alertType: 'critical' | 'warning' | 'info';
}

// Request types
export interface CreateProductRequest {
  name: string;
  description?: string;
  sku: string;
  barcode?: string;
  price: number;
  cost: number;
  category: string;
  brand?: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  images?: string[];
  attributes?: Record<string, any>;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  sku?: string;
  barcode?: string;
  price?: number;
  cost?: number;
  category?: string;
  brand?: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  images?: string[];
  attributes?: Record<string, any>;
}

export interface ProductFilters {
  category?: string;
  brand?: string;
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface CreateOrderRequest {
  customerId: string;
  items: OrderItem[];
  shippingAddress: Address;
  billingAddress?: Address;
  notes?: string;
  paymentMethod: string;
  shippingMethod: string;
}

export interface UpdateOrderRequest {
  status?: OrderStatus;
  items?: OrderItem[];
  shippingAddress?: Address;
  billingAddress?: Address;
  notes?: string;
  paymentMethod?: string;
  shippingMethod?: string;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
  discount?: number;
}

export interface Address {
  street: string;
  city: string;
  state?: string;
  country: string;
  postalCode: string;
} 