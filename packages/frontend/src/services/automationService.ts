import { apiClient } from './apiClient';
import { 
  AutomationRule,
  AutomationCondition,
  AutomationAction,
  AutomationExecution,
  CreateRuleRequest,
  UpdateRuleRequest,
  ApiResponse,
  ListResponse
} from '@ostatokpro/shared';

// Response types using unified ApiResponse
export interface RuleResponse extends ApiResponse<AutomationRule> {}
export interface RulesResponse extends ListResponse<AutomationRule> {}
export interface CreateRuleResponse extends ApiResponse<AutomationRule> {}
export interface UpdateRuleResponse extends ApiResponse<AutomationRule> {}
export interface DeleteRuleResponse extends ApiResponse<{ message: string }> {}
export interface ExecutionResponse extends ApiResponse<AutomationExecution> {}
export interface ExecutionsResponse extends ListResponse<AutomationExecution> {}

// Сервис для работы с автоматизацией
export const automationService = {
  /**
   * Получить все правила автоматизации
   */
  getRules: async (params?: {
    type?: string;
    trigger?: string;
    isActive?: boolean;
  }): Promise<RulesResponse> => {
    const response = await apiClient.get('/automation/rules', { params });
    return response.data;
  },

  /**
   * Получить правило по ID
   */
  getRuleById: async (id: string): Promise<RuleResponse> => {
    const response = await apiClient.get(`/automation/rules/${id}`);
    return response.data;
  },

  /**
   * Создать новое правило
   */
  createRule: async (data: CreateRuleRequest): Promise<RuleResponse> => {
    const response = await apiClient.post('/automation/rules', data);
    return response.data;
  },

  /**
   * Обновить правило
   */
  updateRule: async (id: string, data: UpdateRuleRequest): Promise<RuleResponse> => {
    const response = await apiClient.put(`/automation/rules/${id}`, data);
    return response.data;
  },

  /**
   * Удалить правило
   */
  deleteRule: async (id: string): Promise<DeleteRuleResponse> => {
    const response = await apiClient.delete(`/automation/rules/${id}`);
    return response.data;
  },

  /**
   * Активировать/деактивировать правило
   */
  toggleRuleStatus: async (id: string, isActive: boolean): Promise<RuleResponse> => {
    const response = await apiClient.patch(`/automation/rules/${id}/status`, { isActive });
    return response.data;
  },

  /**
   * Изменить приоритет правила
   */
  updateRulePriority: async (id: string, priority: number): Promise<RuleResponse> => {
    const response = await apiClient.patch(`/automation/rules/${id}/priority`, { priority });
    return response.data;
  },

  /**
   * Создать выполнение правила
   */
  createExecution: async (ruleId: string, data: any): Promise<ExecutionResponse> => {
    const response = await apiClient.post(`/automation/rules/${ruleId}/executions`, data);
    return response.data;
  },

  /**
   * Получить выполнение по ID
   */
  getExecution: async (id: string): Promise<ExecutionResponse> => {
    const response = await apiClient.get(`/automation/executions/${id}`);
    return response.data;
  },

  /**
   * Получить все выполнения с фильтрацией
   */
  getExecutions: async (filters?: any): Promise<ExecutionsResponse> => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
    }
    const response = await apiClient.get(`/automation/executions?${params.toString()}`);
    return response.data;
  },

  /**
   * Отменить выполнение
   */
  cancelExecution: async (id: string): Promise<ExecutionResponse> => {
    const response = await apiClient.post(`/automation/executions/${id}/cancel`);
    return response.data;
  },

  /**
   * Повторить выполнение
   */
  retryExecution: async (id: string): Promise<ExecutionResponse> => {
    const response = await apiClient.post(`/automation/executions/${id}/retry`);
    return response.data;
  },

  /**
   * Запустить правило вручную
   */
  runRule: async (id: string, context?: Record<string, unknown>): Promise<ExecutionResponse> => {
    const response = await apiClient.post(`/automation/rules/${id}/run`, { context });
    return response.data;
  },

  /**
   * Получить статистику по правилам
   */
  getStats: async (): Promise<ApiResponse<any>> => {
    const response = await apiClient.get('/automation/stats');
    return response.data;
  },

  /**
   * Проверить условия правила
   */
  checkConditions: async (ruleId: string): Promise<ApiResponse<any>> => {
    const response = await apiClient.post(`/automation/rules/${ruleId}/check`);
    return response.data;
  },

  /**
   * Выполнить действие правила
   */
  executeAction: async (ruleId: string, actionId: string): Promise<ApiResponse<any>> => {
    const response = await apiClient.post(`/automation/rules/${ruleId}/actions/${actionId}/execute`);
    return response.data;
  },

  /**
   * Получить доступные условия
   */
  getAvailableConditions: async (): Promise<ApiResponse<AutomationCondition[]>> => {
    const response = await apiClient.get('/automation/conditions');
    return response.data;
  },

  /**
   * Получить доступные действия
   */
  getAvailableActions: async (): Promise<ApiResponse<AutomationAction[]>> => {
    const response = await apiClient.get('/automation/actions');
    return response.data;
  },

  /**
   * Валидировать правило
   */
  validateRule: async (data: CreateRuleRequest): Promise<ApiResponse<any>> => {
    const response = await apiClient.post('/automation/rules/validate', data);
    return response.data;
  },

  /**
   * Тестировать правило
   */
  testRule: async (data: CreateRuleRequest): Promise<ApiResponse<any>> => {
    const response = await apiClient.post('/automation/rules/test', data);
    return response.data;
  },

  /**
   * Клонировать правило
   */
  cloneRule: async (id: string, data: CreateRuleRequest): Promise<CreateRuleResponse> => {
    const response = await apiClient.post(`/automation/rules/${id}/clone`, data);
    return response.data;
  },

  /**
   * Получить доступные типы правил
   */
  getRuleTypes: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/automation/rule-types');
    return response.data;
  },

  /**
   * Получить доступные триггеры
   */
  getTriggers: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/automation/triggers');
    return response.data;
  },

  /**
   * Получить доступные операторы условий
   */
  getConditionOperators: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/automation/condition-operators');
    return response.data;
  },

  /**
   * Получить доступные типы действий
   */
  getActionTypes: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/automation/action-types');
    return response.data;
  },

  /**
   * Получить шаблоны правил
   */
  getRuleTemplates: async (): Promise<ApiResponse<Array<{
    id: string;
    name: string;
    description: string;
    type: string;
    template: CreateRuleRequest;
  }>>> => {
    const response = await apiClient.get('/automation/rule-templates');
    return response.data;
  },

  /**
   * Создать правило из шаблона
   */
  createRuleFromTemplate: async (templateId: string, customizations?: Partial<CreateRuleRequest>): Promise<RuleResponse> => {
    const response = await apiClient.post(`/automation/rule-templates/${templateId}/create`, { customizations });
    return response.data;
  },

  /**
   * Экспорт правил автоматизации
   */
  exportRules: async (format: 'json' | 'yaml' = 'json', ruleIds?: string[]): Promise<Blob> => {
    const response = await apiClient.get('/automation/rules/export', {
      params: { format, ruleIds },
      responseType: 'blob'
    });
    return response.data;
  },

  /**
   * Импорт правил автоматизации
   */
  importRules: async (file: File, options?: {
    overwrite?: boolean;
    activateImported?: boolean;
  }): Promise<ApiResponse<{
    imported: number;
    updated: number;
    errors: string[];
  }>> => {
    const formData = new FormData();
    formData.append('file', file);
    if (options) {
      formData.append('options', JSON.stringify(options));
    }
    
    const response = await apiClient.post('/automation/rules/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};

export default automationService; 