import { body, param, query } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

// Базовые валидаторы
export const commonValidators = {
  // Валидация ID параметров
  validateId: [
    param('id')
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('ID должен быть строкой от 1 до 100 символов')
      .matches(/^[a-zA-Z0-9-_]+$/)
      .withMessage('ID может содержать только буквы, цифры, дефисы и подчеркивания')
  ],

  // Валидация пагинации
  validatePagination: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Номер страницы должен быть положительным целым числом'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Лимит должен быть от 1 до 100'),
    query('sortBy')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('Поле сортировки должно быть строкой от 1 до 50 символов'),
    query('sortOrder')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('Порядок сортировки должен быть "asc" или "desc"')
  ],

  // Валидация поиска
  validateSearch: [
    query('search')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Поисковый запрос должен быть строкой от 1 до 200 символов')
  ],

  // Валидация дат
  validateDateRange: [
    query('dateFrom')
      .optional()
      .isISO8601()
      .withMessage('Дата начала должна быть в формате ISO 8601'),
    query('dateTo')
      .optional()
      .isISO8601()
      .withMessage('Дата окончания должна быть в формате ISO 8601')
  ]
};

// Валидаторы для аутентификации
export const authValidators = {
  login: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Введите корректный email адрес'),
    body('password')
      .isLength({ min: 6, max: 100 })
      .withMessage('Пароль должен содержать от 6 до 100 символов')
  ],

  register: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Введите корректный email адрес'),
    body('password')
      .isLength({ min: 8, max: 100 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Пароль должен содержать минимум одну строчную букву, одну заглавную букву и одну цифру'),
    body('firstName')
      .isLength({ min: 2, max: 50 })
      .trim()
      .withMessage('Имя должно содержать от 2 до 50 символов'),
    body('lastName')
      .isLength({ min: 2, max: 50 })
      .trim()
      .withMessage('Фамилия должна содержать от 2 до 50 символов')
  ],

  changePassword: [
    body('currentPassword')
      .isLength({ min: 6, max: 100 })
      .withMessage('Текущий пароль должен содержать от 6 до 100 символов'),
    body('newPassword')
      .isLength({ min: 8, max: 100 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Новый пароль должен содержать минимум одну строчную букву, одну заглавную букву и одну цифру')
  ]
};

// Валидаторы для товаров
export const productValidators = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название товара должно содержать от 2 до 100 символов'),
    body('sku')
      .isLength({ min: 1, max: 50 })
      .matches(/^[A-Z0-9-_]+$/)
      .withMessage('SKU может содержать только заглавные буквы, цифры, дефисы и подчеркивания'),
    body('price')
      .isFloat({ min: 0 })
      .withMessage('Цена должна быть положительным числом'),
    body('description')
      .optional()
      .isLength({ max: 1000 })
      .withMessage('Описание не должно превышать 1000 символов'),
    body('barcode')
      .optional()
      .isLength({ min: 8, max: 20 })
      .withMessage('Штрих-код должен содержать от 8 до 20 символов')
  ],

  update: [
    param('id').isString().trim().isLength({ min: 1, max: 100 }),
    body('name')
      .optional()
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название товара должно содержать от 2 до 100 символов'),
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Цена должна быть положительным числом')
  ]
};

// Валидаторы для складов
export const warehouseValidators = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название склада должно содержать от 2 до 100 символов'),
    body('address')
      .optional()
      .isLength({ max: 200 })
      .withMessage('Адрес не должен превышать 200 символов'),
    body('city')
      .optional()
      .isLength({ max: 100 })
      .withMessage('Город не должен превышать 100 символов'),
    body('country')
      .optional()
      .isLength({ min: 2, max: 3 })
      .withMessage('Код страны должен содержать 2-3 символа'),
    body('type')
      .optional()
      .isIn(['MAIN', 'BRANCH', 'TEMPORARY', 'FULFILLMENT'])
      .withMessage('Тип склада должен быть одним из: MAIN, BRANCH, TEMPORARY, FULFILLMENT')
  ],

  update: [
    param('id').isString().trim().isLength({ min: 1, max: 100 }),
    body('name')
      .optional()
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название склада должно содержать от 2 до 100 символов')
  ]
};

// Валидаторы для локаций
export const locationValidators = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название локации должно содержать от 2 до 100 символов'),
    body('type')
      .isIn(['ZONE', 'AISLE', 'RACK', 'SHELF', 'BIN', 'PALLET'])
      .withMessage('Тип локации должен быть одним из: ZONE, AISLE, RACK, SHELF, BIN, PALLET'),
    body('warehouseId')
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('ID склада обязателен'),
    body('capacity')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Вместимость должна быть положительным целым числом')
  ]
};

