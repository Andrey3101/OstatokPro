import apiClient from "./apiClient";
import {
  Label,
  LabelTemplate,
  Printer,
  PrintJob,
  CreateLabelRequest,
  UpdateLabelRequest,
  CreateTemplateRequest,
  UpdateTemplateRequest,
  CreatePrinterRequest,
  UpdatePrinterRequest,
  PrintLabelRequest,
  LabelFilter,
  ApiResponse
} from "@ostatokpro/shared";

// Response types using shared ApiResponse
export type LabelsResponse = ApiResponse<Label[]>;
export type LabelResponse = ApiResponse<Label>;
export type TemplatesResponse = ApiResponse<LabelTemplate[]>;
export type TemplateResponse = ApiResponse<LabelTemplate>;
export type PrintersResponse = ApiResponse<Printer[]>;
export type PrinterResponse = ApiResponse<Printer>;
export type PrintJobsResponse = ApiResponse<PrintJob[]>;
export type PrintJobResponse = ApiResponse<PrintJob>;

// Scan session types
export interface ScanSession {
  id: string;
  status: "active" | "completed" | "cancelled";
  createdAt: string;
  completedAt?: string;
  scannedItems: string[];
}

export interface ScanSessionResponse extends ApiResponse<ScanSession> {}

export interface BarcodeScanResult {
  barcode: string;
  product?: any;
  success: boolean;
  message?: string;
}

export interface BarcodeScanResponse extends ApiResponse<BarcodeScanResult> {}

export const labelService = {
  // Labels
  async getLabels(filters?: LabelFilter): Promise<LabelsResponse> {
    const response = await apiClient.get("/labels", { params: filters });
    return response.data;
  },

  async getLabel(id: string): Promise<LabelResponse> {
    const response = await apiClient.get(`/labels/${id}`);
    return response.data;
  },

  async createLabel(data: CreateLabelRequest): Promise<LabelResponse> {
    const response = await apiClient.post("/labels", data);
    return response.data;
  },

  async updateLabel(id: string, data: UpdateLabelRequest): Promise<LabelResponse> {
    const response = await apiClient.put(`/labels/${id}`, data);
    return response.data;
  },

  async deleteLabel(id: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.delete(`/labels/${id}`);
    return response.data;
  },

  // Templates
  async getTemplates(): Promise<TemplatesResponse> {
    const response = await apiClient.get("/labels/templates");
    return response.data;
  },

  async getTemplate(id: string): Promise<TemplateResponse> {
    const response = await apiClient.get(`/labels/templates/${id}`);
    return response.data;
  },

  async createTemplate(data: CreateTemplateRequest): Promise<TemplateResponse> {
    const response = await apiClient.post("/labels/templates", data);
    return response.data;
  },

  async updateTemplate(id: string, data: UpdateTemplateRequest): Promise<TemplateResponse> {
    const response = await apiClient.put(`/labels/templates/${id}`, data);
    return response.data;
  },

  async deleteTemplate(id: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.delete(`/labels/templates/${id}`);
    return response.data;
  },

  // Printers
  async getPrinters(): Promise<PrintersResponse> {
    const response = await apiClient.get("/labels/printers");
    return response.data;
  },

  async getPrinter(id: string): Promise<PrinterResponse> {
    const response = await apiClient.get(`/labels/printers/${id}`);
    return response.data;
  },

  async createPrinter(data: CreatePrinterRequest): Promise<PrinterResponse> {
    const response = await apiClient.post("/labels/printers", data);
    return response.data;
  },

  async updatePrinter(id: string, data: UpdatePrinterRequest): Promise<PrinterResponse> {
    const response = await apiClient.put(`/labels/printers/${id}`, data);
    return response.data;
  },

  async deletePrinter(id: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.delete(`/labels/printers/${id}`);
    return response.data;
  },

  // Print Jobs
  async getPrintJobs(): Promise<PrintJobsResponse> {
    const response = await apiClient.get("/labels/print-jobs");
    return response.data;
  },

  async getPrintJob(id: string): Promise<PrintJobResponse> {
    const response = await apiClient.get(`/labels/print-jobs/${id}`);
    return response.data;
  },

  async printLabel(data: PrintLabelRequest): Promise<PrintJobResponse> {
    const response = await apiClient.post("/labels/print", data);
    return response.data;
  },

  // Scan Session methods
  async createScanSession(): Promise<ScanSessionResponse> {
    const response = await apiClient.post("/labels/scan-session");
    return response.data;
  },

  async processBarcode(barcode: string): Promise<BarcodeScanResponse> {
    const response = await apiClient.post("/labels/process-barcode", { barcode });
    return response.data;
  },

  async completeScanSession(sessionId: string): Promise<ScanSessionResponse> {
    const response = await apiClient.post(`/labels/scan-session/${sessionId}/complete`);
    return response.data;
  },

  // Export methods
  async exportLabelData(type: "labels" | "templates" | "printers"): Promise<Blob> {
    const response = await apiClient.get(`/labels/export/${type}`, {
      responseType: "blob"
    });
    return response.data;
  },

  async importLabelData(type: "labels" | "templates" | "printers", file: File): Promise<ApiResponse<{ message: string }>> {
    const formData = new FormData();
    formData.append("file", file);
    
    const response = await apiClient.post(`/labels/import/${type}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return response.data;
  },

  // Печать этикетки для товара
  async printProductLabel(data: {
    productId: string;
    templateId?: string;
    quantity?: number;
  }): Promise<PrintJobResponse> {
    const response = await apiClient.post<PrintJobResponse>('/labels/print-product', data);
    return response.data;
  }
};
