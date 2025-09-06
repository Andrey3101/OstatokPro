import apiClient from './apiClient';
import {
  ScanResult,
  ScanSession,
  Scanner,
  CreateScanSessionRequest,
  UpdateScanSessionRequest,
  CreateScannerRequest,
  UpdateScannerRequest,
  ScanProductRequest,
  ScanFilter,
  ApiResponse
} from '@ostatokpro/shared';

// Response types using shared ApiResponse
export type ScanResultsResponse = ApiResponse<ScanResult[]>;
export type ScanResultResponse = ApiResponse<ScanResult>;
export type ScanSessionsResponse = ApiResponse<ScanSession[]>;
export type ScanSessionResponse = ApiResponse<ScanSession>;
export type ScannersResponse = ApiResponse<Scanner[]>;
export type ScannerResponse = ApiResponse<Scanner>;

export const scanService = {
  // Scan Results
  async getScanResults(filters?: ScanFilter): Promise<ScanResultsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<ScanResultsResponse>(`/scan/results?${params}`);
    return response.data;
  },

  async getScanResult(id: string): Promise<ScanResultResponse> {
    const response = await apiClient.get<ScanResultResponse>(`/scan/results/${id}`);
    return response.data;
  },

  async scanProduct(data: ScanProductRequest): Promise<ScanResultResponse> {
    const response = await apiClient.post<ScanResultResponse>('/scan/scan', data);
    return response.data;
  },

  async deleteScanResult(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/scan/results/${id}`);
    return response.data;
  },

  // Scan Sessions
  async getScanSessions(filters?: ScanFilter): Promise<ScanSessionsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<ScanSessionsResponse>(`/scan/sessions?${params}`);
    return response.data;
  },

  async getScanSession(id: string): Promise<ScanSessionResponse> {
    const response = await apiClient.get<ScanSessionResponse>(`/scan/sessions/${id}`);
    return response.data;
  },

  async createScanSession(data: CreateScanSessionRequest): Promise<ScanSessionResponse> {
    const response = await apiClient.post<ScanSessionResponse>('/scan/sessions', data);
    return response.data;
  },

  async updateScanSession(id: string, data: UpdateScanSessionRequest): Promise<ScanSessionResponse> {
    const response = await apiClient.put<ScanSessionResponse>(`/scan/sessions/${id}`, data);
    return response.data;
  },

  async deleteScanSession(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/scan/sessions/${id}`);
    return response.data;
  },

  async pauseScanSession(id: string): Promise<ScanSessionResponse> {
    const response = await apiClient.patch<ScanSessionResponse>(`/scan/sessions/${id}/pause`);
    return response.data;
  },

  async resumeScanSession(id: string): Promise<ScanSessionResponse> {
    const response = await apiClient.patch<ScanSessionResponse>(`/scan/sessions/${id}/resume`);
    return response.data;
  },

  async completeScanSession(id: string): Promise<ScanSessionResponse> {
    const response = await apiClient.patch<ScanSessionResponse>(`/scan/sessions/${id}/complete`);
    return response.data;
  },

  // Scanners
  async getScanners(filters?: ScanFilter): Promise<ScannersResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<ScannersResponse>(`/scan/scanners?${params}`);
    return response.data;
  },

  async getScanner(id: string): Promise<ScannerResponse> {
    const response = await apiClient.get<ScannerResponse>(`/scan/scanners/${id}`);
    return response.data;
  },

  async createScanner(data: CreateScannerRequest): Promise<ScannerResponse> {
    const response = await apiClient.post<ScannerResponse>('/scan/scanners', data);
    return response.data;
  },

  async updateScanner(id: string, data: UpdateScannerRequest): Promise<ScannerResponse> {
    const response = await apiClient.put<ScannerResponse>(`/scan/scanners/${id}`, data);
    return response.data;
  },

  async deleteScanner(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/scan/scanners/${id}`);
    return response.data;
  },

  async testScanner(id: string): Promise<ApiResponse<{
    isOnline: boolean;
    lastSeen: string;
    testResult: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      isOnline: boolean;
      lastSeen: string;
      testResult: string;
    }>>(`/scan/scanners/${id}/test`);
    return response.data;
  },

  // Barcode Validation
  async validateBarcode(barcode: string): Promise<ApiResponse<{
    isValid: boolean;
    type: string;
    product?: {
      id: string;
      name: string;
      sku: string;
    };
    message: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      isValid: boolean;
      type: string;
      product?: {
        id: string;
        name: string;
        sku: string;
      };
      message: string;
    }>>('/scan/validate', { barcode });
    return response.data;
  },

  // Batch Operations
  async batchScan(barcodes: string[], sessionId?: string): Promise<ApiResponse<{
    results: Array<{
      barcode: string;
      success: boolean;
      productId?: string;
      error?: string;
    }>;
    summary: {
      total: number;
      successful: number;
      failed: number;
    };
  }>> {
    const response = await apiClient.post<ApiResponse<{
      results: Array<{
        barcode: string;
        success: boolean;
        productId?: string;
        error?: string;
      }>;
      summary: {
        total: number;
        successful: number;
        failed: number;
      };
    }>>('/scan/batch', { barcodes, sessionId });
    return response.data;
  },

  // Scan Dashboard
  async getScanDashboard(): Promise<ApiResponse<{
    totalSessions: number;
    activeSessions: number;
    completedSessions: number;
    totalScans: number;
    successfulScans: number;
    errorScans: number;
    totalScanners: number;
    activeScanners: number;
    recentSessions: Array<{
      id: string;
      name: string;
      status: string;
      totalScans: number;
      successfulScans: number;
      startTime: string;
    }>;
    topScanners: Array<{
      id: string;
      name: string;
      totalScans: number;
      successRate: number;
    }>;
    scanTrend: Array<{
      date: string;
      totalScans: number;
      successfulScans: number;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      totalSessions: number;
      activeSessions: number;
      completedSessions: number;
      totalScans: number;
      successfulScans: number;
      errorScans: number;
      totalScanners: number;
      activeScanners: number;
      recentSessions: Array<{
        id: string;
        name: string;
        status: string;
        totalScans: number;
        successfulScans: number;
        startTime: string;
      }>;
      topScanners: Array<{
        id: string;
        name: string;
        totalScans: number;
        successRate: number;
      }>;
      scanTrend: Array<{
        date: string;
        totalScans: number;
        successfulScans: number;
      }>;
    }>>('/scan/dashboard');
    return response.data;
  },

  // Export Scan Data
  async exportScanData(type: 'results' | 'sessions' | 'scanners', filters: ScanFilter, format: 'csv' | 'excel' | 'pdf'): Promise<ApiResponse<{
    downloadUrl: string;
    fileName: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      downloadUrl: string;
      fileName: string;
    }>>('/scan/export', {
      type,
      filters,
      format
    });
    return response.data;
  },

  // Сканирование штрих-кода с обновлением инвентаря
  async scanBarcode(barcode: string, sessionId?: string): Promise<ApiResponse<{
    product?: any;
    inventory?: any;
    success: boolean;
    message: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      product?: any;
      inventory?: any;
      success: boolean;
      message: string;
    }>>('/scan/scan', {
      barcode,
      sessionId
    });
    return response.data;
  },

  // Печать этикетки после сканирования
  async printLabelAfterScan(productId: string, templateId?: string): Promise<ApiResponse<{
    printJob: any;
    success: boolean;
    message: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      printJob: any;
      success: boolean;
      message: string;
    }>>('/scan/print-label', {
      productId,
      templateId
    });
    return response.data;
  }
};