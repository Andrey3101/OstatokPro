import { z } from 'zod';

// Enums
export enum ProviderType {
  COURIER = 'courier',
  POSTAL = 'postal',
  EXPRESS = 'express',
  FREIGHT = 'freight',
  WAREHOUSE = 'warehouse'
}

export enum ShipmentStatus {
  PENDING = 'pending',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  RETURNED = 'returned'
}

export enum RouteStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  MAINTENANCE = 'maintenance'
}

// Zod Schemas
export const LogisticsProviderSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название провайдера обязательно'),
  type: z.nativeEnum(ProviderType),
  contactPerson: z.string(),
  phone: z.string(),
  email: z.string().email('Неверный формат email'),
  address: z.string(),
  rating: z.number().min(0).max(5),
  isActive: z.boolean().default(true),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const ShipmentSchema = z.object({
  id: z.string().uuid(),
  orderId: z.string().uuid(),
  providerId: z.string().uuid(),
  providerName: z.string(),
  trackingNumber: z.string(),
  status: z.nativeEnum(ShipmentStatus),
  shippingMethod: z.string(),
  shippingCost: z.number().min(0),
  weight: z.number().min(0),
  dimensions: z.object({
    length: z.number().min(0),
    width: z.number().min(0),
    height: z.number().min(0)
  }),
  pickupDate: z.string(),
  estimatedDeliveryDate: z.string(),
  actualDeliveryDate: z.string().optional(),
  recipientAddress: z.string(),
  recipientPhone: z.string(),
  recipientName: z.string(),
  notes: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  companyId: z.string().uuid()
});

export const RouteSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название маршрута обязательно'),
  startLocation: z.string(),
  endLocation: z.string(),
  distance: z.number().min(0),
  estimatedTime: z.number().min(0),
  cost: z.number().min(0),
  isActive: z.boolean().default(true),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

// Request Schemas
export const CreateProviderRequestSchema = z.object({
  name: z.string().min(1, 'Название провайдера обязательно'),
  type: z.nativeEnum(ProviderType),
  contactPerson: z.string(),
  phone: z.string(),
  email: z.string().email('Неверный формат email'),
  address: z.string()
});

export const UpdateProviderRequestSchema = CreateProviderRequestSchema.partial().extend({
  rating: z.number().min(0).max(5).optional(),
  isActive: z.boolean().optional()
});

export const CreateShipmentRequestSchema = z.object({
  orderId: z.string().uuid(),
  providerId: z.string().uuid(),
  trackingNumber: z.string(),
  shippingMethod: z.string(),
  shippingCost: z.number().min(0),
  weight: z.number().min(0),
  dimensions: z.object({
    length: z.number().min(0),
    width: z.number().min(0),
    height: z.number().min(0)
  }),
  pickupDate: z.string(),
  estimatedDeliveryDate: z.string(),
  recipientAddress: z.string(),
  recipientPhone: z.string(),
  recipientName: z.string(),
  notes: z.string().optional()
});

export const UpdateShipmentRequestSchema = CreateShipmentRequestSchema.partial().extend({
  status: z.nativeEnum(ShipmentStatus).optional(),
  actualDeliveryDate: z.string().optional()
});

export const CreateRouteRequestSchema = z.object({
  name: z.string().min(1, 'Название маршрута обязательно'),
  startLocation: z.string(),
  endLocation: z.string(),
  distance: z.number().min(0),
  estimatedTime: z.number().min(0),
  cost: z.number().min(0)
});

export const UpdateRouteRequestSchema = CreateRouteRequestSchema.partial().extend({
  isActive: z.boolean().optional()
});

// Filter Schemas
export const LogisticsFilterSchema = z.object({
  providerType: z.nativeEnum(ProviderType).optional(),
  shipmentStatus: z.nativeEnum(ShipmentStatus).optional(),
  routeStatus: z.nativeEnum(RouteStatus).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  providerId: z.string().uuid().optional(),
  orderId: z.string().uuid().optional(),
  trackingNumber: z.string().optional(),
  isActive: z.boolean().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional()
});

// TypeScript Types
export type LogisticsProvider = z.infer<typeof LogisticsProviderSchema>;
export type Shipment = z.infer<typeof ShipmentSchema>;
export type Route = z.infer<typeof RouteSchema>;

export type CreateProviderRequest = z.infer<typeof CreateProviderRequestSchema>;
export type UpdateProviderRequest = z.infer<typeof UpdateProviderRequestSchema>;
export type CreateShipmentRequest = z.infer<typeof CreateShipmentRequestSchema>;
export type UpdateShipmentRequest = z.infer<typeof UpdateShipmentRequestSchema>;
export type CreateRouteRequest = z.infer<typeof CreateRouteRequestSchema>;
export type UpdateRouteRequest = z.infer<typeof UpdateRouteRequestSchema>;
export type LogisticsFilter = z.infer<typeof LogisticsFilterSchema>; 