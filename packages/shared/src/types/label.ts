import { z } from 'zod';

// Enums
export enum LabelType {
  PRODUCT = 'product',
  SHIPPING = 'shipping',
  INVENTORY = 'inventory',
  WAREHOUSE = 'warehouse',
  CUSTOM = 'custom'
}

export enum LabelFormat {
  A4 = 'a4',
  THERMAL = 'thermal',
  STICKER = 'sticker',
  TAG = 'tag'
}

export enum PrinterType {
  THERMAL = 'thermal',
  INKJET = 'inkjet',
  LASER = 'laser',
  DOT_MATRIX = 'dot_matrix'
}

export enum LabelStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ARCHIVED = 'archived'
}

export enum PrintStatus {
  PENDING = 'pending',
  PRINTING = 'printing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

// Zod Schemas
export const LabelSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название лейбла обязательно'),
  type: z.nativeEnum(LabelType),
  format: z.nativeEnum(LabelFormat),
  template: z.string(),
  width: z.number().positive(),
  height: z.number().positive(),
  isActive: z.boolean().default(true),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const LabelTemplateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название шаблона обязательно'),
  description: z.string().optional(),
  type: z.nativeEnum(LabelType),
  format: z.nativeEnum(LabelFormat),
  htmlTemplate: z.string(),
  cssStyles: z.string().optional(),
  variables: z.array(z.string()),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const PrinterSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название принтера обязательно'),
  type: z.nativeEnum(PrinterType),
  model: z.string(),
  ipAddress: z.string().ip(),
  port: z.number().int().min(1).max(65535),
  isActive: z.boolean().default(true),
  isOnline: z.boolean().default(false),
  lastSeen: z.string().optional(),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  notes: z.string().optional(),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const PrintJobSchema = z.object({
  id: z.string().uuid(),
  labelId: z.string().uuid(),
  templateId: z.string().uuid(),
  printerId: z.string().uuid(),
  status: z.nativeEnum(PrintStatus),
  quantity: z.number().int().min(1),
  data: z.record(z.unknown()),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  errorMessage: z.string().optional(),
  userId: z.string().uuid(),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

// Request Schemas
export const CreateLabelRequestSchema = z.object({
  name: z.string().min(1, 'Название лейбла обязательно'),
  type: z.nativeEnum(LabelType),
  format: z.nativeEnum(LabelFormat),
  template: z.string(),
  width: z.number().positive(),
  height: z.number().positive()
});

export const UpdateLabelRequestSchema = CreateLabelRequestSchema.partial().extend({
  isActive: z.boolean().optional()
});

export const CreateTemplateRequestSchema = z.object({
  name: z.string().min(1, 'Название шаблона обязательно'),
  description: z.string().optional(),
  type: z.nativeEnum(LabelType),
  format: z.nativeEnum(LabelFormat),
  htmlTemplate: z.string(),
  cssStyles: z.string().optional(),
  variables: z.array(z.string())
});

export const UpdateTemplateRequestSchema = CreateTemplateRequestSchema.partial().extend({
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional()
});

export const CreatePrinterRequestSchema = z.object({
  name: z.string().min(1, 'Название принтера обязательно'),
  type: z.nativeEnum(PrinterType),
  model: z.string(),
  ipAddress: z.string().ip(),
  port: z.number().int().min(1).max(65535),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  notes: z.string().optional()
});

export const UpdatePrinterRequestSchema = CreatePrinterRequestSchema.partial().extend({
  isActive: z.boolean().optional()
});

export const PrintLabelRequestSchema = z.object({
  labelId: z.string().uuid(),
  templateId: z.string().uuid(),
  printerId: z.string().uuid(),
  quantity: z.number().int().min(1),
  data: z.record(z.unknown())
});

// Filter Schemas
export const LabelFilterSchema = z.object({
  type: z.nativeEnum(LabelType).optional(),
  format: z.nativeEnum(LabelFormat).optional(),
  status: z.nativeEnum(LabelStatus).optional(),
  printerType: z.nativeEnum(PrinterType).optional(),
  printStatus: z.nativeEnum(PrintStatus).optional(),
  warehouseId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
  isOnline: z.boolean().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional()
});

// TypeScript Types
export type Label = z.infer<typeof LabelSchema>;
export type LabelTemplate = z.infer<typeof LabelTemplateSchema>;
export type Printer = z.infer<typeof PrinterSchema>;
export type PrintJob = z.infer<typeof PrintJobSchema>;

export type CreateLabelRequest = z.infer<typeof CreateLabelRequestSchema>;
export type UpdateLabelRequest = z.infer<typeof UpdateLabelRequestSchema>;
export type CreateTemplateRequest = z.infer<typeof CreateTemplateRequestSchema>;
export type UpdateTemplateRequest = z.infer<typeof UpdateTemplateRequestSchema>;
export type CreatePrinterRequest = z.infer<typeof CreatePrinterRequestSchema>;
export type UpdatePrinterRequest = z.infer<typeof UpdatePrinterRequestSchema>;
export type PrintLabelRequest = z.infer<typeof PrintLabelRequestSchema>;
export type LabelFilter = z.infer<typeof LabelFilterSchema>; 