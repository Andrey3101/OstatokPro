// =====================================================
// Типы и интерфейсы для OstatokPro
// =====================================================

// Базовые типы
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

// Пользователи
export interface User extends BaseEntity {
  email: string;
  firstName: string;
  lastName: string;
  companyName?: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';
  subscription: 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';
}

// Склады
export interface Warehouse extends BaseEntity {
  userId: string;
  name: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  type: 'MAIN' | 'BRANCH' | 'TEMPORARY' | 'FULFILLMENT';
  isActive: boolean;
  settings?: Record<string, any>;
}

// Локации
export interface Location extends BaseEntity {
  warehouseId: string;
  name: string;
  type: 'ZONE' | 'AISLE' | 'RACK' | 'SHELF' | 'BIN' | 'PALLET';
  parentLocationId?: string;
  path?: string;
  capacity?: number;
  isActive: boolean;
}

// Сессии сканирования
export interface ScanSession extends BaseEntity {
  userId: string;
  warehouseId?: string;
  type: 'INVENTORY' | 'RECEIVING' | 'SHIPPING' | 'TRANSFER';
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  metadata?: Record<string, any>;
  startedAt: Date;
  completedAt?: Date;
}

// Операции сканирования
export interface ScanOperation extends BaseEntity {
  sessionId: string;
  productId: string;
  operationType: 'RECEIVE' | 'SHIP' | 'MOVE' | 'INVENTORY' | 'ADJUSTMENT';
  quantity: number;
  fromLocationId?: string;
  toLocationId?: string;
  notes?: string;
  metadata?: Record<string, any>;
}

// Логистические провайдеры
export interface LogisticsProvider extends BaseEntity {
  userId: string;
  name: string;
  type: 'COURIER' | 'PICKUP' | 'POST' | 'EXPRESS' | 'FULFILLMENT';
  apiKey?: string;
  apiSecret?: string;
  isActive: boolean;
  settings?: Record<string, any>;
}

// Отгрузки
export interface Shipment extends BaseEntity {
  orderId: string;
  providerId?: string;
  trackingNumber?: string;
  status: 'PENDING' | 'SHIPPED' | 'IN_TRANSIT' | 'DELIVERED' | 'FAILED' | 'RETURNED';
  cost?: number;
  shippingDate?: Date;
  deliveryDate?: Date;
  notes?: string;
  metadata?: Record<string, any>;
}

// Товары
export interface Product extends BaseEntity {
  userId: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  price: number;
  costPrice?: number;
  weight?: number;
  dimensions?: string;
  category?: string;
  brand?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'DISCONTINUED';
}

// Остатки
export interface Inventory extends BaseEntity {
  productId: string;
  userId: string;
  warehouseId?: string;
  locationId?: string;
  currentStock: number;
  minStock: number;
  maxStock?: number;
  reservedStock: number;
  availableStock: number;
  lastUpdated: Date;
}

// Заказы
export interface Order extends BaseEntity {
  userId: string;
  orderNumber: string;
  customerId?: string;
  marketplaceOrderId?: string;
  marketplaceType?: 'OZON' | 'WILDBERRIES' | 'YANDEX_MARKET';
  status: 'NEW' | 'CONFIRMED' | 'PROCESSING' | 'READY_TO_SHIP' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';
  totalAmount: number;
  shippingCost: number;
  taxAmount: number;
  discountAmount: number;
  notes?: string;
  orderDate: Date;
  shippingDate?: Date;
  deliveryDate?: Date;
}

