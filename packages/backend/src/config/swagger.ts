import swaggerJsdoc from 'swagger-jsdoc';

// Опции для Swagger
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'OstatokPro API',
      version: '1.0.0',
      description: `
        # OstatokPro - API документация
        
        ## Описание
        OstatokPro - это комплексная система управления складом и продажами для маркетплейсов.
        
        ## Основные возможности
        - 🏭 **WMS (Warehouse Management System)** - управление складами и локациями
        - 📱 **Мобильное приложение** - сканирование и работа на складе
        - 📊 **Аналитика и прогнозирование** - детальная аналитика продаж
        - 🤖 **Автоматизация** - правила и уведомления
        - 🚚 **Логистика** - управление отгрузками и провайдерами
        - 🏷️ **Этикетки** - печать и управление этикетками
        - 🔗 **Интеграции** - Ozon, Wildberries, Yandex.Market
        
        ## Аутентификация
        API использует JWT токены для аутентификации. Добавьте заголовок:
        \`\`\`
        Authorization: Bearer <your-jwt-token>
        \`\`\`
        
        ## Тарифные планы
        - **FREE** - базовые функции для небольших продавцов
        - **BASIC** - расширенная функциональность
        - **PRO** - полный функционал для среднего бизнеса
        - **ENTERPRISE** - корпоративные решения
      `,
      contact: {
        name: 'OstatokPro Support',
        email: 'support@ostatokpro.com',
        url: 'https://ostatokpro.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.ostatokpro.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT токен для аутентификации'
        }
      },
      schemas: {
        // Базовые схемы
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            error: {
              type: 'object',
              properties: {
                message: {
                  type: 'string',
                  example: 'Описание ошибки'
                },
                code: {
                  type: 'string',
                  example: 'ERROR_CODE'
                },
                details: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      field: {
                        type: 'string',
                        example: 'fieldName'
                      },
                      message: {
                        type: 'string',
                        example: 'Описание ошибки поля'
                      },
                      value: {
                        type: 'string',
                        example: 'некорректное значение'
                      }
                    }
                  }
                },
                timestamp: {
                  type: 'string',
                  format: 'date-time'
                },
                path: {
                  type: 'string',
                  example: '/api/endpoint'
                }
              }
            }
          }
        },
        
        // Пользователи
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'user_123'
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            firstName: {
              type: 'string',
              example: 'Иван'
            },
            lastName: {
              type: 'string',
              example: 'Иванов'
            },
            companyName: {
              type: 'string',
              example: 'ООО "Компания"'
            },
            role: {
              type: 'string',
              enum: ['USER', 'MODERATOR', 'ADMIN'],
              example: 'USER'
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING'],
              example: 'ACTIVE'
            },
            subscription: {
              type: 'string',
              enum: ['FREE', 'BASIC', 'PRO', 'ENTERPRISE'],
              example: 'PRO'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Склады
        Warehouse: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'warehouse_123'
            },
            name: {
              type: 'string',
              example: 'Основной склад'
            },
            address: {
              type: 'string',
              example: 'ул. Примерная, 123'
            },
            city: {
              type: 'string',
              example: 'Москва'
            },
            country: {
              type: 'string',
              example: 'RU'
            },
            type: {
              type: 'string',
              enum: ['MAIN', 'BRANCH', 'TEMPORARY', 'FULFILLMENT'],
              example: 'MAIN'
            },
            isActive: {
              type: 'boolean',
              example: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Товары
        Product: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'product_123'
            },
            name: {
              type: 'string',
              example: 'Смартфон iPhone 15'
            },
            sku: {
              type: 'string',
              example: 'IPHONE-15-128'
            },
            barcode: {
              type: 'string',
              example: '1234567890123'
            },
            price: {
              type: 'number',
              example: 89990
            },
            costPrice: {
              type: 'number',
              example: 75000
            },
            description: {
              type: 'string',
              example: 'Современный смартфон с отличной камерой'
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED'],
              example: 'ACTIVE'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Остатки
        Inventory: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'inventory_123'
            },
            productId: {
              type: 'string',
              example: 'product_123'
            },
            warehouseId: {
              type: 'string',
              example: 'warehouse_123'
            },
            currentStock: {
              type: 'number',
              example: 150
            },
            minStock: {
              type: 'number',
              example: 10
            },
            maxStock: {
              type: 'number',
              example: 500
            },
            reservedStock: {
              type: 'number',
              example: 25
            },
            availableStock: {
              type: 'number',
              example: 125
            },
            lastUpdated: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Заказы
        Order: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'order_123'
            },
            orderNumber: {
              type: 'string',
              example: 'ORD-2024-001'
            },
            customerId: {
              type: 'string',
              example: 'customer_123'
            },
            marketplaceOrderId: {
              type: 'string',
              example: 'ozon_12345'
            },
            marketplaceType: {
              type: 'string',
              enum: ['OZON', 'WILDBERRIES', 'YANDEX_MARKET'],
              example: 'OZON'
            },
            status: {
              type: 'string',
              enum: ['NEW', 'CONFIRMED', 'PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'],
              example: 'NEW'
            },
            totalAmount: {
              type: 'number',
              example: 89990
            },
            shippingCost: {
              type: 'number',
              example: 500
            },
            orderDate: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Сессии сканирования
        ScanSession: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'session_123'
            },
            type: {
              type: 'string',
              enum: ['INVENTORY', 'RECEIVING', 'SHIPPING', 'TRANSFER'],
              example: 'INVENTORY'
            },
            status: {
              type: 'string',
              enum: ['ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'],
              example: 'ACTIVE'
            },
            warehouseId: {
              type: 'string',
              example: 'warehouse_123'
            },
            notes: {
              type: 'string',
              example: 'Инвентаризация основного склада'
            },
            startedAt: {
              type: 'string',
              format: 'date-time'
            },
            completedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Операции сканирования
        ScanOperation: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'operation_123'
            },
            sessionId: {
              type: 'string',
              example: 'session_123'
            },
            productId: {
              type: 'string',
              example: 'product_123'
            },
            operationType: {
              type: 'string',
              enum: ['RECEIVE', 'SHIP', 'MOVE', 'INVENTORY', 'ADJUSTMENT'],
              example: 'INVENTORY'
            },
            quantity: {
              type: 'number',
              example: 10
            },
            fromLocationId: {
              type: 'string',
              example: 'location_123'
            },
            toLocationId: {
              type: 'string',
              example: 'location_456'
            },
            notes: {
              type: 'string',
              example: 'Перемещение на полку А1'
            }
          }
        },
        
        // Логистические провайдеры
        LogisticsProvider: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'provider_123'
            },
            name: {
              type: 'string',
              example: 'СДЭК'
            },
            type: {
              type: 'string',
              enum: ['COURIER', 'PICKUP', 'POST', 'EXPRESS', 'FULFILLMENT'],
              example: 'COURIER'
            },
            isActive: {
              type: 'boolean',
              example: true
            }
          }
        },
        
        // Отгрузки
        Shipment: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'shipment_123'
            },
            orderId: {
              type: 'string',
              example: 'order_123'
            },
            providerId: {
              type: 'string',
              example: 'provider_123'
            },
            trackingNumber: {
              type: 'string',
              example: 'CDEK123456789'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'RETURNED'],
              example: 'PENDING'
            },
            cost: {
              type: 'number',
              example: 500
            },
            shippingDate: {
              type: 'string',
              format: 'date-time'
            },
            deliveryDate: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Правила автоматизации
        AutomationRule: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'rule_123'
            },
            name: {
              type: 'string',
              example: 'Уведомление о низком остатке'
            },
            type: {
              type: 'string',
              enum: ['LOW_STOCK', 'REORDER', 'PROFIT_ALERT', 'SHIPMENT_DEADLINE', 'INVENTORY_CHECK', 'CUSTOM'],
              example: 'LOW_STOCK'
            },
            conditions: {
              type: 'object',
              example: {
                minStock: 10,
                productCategory: 'electronics'
              }
            },
            actions: {
              type: 'object',
              example: {
                notification: 'email',
                message: 'Товар на исходе'
              }
            },
            isActive: {
              type: 'boolean',
              example: true
            },
            priority: {
              type: 'number',
              example: 1
            }
          }
        },
        
        // Уведомления
        Notification: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              example: 'notification_123'
            },
            type: {
              type: 'string',
              enum: ['EMAIL', 'SMS', 'TELEGRAM', 'PUSH', 'WEBHOOK', 'LOW_STOCK_ALERT', 'REORDER_REMINDER', 'SHIPMENT_DEADLINE', 'INVENTORY_DISCREPANCY', 'PROFIT_ALERT', 'WAREHOUSE_ALERT', 'SCAN_OPERATION_ALERT'],
              example: 'LOW_STOCK_ALERT'
            },
            title: {
              type: 'string',
              example: 'Низкий остаток товара'
            },
            message: {
              type: 'string',
              example: 'Товар "iPhone 15" имеет остаток менее 10 штук'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'SENT', 'FAILED', 'CANCELLED'],
              example: 'PENDING'
            },
            readAt: {
              type: 'string',
              format: 'date-time'
            },
            sentAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        
        // Пагинация
        Pagination: {
          type: 'object',
          properties: {
            page: {
              type: 'number',
              example: 1
            },
            limit: {
              type: 'number',
              example: 20
            },
            total: {
              type: 'number',
              example: 150
            },
            totalPages: {
              type: 'number',
              example: 8
            }
          }
        },
        
        // Успешный ответ
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              description: 'Данные ответа'
            },
            pagination: {
              $ref: '#/components/schemas/Pagination'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ],
    tags: [
      {
        name: 'Аутентификация',
        description: 'Эндпоинты для регистрации, входа и управления пользователями'
      },
      {
        name: 'Склады',
        description: 'Управление складами и локациями'
      },
      {
        name: 'Товары',
        description: 'Управление товарами и остатками'
      },
      {
        name: 'Заказы',
        description: 'Управление заказами и отгрузками'
      },
      {
        name: 'Сканирование',
        description: 'Сессии и операции сканирования'
      },
      {
        name: 'Логистика',
        description: 'Управление логистическими провайдерами и отгрузками'
      },
      {
        name: 'Автоматизация',
        description: 'Правила автоматизации и уведомления'
      },
      {
        name: 'Аналитика',
        description: 'Аналитические данные и прогнозирование'
      },
      {
        name: 'Этикетки',
        description: 'Управление этикетками и печатью'
      },
      {
        name: 'Маркетплейсы',
        description: 'Интеграции с маркетплейсами'
      },
      {
        name: 'Клиенты',
        description: 'Управление клиентами'
      }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/middleware/*.ts'
  ]
};

export default swaggerOptions; 