import { Request, Response } from 'express';
import { OzonApiService } from '../services/ozonApiService';
import { logger } from '../utils/logger';

export const ozonController = {
  // Тестирование подключения к Ozon
  testConnection: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Client ID и API Key обязательны',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const isConnected = await ozonApi.testConnection();

      if (isConnected) {
        return res.status(200).json({
          success: true,
          data: {
            connected: true,
            message: 'Подключение к Ozon API успешно'
          }
        });
      } else {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Не удалось подключиться к Ozon API',
            code: 'CONNECTION_FAILED'
          }
        });
      }
    } catch (error) {
      logger.error('Ozon connection test error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при тестировании подключения',
          code: 'CONNECTION_TEST_ERROR'
        }
      });
    }
  },

  // Получение списка товаров
  getProducts: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { limit = 1000, last_id } = req.query;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const products = await ozonApi.getProducts(Number(limit), last_id as string);

      return res.status(200).json({
        success: true,
        data: {
          products,
          count: products.length
        }
      });
    } catch (error) {
      logger.error('Get Ozon products error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении товаров',
          code: 'GET_PRODUCTS_ERROR'
        }
      });
    }
  },

  // Получение информации о товаре
  getProductInfo: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { productId } = req.params;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const product = await ozonApi.getProductInfo(Number(productId));

      if (!product) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Товар не найден',
            code: 'PRODUCT_NOT_FOUND'
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: { product }
      });
    } catch (error) {
      logger.error('Get Ozon product info error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении информации о товаре',
          code: 'GET_PRODUCT_INFO_ERROR'
        }
      });
    }
  },

  // Загрузка товаров
  importProducts: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { products } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!products || !Array.isArray(products) || products.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список товаров обязателен',
            code: 'MISSING_PRODUCTS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const result = await ozonApi.importProducts(products);

      return res.status(200).json({
        success: true,
        data: {
          taskId: result.task_id,
          message: 'Товары отправлены на модерацию'
        }
      });
    } catch (error) {
      logger.error('Import Ozon products error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при загрузке товаров',
          code: 'IMPORT_PRODUCTS_ERROR'
        }
      });
    }
  },

  // Получение статуса загрузки товаров
  getImportInfo: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { taskId } = req.params;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const importInfo = await ozonApi.getImportInfo(Number(taskId));

      return res.status(200).json({
        success: true,
        data: { importInfo }
      });
    } catch (error) {
      logger.error('Get Ozon import info error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статуса загрузки',
          code: 'GET_IMPORT_INFO_ERROR'
        }
      });
    }
  },

  // Обновление остатков
  updateStocks: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { stocks } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!stocks || !Array.isArray(stocks) || stocks.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список остатков обязателен',
            code: 'MISSING_STOCKS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const result = await ozonApi.updateStocks(stocks);

      return res.status(200).json({
        success: true,
        data: {
          result,
          message: 'Остатки обновлены'
        }
      });
    } catch (error) {
      logger.error('Update Ozon stocks error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении остатков',
          code: 'UPDATE_STOCKS_ERROR'
        }
      });
    }
  },

  // Получение списка складов
  getWarehouses: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const warehouses = await ozonApi.getWarehouses();

      return res.status(200).json({
        success: true,
        data: {
          warehouses,
          count: warehouses.length
        }
      });
    } catch (error) {
      logger.error('Get Ozon warehouses error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении списка складов',
          code: 'GET_WAREHOUSES_ERROR'
        }
      });
    }
  },

  // Получение списка отправлений FBS
  getFbsPostings: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { since, to, status } = req.query;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const postings = await ozonApi.getFbsPostings({
        since: since as string,
        to: to as string,
        status: status as string
      });

      return res.status(200).json({
        success: true,
        data: {
          postings,
          count: postings.length
        }
      });
    } catch (error) {
      logger.error('Get Ozon FBS postings error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении отправлений',
          code: 'GET_FBS_POSTINGS_ERROR'
        }
      });
    }
  },

  // Получение информации об отправлении
  getPostingInfo: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { postingNumber } = req.params;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!postingNumber) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Posting number обязателен',
            code: 'MISSING_POSTING_NUMBER'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const posting = await ozonApi.getPostingInfo(postingNumber);

      if (!posting) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Отправление не найдено',
            code: 'POSTING_NOT_FOUND'
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: { posting }
      });
    } catch (error) {
      logger.error('Get Ozon posting info error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении информации об отправлении',
          code: 'GET_POSTING_INFO_ERROR'
        }
      });
    }
  },

  // Изменение статуса отправления
  updatePostingStatus: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { postingNumber } = req.params;
      const { status, trackingNumber } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!postingNumber) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Posting number обязателен',
            code: 'MISSING_POSTING_NUMBER'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      let result = false;

      switch (status) {
        case 'delivering':
          result = await ozonApi.setPostingDelivering(postingNumber);
          break;
        case 'last-mile':
          result = await ozonApi.setPostingLastMile(postingNumber);
          break;
        case 'delivered':
          result = await ozonApi.setPostingDelivered(postingNumber);
          break;
        default:
          return res.status(400).json({
            success: false,
            error: {
              message: 'Неподдерживаемый статус',
              code: 'INVALID_STATUS'
            }
          });
      }

      // Если есть трек-номер, устанавливаем его
      if (trackingNumber && result) {
        await ozonApi.setTrackingNumber(postingNumber, trackingNumber);
      }

      return res.status(200).json({
        success: true,
        data: {
          updated: result,
          message: `Статус отправления ${postingNumber} обновлен на ${status}`
        }
      });
    } catch (error) {
      logger.error('Update Ozon posting status error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении статуса отправления',
          code: 'UPDATE_POSTING_STATUS_ERROR'
        }
      });
    }
  },

  // Получение категорий
  getCategories: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const categories = await ozonApi.getCategories();

      return res.status(200).json({
        success: true,
        data: {
          categories,
          count: categories.length
        }
      });
    } catch (error) {
      logger.error('Get Ozon categories error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении категорий',
          code: 'GET_CATEGORIES_ERROR'
        }
      });
    }
  },

  // Получение атрибутов категории
  getCategoryAttributes: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { categoryId } = req.params;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const attributes = await ozonApi.getCategoryAttributes(Number(categoryId));

      return res.status(200).json({
        success: true,
        data: {
          attributes,
          count: attributes.length
        }
      });
    } catch (error) {
      logger.error('Get Ozon category attributes error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении атрибутов категории',
          code: 'GET_CATEGORY_ATTRIBUTES_ERROR'
        }
      });
    }
  },

  // Создание товара по SKU
  importProductsBySku: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { products } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!products || !Array.isArray(products) || products.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список товаров обязателен',
            code: 'MISSING_PRODUCTS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const result = await ozonApi.importProductsBySku(products);

      return res.status(200).json({
        success: true,
        data: {
          taskId: result.task_id,
          unmatchedSkuList: result.unmatched_sku_list,
          message: 'Товары по SKU отправлены на создание'
        }
      });
    } catch (error) {
      logger.error('Import Ozon products by SKU error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании товаров по SKU',
          code: 'IMPORT_PRODUCTS_BY_SKU_ERROR'
        }
      });
    }
  },

  // Обновление характеристик товара
  updateProductAttributes: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { products } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!products || !Array.isArray(products) || products.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список товаров с характеристиками обязателен',
            code: 'MISSING_PRODUCTS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const result = await ozonApi.updateProductAttributes(products);

      return res.status(200).json({
        success: true,
        data: {
          taskId: result.task_id,
          message: 'Характеристики товаров отправлены на обновление'
        }
      });
    } catch (error) {
      logger.error('Update Ozon product attributes error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении характеристик товаров',
          code: 'UPDATE_PRODUCT_ATTRIBUTES_ERROR'
        }
      });
    }
  },

  // Привязка штрихкода к товару
  addBarcode: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { barcodes } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!barcodes || !Array.isArray(barcodes) || barcodes.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список штрихкодов обязателен',
            code: 'MISSING_BARCODES'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const errors = await ozonApi.addBarcode(barcodes);

      return res.status(200).json({
        success: true,
        data: {
          errors,
          message: errors.length === 0 ? 'Штрихкоды успешно привязаны' : 'Некоторые штрихкоды не удалось привязать'
        }
      });
    } catch (error) {
      logger.error('Add Ozon barcode error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при привязке штрихкодов',
          code: 'ADD_BARCODE_ERROR'
        }
      });
    }
  },

  // Создание штрихкода для товара
  generateBarcode: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;
      const { productIds } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Список ID товаров обязателен',
            code: 'MISSING_PRODUCT_IDS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const errors = await ozonApi.generateBarcode(productIds);

      return res.status(200).json({
        success: true,
        data: {
          errors,
          message: errors.length === 0 ? 'Штрихкоды успешно созданы' : 'Некоторые штрихкоды не удалось создать'
        }
      });
    } catch (error) {
      logger.error('Generate Ozon barcode error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании штрихкодов',
          code: 'GENERATE_BARCODE_ERROR'
        }
      });
    }
  },

  // Получение лимитов на создание/обновление товаров
  getProductLimits: async (req: Request, res: Response) => {
    try {
      const { clientId, apiKey } = req.body;

      if (!clientId || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ozon credentials не найдены',
            code: 'MISSING_CREDENTIALS'
          }
        });
      }

      const ozonApi = new OzonApiService({ clientId, apiKey });
      const limits = await ozonApi.getProductLimits();

      return res.status(200).json({
        success: true,
        data: {
          limits,
          message: 'Лимиты товаров получены'
        }
      });
    } catch (error) {
      logger.error('Get Ozon product limits error:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении лимитов товаров',
          code: 'GET_PRODUCT_LIMITS_ERROR'
        }
      });
    }
  }
};