// Элементы заказа
export interface OrderItem extends BaseEntity {
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

// Клиенты
export interface Customer extends BaseEntity {
  userId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  notes?: string;
}

// Аналитика товаров
export interface ProductAnalytics extends BaseEntity {
  userId: string;
  productId: string;
  date: Date;
  salesQuantity: number;
  salesRevenue: number;
  profitMargin?: number;
  turnoverRate?: number;
  demandForecast?: number;
}

// Прогнозы спроса
export interface DemandForecast extends BaseEntity {
  userId: string;
  productId: string;
  forecastDate: Date;
  predictedDemand: number;
  confidenceLevel: number;
  factors?: Record<string, any>;
}

// Правила автоматизации
export interface AutomationRule extends BaseEntity {
  userId: string;
  name: string;
  type: 'LOW_STOCK' | 'REORDER' | 'PROFIT_ALERT' | 'SHIPMENT_DEADLINE' | 'INVENTORY_CHECK' | 'CUSTOM';
  conditions: Record<string, any>;
  actions: Record<string, any>;
  isActive: boolean;
  priority: number;
}

// Уведомления
export interface Notification extends BaseEntity {
  userId: string;
  type: 'EMAIL' | 'SMS' | 'TELEGRAM' | 'PUSH' | 'WEBHOOK' | 'LOW_STOCK_ALERT' | 'REORDER_REMINDER' | 'SHIPMENT_DEADLINE' | 'INVENTORY_DISCREPANCY' | 'PROFIT_ALERT' | 'WAREHOUSE_ALERT' | 'SCAN_OPERATION_ALERT';
  title: string;
  message: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'CANCELLED';
  readAt?: Date;
  sentAt?: Date;
  metadata?: Record<string, any>;
}

// Этикетки
export interface Label extends BaseEntity {
  userId: string;
  productId?: string;
  orderId?: string;
  type: 'SHIPPING' | 'INVENTORY' | 'RECEIVING' | 'TRANSFER' | 'RETURN' | 'MARKETPLACE' | 'CUSTOM';
  format: 'A4' | 'A5' | 'A6' | 'THERMAL_80' | 'THERMAL_58' | 'THERMAL_40';
  content: string;
  barcodeData?: string;
  barcodeType?: 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC' | 'QR' | 'DATAMATRIX';
  printed: boolean;
  printedAt?: Date;
  printerId?: string;
}

// Принтеры
export interface Printer extends BaseEntity {
  userId: string;
  name: string;
  type: 'THERMAL' | 'INKJET' | 'LASER' | 'DOT_MATRIX';
  model?: string;
  ipAddress?: string;
  port?: number;
  status: string;
  settings?: Record<string, any>;
}

// Сканеры
export interface Scanner extends BaseEntity {
  userId: string;
  name: string;
  type: string;
  model?: string;
  serialNumber?: string;
  status: string;
  settings?: Record<string, any>;
}

// Интеграции с маркетплейсами
export interface MarketplaceIntegration extends BaseEntity {
  userId: string;
  marketplaceType: 'OZON' | 'WILDBERRIES' | 'YANDEX_MARKET';
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ERROR' | 'PENDING';
  lastSync?: Date;
  syncFrequency: string;
}

// Сессии пользователей
export interface Session extends BaseEntity {
  userId: string;
  token: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

// История входов
export interface LoginHistory extends BaseEntity {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  failureReason?: string;
}

// Профили пользователей
export interface UserProfile extends BaseEntity {
  userId: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  timezone?: string;
  language: string;
  currency: string;
}

// Настройки пользователей
export interface UserSettings extends BaseEntity {
  userId: string;
  theme: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  telegramNotifications: boolean;
  smsNotifications: boolean;
  autoBackup: boolean;
  backupFrequency: string;
}

// Типы для обновления данных
export interface UpdateData {
  [key: string]: any;
}

export interface WhereClause {
  [key: string]: any;
}

// Типы для статистики
export interface Statistics {
  total: number;
  byStatus?: Record<string, number>;
  byType?: Record<string, number>;
  byDate?: Record<string, number>;
}

// Типы для пагинации
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Типы для фильтрации
export interface FilterParams {
  search?: string;
  status?: string;
  type?: string;
  dateFrom?: Date;
  dateTo?: Date;
  userId?: string;
  warehouseId?: string;
}

// Типы для API ответов
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Типы для ошибок
export interface ApiError {
  message: string;
  code: string;
  details?: any;
  statusCode: number;
}

// Все интерфейсы уже экспортированы выше 

// Типы для Prisma where условий
export interface ProductWhereCondition {
  userId: string;
  companyId: string;
  OR?: Array<{
    name?: { contains: string; mode: 'insensitive' };
    sku?: { contains: string; mode: 'insensitive' };
    description?: { contains: string; mode: 'insensitive' };
  }>;
  category?: string;
  id?: string;
}

export interface OrderWhereCondition {
  userId: string;
  companyId: string;
  OR?: Array<{
    orderNumber?: { contains: string; mode: 'insensitive' };
    status?: string;
  }>;
  status?: string;
  createdAt?: {
    gte?: Date;
    lte?: Date;
  };
}

export interface InventoryWhereCondition {
  productId?: string;
  warehouseId?: string;
  quantity?: {
    gte?: number;
    lte?: number;
  };
  availableQuantity?: {
    gte?: number;
    lte?: number;
  };
}

export interface UserWhereCondition {
  companyId: string;
  email?: string;
  status?: string;
  role?: string;
  OR?: Array<{
    firstName?: { contains: string; mode: 'insensitive' };
    lastName?: { contains: string; mode: 'insensitive' };
    email?: { contains: string; mode: 'insensitive' };
  }>;
} 