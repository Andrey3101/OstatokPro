import { z } from 'zod';

// Enums
export enum ScanType {
  BARCODE = 'barcode',
  QR_CODE = 'qr_code',
  RFID = 'rfid',
  MANUAL = 'manual'
}

export enum ScanStatus {
  SUCCESS = 'success',
  ERROR = 'error',
  INVALID = 'invalid',
  DUPLICATE = 'duplicate'
}

export enum ScannerType {
  HANDHELD = 'handheld',
  STATIONARY = 'stationary',
  MOBILE = 'mobile',
  DESKTOP = 'desktop'
}

export enum ScanSessionStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

// Zod Schemas
export const ScanResultSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  sku: z.string(),
  scanType: z.nativeEnum(ScanType),
  scanData: z.string(),
  status: z.nativeEnum(ScanStatus),
  timestamp: z.string(),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  userId: z.string().uuid(),
  notes: z.string().optional(),
  companyId: z.string().uuid(),
  createdAt: z.string()
});

export const ScanSessionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название сессии обязательно'),
  description: z.string().optional(),
  status: z.nativeEnum(ScanSessionStatus),
  startTime: z.string(),
  endTime: z.string().optional(),
  totalScans: z.number().int().min(0).default(0),
  successfulScans: z.number().int().min(0).default(0),
  errorScans: z.number().int().min(0).default(0),
  warehouseId: z.string().uuid(),
  userId: z.string().uuid(),
  scannerId: z.string().uuid().optional(),
  targetProducts: z.array(z.string().uuid()).optional(),
  notes: z.string().optional(),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const ScannerSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название сканера обязательно'),
  type: z.nativeEnum(ScannerType),
  model: z.string(),
  serialNumber: z.string(),
  firmwareVersion: z.string(),
  isActive: z.boolean().default(true),
  lastCalibration: z.string().optional(),
  nextCalibration: z.string().optional(),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  userId: z.string().uuid(),
  notes: z.string().optional(),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

// Request Schemas
/** Тип сессии определяет влияние скана на остаток (см. backend/services/barcodeScanService.ts). */
export const ScanSessionKindSchema = z.enum(['RECEIVING', 'SHIPPING', 'RETURN', 'WRITE_OFF', 'INVENTORY']);
export type ScanSessionKind = z.infer<typeof ScanSessionKindSchema>;

export const CreateScanSessionRequestSchema = z.object({
  name: z.string().min(1, 'Название сессии обязательно'),
  description: z.string().optional(),
  type: ScanSessionKindSchema.optional(),
  warehouseId: z.string().optional(),
  scannerId: z.string().uuid().optional(),
  targetProducts: z.array(z.string().uuid()).optional(),
  notes: z.string().optional()
});

export const UpdateScanSessionRequestSchema = CreateScanSessionRequestSchema.partial().extend({
  status: z.nativeEnum(ScanSessionStatus).optional(),
  endTime: z.string().optional()
});

export const CreateScannerRequestSchema = z.object({
  name: z.string().min(1, 'Название сканера обязательно'),
  type: z.nativeEnum(ScannerType),
  model: z.string(),
  serialNumber: z.string(),
  firmwareVersion: z.string(),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  notes: z.string().optional()
});

export const UpdateScannerRequestSchema = CreateScannerRequestSchema.partial().extend({
  isActive: z.boolean().optional(),
  lastCalibration: z.string().optional(),
  nextCalibration: z.string().optional()
});

export const ScanProductRequestSchema = z.object({
  sessionId: z.string().uuid(),
  scanData: z.string(),
  scanType: z.nativeEnum(ScanType),
  location: z.string().optional(),
  notes: z.string().optional()
});

// Filter Schemas
export const ScanFilterSchema = z.object({
  sessionId: z.string().uuid().optional(),
  scannerId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  scanType: z.nativeEnum(ScanType).optional(),
  scanStatus: z.nativeEnum(ScanStatus).optional(),
  sessionStatus: z.nativeEnum(ScanSessionStatus).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  productId: z.string().uuid().optional(),
  sku: z.string().optional(),
  isActive: z.boolean().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional()
});

// TypeScript Types
export type ScanResult = z.infer<typeof ScanResultSchema>;
export type ScanSession = z.infer<typeof ScanSessionSchema>;
export type Scanner = z.infer<typeof ScannerSchema>;

export type CreateScanSessionRequest = z.infer<typeof CreateScanSessionRequestSchema>;
export type UpdateScanSessionRequest = z.infer<typeof UpdateScanSessionRequestSchema>;
export type CreateScannerRequest = z.infer<typeof CreateScannerRequestSchema>;
export type UpdateScannerRequest = z.infer<typeof UpdateScannerRequestSchema>;
export type ScanProductRequest = z.infer<typeof ScanProductRequestSchema>;
export type ScanFilter = z.infer<typeof ScanFilterSchema>; 