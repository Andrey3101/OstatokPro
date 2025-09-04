import { create } from 'zustand';

interface ScanSession {
  id: string;
  type: string;
  status: string;
  warehouseId?: string;
  notes?: string;
  startedAt: string;
}

interface ScanOperation {
  id: string;
  sessionId: string;
  type: string;
  barcode: string;
  quantity: number;
  notes?: string;
  timestamp: string;
}

interface ScanStore {
  // Состояние
  sessions: ScanSession[];
  currentSession: ScanSession | null;
  operations: ScanOperation[];
  
  // Действия
  createScanSession: (data: Partial<ScanSession>) => Promise<ScanSession>;
  addScanOperation: (sessionId: string, data: Partial<ScanOperation>) => Promise<ScanOperation>;
  completeScanSession: (sessionId: string) => Promise<void>;
  getSessionOperations: (sessionId: string) => ScanOperation[];
  clearCurrentSession: () => void;
}

export const useScanStore = create<ScanStore>((set, get) => ({
  // Начальное состояние
  sessions: [],
  currentSession: null,
  operations: [],
  
  // Создание сессии сканирования
  createScanSession: async (data) => {
    const session: ScanSession = {
      id: `session_${Date.now()}`,
      type: data.type || 'INVENTORY',
      status: 'ACTIVE',
      warehouseId: data.warehouseId,
      notes: data.notes,
      startedAt: new Date().toISOString(),
    };
    
    set((state) => ({
      sessions: [...state.sessions, session],
      currentSession: session,
    }));
    
    return session;
  },
  
  // Добавление операции сканирования
  addScanOperation: async (sessionId, data) => {
    const operation: ScanOperation = {
      id: `op_${Date.now()}`,
      sessionId,
      type: data.type || 'INVENTORY',
      barcode: data.barcode || '',
      quantity: data.quantity || 1,
      notes: data.notes,
      timestamp: new Date().toISOString(),
    };
    
    set((state) => ({
      operations: [...state.operations, operation],
    }));
    
    return operation;
  },
  
  // Завершение сессии сканирования
  completeScanSession: async (sessionId) => {
    set((state) => ({
      sessions: state.sessions.map(session =>
        session.id === sessionId
          ? { ...session, status: 'COMPLETED' }
          : session
      ),
      currentSession: null,
    }));
  },
  
  // Получение операций сессии
  getSessionOperations: (sessionId) => {
    const { operations } = get();
    return operations.filter(op => op.sessionId === sessionId);
  },
  
  // Очистка текущей сессии
  clearCurrentSession: () => {
    set({ currentSession: null });
  },
})); 