import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { errorHandler } from './errorHandler';

// Схемы валидации для разных эндпоинтов
export const validationSchemas = {
  // Аутентификация
  auth: {
    login: Joi.object({
      email: Joi.string().email().required().messages({
        'string.email': 'Email должен быть валидным',
        'any.required': 'Email обязателен'
      }),
      password: Joi.string().min(6).required().messages({
        'string.min': 'Пароль должен содержать минимум 6 символов',
        'any.required': 'Пароль обязателен'
      })
    }),

    register: Joi.object({
      email: Joi.string().email().required().messages({
        'string.email': 'Email должен быть валидным',
        'any.required': 'Email обязателен'
      }),
      password: Joi.string().min(6).required().messages({
        'string.min': 'Пароль должен содержать минимум 6 символов',
        'any.required': 'Пароль обязателен'
      }),
      firstName: Joi.string().min(2).max(50).required().messages({
        'string.min': 'Имя должно содержать минимум 2 символа',
        'string.max': 'Имя не должно превышать 50 символов',
        'any.required': 'Имя обязательно'
      }),
      lastName: Joi.string().min(2).max(50).required().messages({
        'string.min': 'Фамилия должна содержать минимум 2 символа',
        'string.max': 'Фамилия не должна превышать 50 символов',
        'any.required': 'Фамилия обязательна'
      })
    }),

    refreshToken: Joi.object({
      refreshToken: Joi.string().required().messages({
        'any.required': 'Refresh token обязателен'
      })
    }),

    changePassword: Joi.object({
      currentPassword: Joi.string().required().messages({
        'any.required': 'Текущий пароль обязателен'
      }),
      newPassword: Joi.string().min(6).required().messages({
        'string.min': 'Новый пароль должен содержать минимум 6 символов',
        'any.required': 'Новый пароль обязателен'
      })
    }),

    updateProfile: Joi.object({
      firstName: Joi.string().min(2).max(50).optional().messages({
        'string.min': 'Имя должно содержать минимум 2 символа',
        'string.max': 'Имя не должно превышать 50 символов'
      }),
      lastName: Joi.string().min(2).max(50).optional().messages({
        'string.min': 'Фамилия должна содержать минимум 2 символа',
        'string.max': 'Фамилия не должна превышать 50 символов'
      }),
      email: Joi.string().email().optional().messages({
        'string.email': 'Email должен быть валидным'
      })
    })
  },

  // Заказы
  orders: {
    create: Joi.object({
      marketplaceOrderId: Joi.string().required().messages({
        'any.required': 'ID заказа обязателен'
      }),
      marketplaceId: Joi.string().required().messages({
        'any.required': 'ID маркетплейса обязателен'
      }),
      customerInfo: Joi.object({
        name: Joi.string().required().messages({
          'any.required': 'Имя клиента обязательно'
        }),
        phone: Joi.string().optional(),
        email: Joi.string().email().optional().messages({
          'string.email': 'Email должен быть валидным'
        })
      }).required().messages({
        'any.required': 'Информация о клиенте обязательна'
      }),
      items: Joi.array().items(
        Joi.object({
          productId: Joi.string().required().messages({
            'any.required': 'ID продукта обязателен'
          }),
          productName: Joi.string().required().messages({
            'any.required': 'Название продукта обязательно'
          }),
          quantity: Joi.number().integer().min(1).required().messages({
            'number.base': 'Количество должно быть числом',
            'number.integer': 'Количество должно быть целым числом',
            'number.min': 'Количество должно быть больше 0',
            'any.required': 'Количество обязательно'
          }),
          price: Joi.number().min(0).required().messages({
            'number.base': 'Цена должна быть числом',
            'number.min': 'Цена не может быть отрицательной',
            'any.required': 'Цена обязательна'
          }),
          sku: Joi.string().optional()
        })
      ).min(1).required().messages({
        'array.min': 'Заказ должен содержать хотя бы один товар',
        'any.required': 'Товары обязательны'
      }),
      totalAmount: Joi.number().min(0).required().messages({
        'number.base': 'Общая сумма должна быть числом',
        'number.min': 'Общая сумма не может быть отрицательной',
        'any.required': 'Общая сумма обязательна'
      })
    }),

    update: Joi.object({
      status: Joi.string().valid('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned').optional().messages({
        'any.only': 'Неверный статус заказа'
      }),
      customerInfo: Joi.object({
        name: Joi.string().optional(),
        phone: Joi.string().optional(),
        email: Joi.string().email().optional().messages({
          'string.email': 'Email должен быть валидным'
        })
      }).optional(),
      totalAmount: Joi.number().min(0).optional().messages({
        'number.base': 'Общая сумма должна быть числом',
        'number.min': 'Общая сумма не может быть отрицательной'
      })
    }),

    bulkDelete: Joi.object({
      orderIds: Joi.array().items(Joi.string()).min(1).required().messages({
        'array.min': 'Должен быть выбран хотя бы один заказ',
        'any.required': 'Список ID заказов обязателен'
      })
    })
  },

  // Уведомления
  notifications: {
    create: Joi.object({
      type: Joi.string().valid('info', 'warning', 'error', 'success').required().messages({
        'any.only': 'Неверный тип уведомления',
        'any.required': 'Тип уведомления обязателен'
      }),
      title: Joi.string().min(1).max(200).required().messages({
        'string.min': 'Заголовок не может быть пустым',
        'string.max': 'Заголовок не должен превышать 200 символов',
        'any.required': 'Заголовок обязателен'
      }),
      message: Joi.string().min(1).max(1000).required().messages({
        'string.min': 'Сообщение не может быть пустым',
        'string.max': 'Сообщение не должно превышать 1000 символов',
        'any.required': 'Сообщение обязательно'
      }),
      metadata: Joi.object().optional()
    })
  },

  // Склады
  warehouses: {
    create: Joi.object({
      name: Joi.string().min(2).max(100).required().messages({
        'string.min': 'Название должно содержать минимум 2 символа',
        'string.max': 'Название не должно превышать 100 символов',
        'any.required': 'Название обязательно'
      }),
      description: Joi.string().max(500).optional().messages({
        'string.max': 'Описание не должно превышать 500 символов'
      }),
      type: Joi.string().required().messages({
        'any.required': 'Тип склада обязателен'
      }),
      address: Joi.string().max(200).optional().messages({
        'string.max': 'Адрес не должен превышать 200 символов'
      }),
      city: Joi.string().max(100).optional().messages({
        'string.max': 'Город не должен превышать 100 символов'
      }),
      country: Joi.string().max(100).optional().messages({
        'string.max': 'Страна не должна превышать 100 символов'
      }),
      capacity: Joi.number().min(0).optional().messages({
        'number.base': 'Емкость должна быть числом',
        'number.min': 'Емкость не может быть отрицательной'
      })
    }),

    update: Joi.object({
      name: Joi.string().min(2).max(100).optional().messages({
        'string.min': 'Название должно содержать минимум 2 символа',
        'string.max': 'Название не должно превышать 100 символов'
      }),
      description: Joi.string().max(500).optional().messages({
        'string.max': 'Описание не должно превышать 500 символов'
      }),
      type: Joi.string().optional(),
      address: Joi.string().max(200).optional().messages({
        'string.max': 'Адрес не должен превышать 200 символов'
      }),
      city: Joi.string().max(100).optional().messages({
        'string.max': 'Город не должен превышать 100 символов'
      }),
      country: Joi.string().max(100).optional().messages({
        'string.max': 'Страна не должна превышать 100 символов'
      }),
      capacity: Joi.number().min(0).optional().messages({
        'number.base': 'Емкость должна быть числом',
        'number.min': 'Емкость не может быть отрицательной'
      }),
      isActive: Joi.boolean().optional()
    })
  }
};

