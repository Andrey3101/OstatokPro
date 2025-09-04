import { z } from 'zod';

// Enum для типов автоматизации
export enum AutomationType {
  INVENTORY = 'inventory',
  ORDER = 'order',
  NOTIFICATION = 'notification',
  REPORT = 'report',
  INTEGRATION = 'integration'
}

// Enum для триггеров
export enum AutomationTrigger {
  SCHEDULE = 'schedule',
  EVENT = 'event',
  CONDITION = 'condition',
  MANUAL = 'manual'
}

// Enum для операторов условий
export enum ConditionOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  CONTAINS = 'contains',
  NOT_CONTAINS = 'not_contains',
  IN = 'in',
  NOT_IN = 'not_in'
}

// Enum для логических операторов
export enum LogicalOperator {
  AND = 'and',
  OR = 'or'
}

// Enum для типов действий
export enum ActionType {
  SEND_EMAIL = 'send_email',
  SEND_NOTIFICATION = 'send_notification',
  UPDATE_FIELD = 'update_field',
  CREATE_RECORD = 'create_record',
  CALL_WEBHOOK = 'call_webhook',
  RUN_SCRIPT = 'run_script'
}

// Enum для статусов выполнения
export enum ExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

// Схема для условия автоматизации
export const AutomationConditionSchema = z.object({
  id: z.string().uuid(),
  field: z.string().min(1, 'Поле обязательно'),
  operator: z.nativeEnum(ConditionOperator),
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
  logicalOperator: z.nativeEnum(LogicalOperator).optional()
});

// Схема для действия автоматизации
export const AutomationActionSchema = z.object({
  id: z.string().uuid(),
  type: z.nativeEnum(ActionType),
  config: z.record(z.unknown()),
  order: z.number().int().min(0)
});

// Схема для правила автоматизации
export const AutomationRuleSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название обязательно'),
  description: z.string().optional(),
  type: z.nativeEnum(AutomationType),
  trigger: z.nativeEnum(AutomationTrigger),
  conditions: z.array(AutomationConditionSchema),
  actions: z.array(AutomationActionSchema),
  isActive: z.boolean().default(true),
  priority: z.number().int().min(0).default(0),
  companyId: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для выполнения автоматизации
export const AutomationExecutionSchema = z.object({
  id: z.string().uuid(),
  ruleId: z.string().uuid(),
  ruleName: z.string(),
  status: z.nativeEnum(ExecutionStatus),
  startTime: z.date(),
  endTime: z.date().optional(),
  executionTime: z.number().positive().optional(),
  result: z.record(z.unknown()).optional(),
  error: z.string().optional(),
  triggeredBy: z.string(),
  createdAt: z.date()
});

// Схемы для создания и обновления
export const CreateAutomationRuleSchema = AutomationRuleSchema.omit({
  id: true,
  companyId: true,
  createdAt: true,
  updatedAt: true
});

export const UpdateAutomationRuleSchema = CreateAutomationRuleSchema.partial();

export const CreateExecutionSchema = z.object({
  ruleId: z.string().uuid(),
  triggeredBy: z.string(),
  context: z.record(z.unknown()).optional()
});

// Схемы для фильтрации
export const AutomationFiltersSchema = z.object({
  type: z.nativeEnum(AutomationType).optional(),
  trigger: z.nativeEnum(AutomationTrigger).optional(),
  isActive: z.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const ExecutionFiltersSchema = z.object({
  ruleId: z.string().uuid().optional(),
  status: z.nativeEnum(ExecutionStatus).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

// Типы
export type AutomationRule = z.infer<typeof AutomationRuleSchema>;
export type AutomationCondition = z.infer<typeof AutomationConditionSchema>;
export type AutomationAction = z.infer<typeof AutomationActionSchema>;
export type AutomationExecution = z.infer<typeof AutomationExecutionSchema>;
export type CreateAutomationRuleRequest = z.infer<typeof CreateAutomationRuleSchema>;
export type UpdateAutomationRuleRequest = z.infer<typeof UpdateAutomationRuleSchema>;
export type CreateExecutionRequest = z.infer<typeof CreateExecutionSchema>;
export type AutomationFilters = z.infer<typeof AutomationFiltersSchema>;
export type ExecutionFilters = z.infer<typeof ExecutionFiltersSchema>;

export interface AutomationStats {
  totalRules: number;
  activeRules: number;
  executedToday: number;
  errorsToday: number;
  lastExecution: string;
  averageExecutionTime: number;
}

// Request types
export interface CreateRuleRequest {
  name: string;
  description?: string;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  isActive: boolean;
  priority: number;
}

export interface UpdateRuleRequest {
  name?: string;
  description?: string;
  conditions?: AutomationCondition[];
  actions?: AutomationAction[];
  isActive?: boolean;
  priority?: number;
} 