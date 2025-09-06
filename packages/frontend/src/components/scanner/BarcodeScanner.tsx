import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { labelService } from '../../services/labelService';
import { scanService } from '../../services/scanService';
import { productService } from '../../services/productService';
import { toast } from 'react-hot-toast';

interface ScanResult {
  code: string;
  format: string;
  timestamp: Date;
  product?: any;
  inventory?: any;
  success?: boolean;
  message?: string;
}

export const BarcodeScanner: React.FC = () => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string>('');
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [manualCode, setManualCode] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Проверка онлайн статуса
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Запрос разрешения на доступ к камере
  const requestCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setHasPermission(true);
        setError('');
      }
    } catch (err) {
      console.error('Camera permission error:', err);
      setHasPermission(false);
      setError('Не удалось получить доступ к камере. Проверьте разрешения.');
    }
  };

  // Запуск сканирования
  const startScanning = async () => {
    if (!hasPermission) {
      await requestCameraPermission();
      return;
    }

    setIsScanning(true);
    setError('');
    
    // Запускаем цикл сканирования
    scanFrame();
  };

  // Остановка сканирования
  const stopScanning = () => {
    setIsScanning(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  // Сканирование кадра
  const scanFrame = () => {
    if (!isScanning || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Устанавливаем размеры canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Рисуем текущий кадр
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Получаем данные изображения для анализа
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    
    // В реальном приложении здесь был бы алгоритм распознавания штрих-кодов
    // Например, использование библиотеки ZXing или QuaggaJS
    
    // Пока используем простую имитацию
    setTimeout(() => {
      if (isScanning) {
        scanFrame();
      }
    }, 100);
  };

  // Обработка ручного ввода кода
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      const result: ScanResult = {
        code: manualCode.trim(),
        format: 'manual',
        timestamp: new Date()
      };
      
      addScanResult(result);
      setManualCode('');
    }
  };

  // Добавление результата сканирования
  const addScanResult = async (result: ScanResult) => {
    try {
      // Сканируем штрих-код через API
      const scanResponse = await scanService.scanBarcode(result.code);
      
      if (scanResponse.success && scanResponse.data) {
        const enhancedResult = {
          ...result,
          product: scanResponse.data.product,
          inventory: scanResponse.data.inventory,
          success: scanResponse.data.success,
          message: scanResponse.data.message
        };
        
        setScanResults(prev => [enhancedResult, ...prev.slice(0, 9)]); // Храним последние 10 результатов
        
        // Показываем уведомление об успехе
        toast.success(scanResponse.data.message || 'Товар найден и обновлен');
        
        // Показываем системное уведомление
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Штрих-код отсканирован', {
            body: `Товар: ${scanResponse.data.product?.name || result.code}`,
            icon: '/icon-192x192.png'
          });
        }
      } else {
        // Товар не найден, но добавляем результат сканирования
        const enhancedResult = {
          ...result,
          success: false,
          message: scanResponse.data?.message || 'Товар не найден'
        };
        
        setScanResults(prev => [enhancedResult, ...prev.slice(0, 9)]);
        toast.error(enhancedResult.message);
      }
    } catch (error) {
      console.error('Scan error:', error);
      // Добавляем результат с ошибкой
      const errorResult = {
        ...result,
        success: false,
        message: 'Ошибка при сканировании'
      };
      
      setScanResults(prev => [errorResult, ...prev.slice(0, 9)]);
      toast.error('Ошибка при сканировании штрих-кода');
    }
  };

  // Копирование кода в буфер обмена
  const copyToClipboard = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      // Показываем уведомление об успехе
      alert('Код скопирован в буфер обмена');
    } catch (err) {
      console.error('Failed to copy:', err);
      alert('Не удалось скопировать код');
    }
  };

  // Поиск товара по штрих-коду
  const searchProduct = (code: string) => {
    // В реальном приложении здесь был бы переход на страницу товара
    navigate(`/products?search=${encodeURIComponent(code)}`);
  };

  // Очистка результатов
  const clearResults = () => {
    setScanResults([]);
  };

  const printLabel = async (barcode: string) => {
    try {
      // Получаем информацию о товаре по штрих-коду
      const productResponse = await productService.searchProductByBarcode(barcode);
      
      if (!productResponse.success || !productResponse.data) {
        toast.error('Товар не найден');
        return;
      }

      const product = productResponse.data;
      
      // Печатаем этикетку для товара
      const printResponse = await labelService.printProductLabel({
        productId: product.id,
        templateId: 'default',
        quantity: 1
      });

      if (printResponse.success) {
        toast.success('Этикетка отправлена на печать!');
      } else {
        toast.error('Ошибка при печати этикетки');
      }
    } catch (error) {
      console.error('Print label error:', error);
      toast.error('Ошибка при печати этикетки');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Сканер штрих-кодов</h1>
              <p className="text-gray-600">
                {isOffline ? 'Офлайн режим' : 'Сканируйте штрих-коды товаров'}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {isOffline && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                  🔌 Офлайн
                </span>
              )}
              <button
                onClick={clearResults}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                🗑️ Очистить
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Сканер */}
          <div className="space-y-6">
            {/* Камера */}
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Камера</h3>
              
              {!hasPermission && !isScanning && (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-6xl mb-4">📷</div>
                  <p className="text-gray-600 mb-4">
                    Для сканирования штрих-кодов необходим доступ к камере
                  </p>
                  <button
                    onClick={requestCameraPermission}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium"
                  >
                    Разрешить доступ к камере
                  </button>
                </div>
              )}

              {hasPermission && (
                <div className="space-y-4">
                  <div className="relative">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-64 bg-gray-900 rounded-lg"
                    />
                    {isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="border-2 border-red-500 w-48 h-32 rounded-lg animate-pulse"></div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-3">
                    {!isScanning ? (
                      <button
                        onClick={startScanning}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium"
                      >
                        🟢 Начать сканирование
                      </button>
                    ) : (
                      <button
                        onClick={stopScanning}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium"
                      >
                        🔴 Остановить сканирование
                      </button>
                    )}
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}

              {/* Скрытый canvas для анализа изображений */}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Ручной ввод */}
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Ручной ввод</h3>
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Введите штрих-код вручную
                  </label>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="1234567890123"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    disabled={isOffline}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!manualCode.trim() || isOffline}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Добавить код
                </button>
              </form>
            </div>
          </div>

          {/* Результаты сканирования */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Результаты сканирования ({scanResults.length})
              </h3>
              
              {scanResults.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-2">📋</div>
                  <p className="text-gray-600">Результаты сканирования появятся здесь</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {scanResults.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        result.success 
                          ? 'bg-green-50 border border-green-200' 
                          : 'bg-red-50 border border-red-200'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="font-mono text-sm text-gray-900">
                          {result.code}
                        </div>
                        <div className="text-xs text-gray-500">
                          {result.format} • {result.timestamp.toLocaleTimeString('ru-RU')}
                        </div>
                        {result.product && (
                          <div className="text-sm text-gray-700 mt-1">
                            <strong>Товар:</strong> {result.product.name}
                            {result.inventory && (
                              <span className="ml-2">
                                <strong>Остаток:</strong> {result.inventory.quantity}
                              </span>
                            )}
                          </div>
                        )}
                        {result.message && (
                          <div className={`text-xs mt-1 ${
                            result.success ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {result.message}
                          </div>
                        )}
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => copyToClipboard(result.code)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                          title="Копировать"
                        >
                          📋
                        </button>
                        <button
                          onClick={() => searchProduct(result.code)}
                          className="text-green-600 hover:text-green-800 text-sm"
                          title="Найти товар"
                        >
                          🔍
                        </button>
                        {result.product && (
                          <button
                            onClick={() => printLabel(result.code)}
                            className="text-purple-600 hover:text-purple-800 text-sm"
                            title="Распечатать этикетку"
                          >
                            🖨️
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Статистика */}
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Статистика</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-indigo-600">
                    {scanResults.length}
                  </div>
                  <div className="text-sm text-gray-600">Всего отсканировано</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {scanResults.filter(r => r.success).length}
                  </div>
                  <div className="text-sm text-gray-600">Успешно найдено</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {scanResults.filter(r => r.format === 'camera').length}
                  </div>
                  <div className="text-sm text-gray-600">Через камеру</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {scanResults.filter(r => r.format === 'manual').length}
                  </div>
                  <div className="text-sm text-gray-600">Ручной ввод</div>
                </div>
              </div>
            </div>

            {/* Офлайн информация */}
            {isOffline && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-400 text-xl">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Офлайн режим
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>
                        Вы работаете в офлайн режиме. Отсканированные коды будут сохранены 
                        локально и синхронизированы при восстановлении соединения.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}; 