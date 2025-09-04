
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useAuthStore } from '../stores/authStore';
import { LoginScreen } from './LoginScreen';

const { width, height } = Dimensions.get('window');

// Интерфейсы для типизации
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

export const ScanningScreen: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedItems, setScannedItems] = useState<ScanOperation[]>([]);
  const [currentSession, setCurrentSession] = useState<ScanSession | null>(null);
  const { isAuthenticated, user } = useAuthStore();
  
  // Моковые данные для демонстрации
  const mockUser = {
    id: 'user_1',
    defaultWarehouseId: 'warehouse_1',
  };

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  const startScanning = async () => {
    try {
      const session: ScanSession = {
        id: `session_${Date.now()}`,
        type: 'INVENTORY',
        status: 'ACTIVE',
        warehouseId: mockUser.defaultWarehouseId,
        notes: 'Инвентаризация через мобильное приложение',
        startedAt: new Date().toISOString(),
      };
      
      setCurrentSession(session);
      setIsScanning(true);
      Alert.alert('Сессия начата', 'Начинайте сканирование товаров');
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось создать сессию сканирования');
    }
  };

  const stopScanning = async () => {
    if (!currentSession) return;
    
    try {
      // Обновляем статус сессии
      setCurrentSession(prev => prev ? { ...prev, status: 'COMPLETED' } : null);
      setIsScanning(false);
      Alert.alert('Сессия завершена', `Отсканировано ${scannedItems.length} товаров`);
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось завершить сессию');
    }
  };

  const simulateBarcodeScan = () => {
    if (!isScanning || !currentSession) return;
    
    // Симулируем сканирование штрих-кода
    const mockBarcode = `BARCODE_${Date.now()}`;
    
    try {
      // Создаем операцию сканирования
      const operation: ScanOperation = {
        id: `op_${Date.now()}`,
        sessionId: currentSession.id,
        type: 'INVENTORY',
        barcode: mockBarcode,
        quantity: 1,
        notes: 'Сканировано через мобильное приложение',
        timestamp: new Date().toISOString(),
      };
      
      // Добавляем в список отсканированных
      setScannedItems(prev => [...prev, operation]);
      
      // Показываем уведомление
      Alert.alert('Товар отсканирован', `Штрихкод: ${mockBarcode}`);
      
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось добавить операцию сканирования');
    }
  };

  const renderScanningInterface = () => (
    <View style={styles.scanningContainer}>
      {/* Заглушка для камеры */}
      <View style={styles.cameraPlaceholder}>
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>Симуляция сканирования</Text>
          <Text style={styles.scanSubtext}>Нажмите кнопку для имитации сканирования</Text>
        </View>
      </View>
      
      <View style={styles.controls}>
        <TouchableOpacity style={styles.scanButton} onPress={simulateBarcodeScan}>
          <Text style={styles.buttonText}>Сканировать</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.stopButton} onPress={stopScanning}>
          <Text style={styles.buttonText}>Завершить</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderScannedItems = () => (
    <ScrollView style={styles.itemsContainer}>
      <Text style={styles.sectionTitle}>Отсканированные товары</Text>
      {scannedItems.map((item, index) => (
        <View key={index} style={styles.itemCard}>
          <Text style={styles.itemBarcode}>{item.barcode}</Text>
          <Text style={styles.itemQuantity}>Количество: {item.quantity}</Text>
          <Text style={styles.itemTime}>
            {new Date(item.timestamp).toLocaleTimeString()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );

  const renderStartInterface = () => (
    <View style={styles.startContainer}>
      <View style={styles.iconPlaceholder}>
        <Text style={styles.iconText}>📱</Text>
      </View>
      <Text style={styles.title}>Сканирование товаров</Text>
      <Text style={styles.subtitle}>
        Начните сессию сканирования для проведения инвентаризации
      </Text>
      
      <TouchableOpacity style={styles.startButton} onPress={startScanning}>
        <Text style={styles.buttonText}>Начать сканирование</Text>
      </TouchableOpacity>
      
      {scannedItems.length > 0 && (
        <TouchableOpacity style={styles.historyButton}>
          <Text style={styles.historyButtonText}>История сканирования</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {isScanning ? (
        <>
          {renderScanningInterface()}
          {renderScannedItems()}
        </>
      ) : (
        renderStartInterface()
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  startContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  iconPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginTop: 20,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  startButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  historyButton: {
    paddingVertical: 10,
  },
  historyButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  scanningContainer: {
    flex: 1,
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: '#2C3E50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  scanText: {
    color: 'white',
    fontSize: 18,
    marginTop: 20,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  scanSubtext: {
    color: 'white',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 20,
  },
  scanButton: {
    backgroundColor: '#28A745',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  stopButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  itemsContainer: {
    maxHeight: height * 0.4,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 15,
  },
  itemCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  itemBarcode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 5,
  },
  itemQuantity: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  itemTime: {
    fontSize: 12,
    color: '#999',
  },
}); 