// Middleware для валидации
export const validateRequest = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorResponse = errorHandler.validationError({
        message: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          value: detail.context?.value
        }))
      });

      res.status(errorResponse.statusCode).json({
        success: errorResponse.success,
        error: errorResponse.error
      });
      return;
    }

    // Заменяем валидированные данные
    req[property] = value;
    next();
  };
};

// Экспорт готовых middleware для валидации
export const validationMiddleware = {
  // Аутентификация
  validateLogin: validateRequest(validationSchemas.auth.login),
  validateRegister: validateRequest(validationSchemas.auth.register),
  validateRefreshToken: validateRequest(validationSchemas.auth.refreshToken),
  validateChangePassword: validateRequest(validationSchemas.auth.changePassword),
  validateUpdateProfile: validateRequest(validationSchemas.auth.updateProfile),

  // Заказы
  validateCreateOrder: validateRequest(validationSchemas.orders.create),
  validateUpdateOrder: validateRequest(validationSchemas.orders.update),
  validateBulkDeleteOrders: validateRequest(validationSchemas.orders.bulkDelete),

  // Уведомления
  validateCreateNotification: validateRequest(validationSchemas.notifications.create),

  // Склады
  validateCreateWarehouse: validateRequest(validationSchemas.warehouses.create),
  validateUpdateWarehouse: validateRequest(validationSchemas.warehouses.update)
};

export default validationMiddleware; 