// Валидаторы для сессий сканирования
export const scanValidators = {
  createSession: [
    body('type')
      .isIn(['INVENTORY', 'RECEIVING', 'SHIPPING', 'TRANSFER'])
      .withMessage('Тип сессии должен быть одним из: INVENTORY, RECEIVING, SHIPPING, TRANSFER'),
    body('warehouseId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('ID склада должен быть строкой от 1 до 100 символов'),
    body('notes')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Заметки не должны превышать 500 символов')
  ],

  createOperation: [
    body('productId')
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('ID товара обязателен'),
    body('operationType')
      .isIn(['RECEIVE', 'SHIP', 'MOVE', 'INVENTORY', 'ADJUSTMENT'])
      .withMessage('Тип операции должен быть одним из: RECEIVE, SHIP, MOVE, INVENTORY, ADJUSTMENT'),
    body('quantity')
      .isInt({ min: 1 })
      .withMessage('Количество должно быть положительным целым числом'),
    body('fromLocationId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 }),
    body('toLocationId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
  ]
};

// Валидаторы для логистики
export const logisticsValidators = {
  createProvider: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название провайдера должно содержать от 2 до 100 символов'),
    body('type')
      .isIn(['COURIER', 'PICKUP', 'POST', 'EXPRESS', 'FULFILLMENT'])
      .withMessage('Тип провайдера должен быть одним из: COURIER, PICKUP, POST, EXPRESS, FULFILLMENT'),
    body('apiKey')
      .optional()
      .isLength({ max: 200 })
      .withMessage('API ключ не должен превышать 200 символов')
  ],

  createShipment: [
    body('orderId')
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('ID заказа обязателен'),
    body('providerId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 }),
    body('trackingNumber')
      .optional()
      .isLength({ max: 100 })
      .withMessage('Номер отслеживания не должен превышать 100 символов'),
    body('cost')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Стоимость должна быть положительным числом')
  ]
};

// Валидаторы для автоматизации
export const automationValidators = {
  createRule: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .trim()
      .withMessage('Название правила должно содержать от 2 до 100 символов'),
    body('type')
      .isIn(['LOW_STOCK', 'REORDER', 'PROFIT_ALERT', 'SHIPMENT_DEADLINE', 'INVENTORY_CHECK', 'CUSTOM'])
      .withMessage('Тип правила должен быть одним из: LOW_STOCK, REORDER, PROFIT_ALERT, SHIPMENT_DEADLINE, INVENTORY_CHECK, CUSTOM'),
    body('conditions')
      .isObject()
      .withMessage('Условия должны быть объектом'),
    body('actions')
      .isObject()
      .withMessage('Действия должны быть объектом'),
    body('priority')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Приоритет должен быть от 1 до 10')
  ]
};

// Валидаторы для клиентов
export const customerValidators = {
  create: [
    body('firstName')
      .isLength({ min: 2, max: 50 })
      .trim()
      .withMessage('Имя должно содержать от 2 до 50 символов'),
    body('lastName')
      .isLength({ min: 2, max: 50 })
      .trim()
      .withMessage('Фамилия должна содержать от 2 до 50 символов'),
    body('email')
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage('Введите корректный email адрес'),
    body('phone')
      .optional()
      .matches(/^\+?[\d\s\-\(\)]+$/)
      .withMessage('Введите корректный номер телефона')
  ]
};

// Валидаторы для заказов
export const orderValidators = {
  create: [
    body('orderNumber')
      .isLength({ min: 1, max: 50 })
      .trim()
      .withMessage('Номер заказа обязателен'),
    body('totalAmount')
      .isFloat({ min: 0 })
      .withMessage('Общая сумма должна быть положительным числом'),
    body('shippingCost')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Стоимость доставки должна быть положительным числом'),
    body('customerId')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
  ]
};

// Middleware для проверки результатов валидации
export const validateRequest = (_req: Request, res: Response, next: NextFunction) => {
  try {
    // TODO: Implement request validation
    return next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: { message: 'Validation failed' }
    });
  }
};

// Экспорт всех валидаторов
export const validationMiddleware = {
  commonValidators,
  authValidators,
  productValidators,
  warehouseValidators,
  locationValidators,
  scanValidators,
  logisticsValidators,
  automationValidators,
  customerValidators,
  orderValidators,
  validateRequest
}; 