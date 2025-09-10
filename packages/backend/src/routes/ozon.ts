import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Тестовый endpoint без аутентификации
router.get('/test', (_req, res) => {
  try {
    res.json({
      success: true,
      message: 'Ozon API routes are working',
      timestamp: new Date().toISOString(),
      availableEndpoints: [
        'POST /api/ozon/test-connection',
        'POST /api/ozon/product-limits',
        'POST /api/ozon/products',
        'POST /api/ozon/products/import',
        'POST /api/ozon/products/import-by-sku',
        'POST /api/ozon/products/update-attributes',
        'POST /api/ozon/stocks',
        'POST /api/ozon/warehouses',
        'POST /api/ozon/barcodes/add',
        'POST /api/ozon/barcodes/generate'
      ]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

// Применяем аутентификацию к остальным маршрутам
router.use(authMiddleware.authenticate);

// Импортируем контроллер после middleware
import { ozonController } from '../controllers/ozonController';

// Тестирование подключения к Ozon
router.post('/test-connection', ozonController.testConnection);

// Получение лимитов на создание/обновление товаров
router.post('/product-limits', ozonController.getProductLimits);

// === ТОВАРЫ ===

// Получение списка товаров
router.post('/products', ozonController.getProducts);

// Получение информации о товаре
router.get('/products/:productId', ozonController.getProductInfo);

// Создание или обновление товаров (v3/product/import)
router.post('/products/import', ozonController.importProducts);

// Создание товара по SKU
router.post('/products/import-by-sku', ozonController.importProductsBySku);

// Обновление характеристик товара
router.post('/products/update-attributes', ozonController.updateProductAttributes);

// Получение статуса загрузки товаров
router.get('/products/import/:taskId', ozonController.getImportInfo);

// === ОСТАТКИ ===

// Обновление остатков товаров
router.post('/stocks', ozonController.updateStocks);

// === СКЛАДЫ ===

// Получение списка складов
router.post('/warehouses', ozonController.getWarehouses);

// === ОТПРАВЛЕНИЯ ===

// Получение списка отправлений FBS
router.post('/postings', ozonController.getFbsPostings);

// Получение информации об отправлении
router.get('/postings/:postingNumber', ozonController.getPostingInfo);

// Изменение статуса отправления
router.put('/postings/:postingNumber/status', ozonController.updatePostingStatus);

// === КАТЕГОРИИ ===

// Получение категорий товаров
router.post('/categories', ozonController.getCategories);

// Получение атрибутов категории
router.get('/categories/:categoryId/attributes', ozonController.getCategoryAttributes);

// === ШТРИХКОДЫ ===

// Привязка штрихкода к товару
router.post('/barcodes/add', ozonController.addBarcode);

// Создание штрихкода для товара
router.post('/barcodes/generate', ozonController.generateBarcode);

export default router;
