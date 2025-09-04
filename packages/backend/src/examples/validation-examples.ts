import { Router, Request, Response, NextFunction } from 'express';
import { 
  validateRequest,
  sanitizeData
} from '../middleware/zodValidation';
import { 
  CreateProductSchema, 
  UpdateProductSchema, 
  CreateOrderSchema,
  PaginationSchema 
} from '../utils/validationSchemas';

// Расширяем Request для включения validatedData
interface ValidatedRequest extends Request {
  validatedData?: any;
  user?: {
    userId: string;
    companyId: string;
    email: string;
    role: string;
    iat?: number | undefined;
    exp?: number | undefined;
  };
}

const router = Router();

// Пример роута с валидацией
router.post('/products', 
  async (_req: ValidatedRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Implement product creation
      return res.status(201).json({
        success: true,
        data: { message: 'Product created' }
      });
    } catch (error) {
      return next(error);
    }
  }
);

// Пример роута с валидацией параметров
router.get('/products/:id',
  async (_req: ValidatedRequest, res: Response, next: NextFunction) => {
    try {
      // TODO: Implement product retrieval
      return res.status(200).json({
        success: true,
        data: { message: 'Product retrieved' }
      });
    } catch (error) {
      return next(error);
    }
  }
);

// Пример 2: Обновление товара с частичной валидацией
router.put('/products/:id', 
  sanitizeData,
  validateRequest(UpdateProductSchema),
  async (req: ValidatedRequest, res: Response, next: NextFunction) => {
    // Данные валидированы как частичные (все поля опциональны)
    const updateData = req.validatedData;
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'ID товара обязателен',
          code: 'MISSING_ID'
        }
      });
    }
    
    try {
      const product = await updateProduct(id, updateData);
      
      return res.json({
        success: true,
        data: product,
        message: 'Товар успешно обновлен'
      });
    } catch (error) {
      return next(error);
    }
  }
);

// Пример 3: Создание заказа с валидацией массива товаров
router.post('/orders', 
  sanitizeData,
  validateRequest(CreateOrderSchema),
  async (req: ValidatedRequest, res: Response, next: NextFunction) => {
    // Данные валидированы, включая массив товаров
    const orderData = req.validatedData;
    
    try {
      const order = await createOrder(orderData);
      
      return res.status(201).json({
        success: true,
        data: order,
        message: 'Заказ успешно создан'
      });
    } catch (error) {
      return next(error);
    }
  }
);

// Пример 4: Получение списка с пагинацией
router.get('/products', 
  validateRequest(PaginationSchema),
  async (req: ValidatedRequest, res: Response, next: NextFunction) => {
    // Параметры пагинации валидированы
    const { page, limit, sortBy, sortOrder } = req.validatedData || {};
    
    try {
      const products = await getProducts({
        page,
        limit,
        sortBy,
        sortOrder
      });
      
      res.json({
        success: true,
        data: products.items,
        pagination: {
          page,
          limit,
          total: products.total,
          totalPages: Math.ceil(products.total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Пример 5: Валидация массива товаров
router.post('/products/bulk', 
  sanitizeData,
  validateRequest(CreateProductSchema),
  async (req: ValidatedRequest, res: Response, next: NextFunction) => {
    // Массив товаров валидирован
    const productsData = req.validatedData;
    
    try {
      const products = await createProductsBulk(productsData);
      
      res.status(201).json({
        success: true,
        data: products,
        message: `${products.length} товаров успешно создано`
      });
    } catch (error) {
      next(error);
    }
  }
);

// Пример 6: Кастомная валидация с дополнительной логикой
router.post('/custom-validation', 
  sanitizeData,
  validateRequest(CreateProductSchema),
  async (req: ValidatedRequest, res: Response, next: NextFunction) => {
    try {
      const productData = req.validatedData;
      
      // Дополнительная бизнес-логика валидации
      const existingProduct = await findProductBySku(productData.sku);
      if (existingProduct) {
        return res.status(409).json({
          success: false,
          error: {
            message: 'Товар с таким SKU уже существует',
            code: 'SKU_EXISTS',
            details: {
              field: 'sku',
              value: productData.sku
            }
          }
        });
      }
      
      // Проверка лимитов компании
      if (req.user?.companyId) {
        const companyLimits = await getCompanyLimits(req.user.companyId);
        if (companyLimits.productsCount >= companyLimits.maxProducts) {
          return res.status(403).json({
            success: false,
            error: {
              message: 'Достигнут лимит товаров для компании',
              code: 'PRODUCT_LIMIT_EXCEEDED',
              details: {
                current: companyLimits.productsCount,
                max: companyLimits.maxProducts
              }
            }
          });
        }
      }
      
      // Создаем товар
      const product = await createProduct(productData);
      
      return res.status(201).json({
        success: true,
        data: product,
        message: 'Товар успешно создан'
      });
    } catch (error) {
      return next(error);
    }
  }
);

// Middleware для обработки ошибок
router.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', error);
  return res.status(500).json({
    success: false,
    error: { message: 'Internal server error' }
  });
});

// Примеры функций с валидацией
async function createProduct(data: any) {
  return { id: '1', ...data, createdAt: new Date() };
}

async function updateProduct(id: string, data: any) {
  return { id, ...data, updatedAt: new Date() };
}

async function createOrder(data: any) {
  return { id: '1', ...data, createdAt: new Date() };
}

async function getProducts(_options: any) {
  // TODO: Implement product retrieval
  return {
    items: [],
    total: 0
  };
}

async function createProductsBulk(data: any[]) {
  return data.map((item, index) => ({ id: String(index + 1), ...item }));
}

async function findProductBySku(_sku: string) {
  // TODO: Implement product search
  return null;
}

async function getCompanyLimits(_companyId: string) {
  // TODO: Implement company limits retrieval
  return {
    productsCount: 0,
    maxProducts: 1000
  };
}

export default router; 