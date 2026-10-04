import { apiClient, ApiResponse } from './apiClient';

export type MarketplaceType = 'WILDBERRIES' | 'OZON' | 'YANDEX_MARKET';

export interface Integration {
  id: string;
  name: string;
  type: MarketplaceType;
  status: 'ACTIVE' | 'INACTIVE' | 'ERROR';
  apiKey: string | null;
  clientId: string | null;
  campaignId: string | null;
  businessId: string | null;
  warehouseId: string | null;
  stockWeight: number;
  apiKeyExpiresAt: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  linkedProducts?: number;
}

export interface IntegrationInput {
  name: string;
  type: MarketplaceType;
  apiKey: string;
  clientId?: string;
  campaignId?: string;
  businessId?: string;
  warehouseId?: string;
  stockWeight?: number;
}

export interface SyncReport {
  integrationId: string;
  marketplace: string;
  productsLinked: number;
  productsCreated: number;
  ordersImported: number;
  stockMovements: number;
  stocksPushed: number;
  errors: string[];
}

export interface WarehouseGroup {
  integrationId: string;
  integrationName: string;
  marketplace: MarketplaceType;
  selectedWarehouseId: string | null;
  warehouses: Array<{ id: string; name: string }>;
  error?: string;
}

export const marketplaceService = {
  async list(): Promise<Integration[]> {
    const { data } = await apiClient.get<ApiResponse<Integration[]>>('/marketplace');
    return data.data;
  },
  async create(input: IntegrationInput): Promise<Integration> {
    const { data } = await apiClient.post<ApiResponse<Integration>>('/marketplace', input);
    return data.data;
  },
  async update(id: string, input: Partial<IntegrationInput> & { status?: 'ACTIVE' | 'INACTIVE' }): Promise<Integration> {
    const { data } = await apiClient.put<ApiResponse<Integration>>(`/marketplace/${id}`, input);
    return data.data;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/marketplace/${id}`);
  },
  async test(id: string): Promise<{ ok: boolean; account?: string; warehouses: Array<{ id: string; name: string }> }> {
    const { data } = await apiClient.post(`/marketplace/${id}/test`);
    return data.data;
  },
  async sync(id: string): Promise<SyncReport> {
    const { data } = await apiClient.post<ApiResponse<SyncReport>>(`/marketplace/${id}/sync`, undefined, { timeout: 300_000 });
    return data.data;
  },
  async syncAll(): Promise<SyncReport[]> {
    const { data } = await apiClient.post<ApiResponse<SyncReport[]>>('/marketplace/sync-all', undefined, { timeout: 600_000 });
    return data.data;
  },
  async warehouses(): Promise<WarehouseGroup[]> {
    const { data } = await apiClient.get<ApiResponse<WarehouseGroup[]>>('/warehouses');
    return data.data;
  },
};
