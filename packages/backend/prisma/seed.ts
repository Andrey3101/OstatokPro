import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Создаем дефолтную компанию
  const defaultCompany = await prisma.company.upsert({
    where: { name: 'Default Company' },
    update: {},
    create: {
      name: 'Default Company',
      status: 'ACTIVE',
      email: 'default@company.com',
      timezone: 'Europe/Moscow',
      currency: 'RUB',
      language: 'ru',
      maxUsers: 5,
      maxProducts: 1000,
      maxWarehouses: 3,
      storageLimitGb: 10,
      tags: []
    }
  });

  console.log('✅ Default company created:', defaultCompany.name);

  // Создаем тестовую компанию
  const testCompany = await prisma.company.upsert({
    where: { name: 'Test Company' },
    update: {},
    create: {
      name: 'Test Company',
      status: 'ACTIVE',
      email: 'test@company.com',
      timezone: 'Europe/Moscow',
      currency: 'RUB',
      language: 'ru',
      maxUsers: 10,
      maxProducts: 2000,
      maxWarehouses: 5,
      storageLimitGb: 20,
      tags: ['test', 'demo']
    }
  });

  console.log('✅ Test company created:', testCompany.name);

  // Хешируем пароль для тестовых пользователей
  const hashedPassword = await bcrypt.hash('password123', 12);

  // Создаем админа в дефолтной компании
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@ostatokpro.com' },
    update: {},
    create: {
      email: 'admin@ostatokpro.com',
      password: hashedPassword,
      firstName: 'Администратор',
      lastName: 'Системы',
      role: 'ADMIN',
      status: 'ACTIVE',
      subscription: 'FREE',
      companyId: defaultCompany.id
    }
  });

  console.log('✅ Admin user created:', adminUser.email);

  // Создаем обычного пользователя в дефолтной компании
  const regularUser = await prisma.user.upsert({
    where: { email: 'user@ostatokpro.com' },
    update: {},
    create: {
      email: 'user@ostatokpro.com',
      password: hashedPassword,
      firstName: 'Пользователь',
      lastName: 'Тестовый',
      role: 'USER',
      status: 'ACTIVE',
      subscription: 'FREE',
      companyId: defaultCompany.id
    }
  });

  console.log('✅ Regular user created:', regularUser.email);

  // Создаем пользователя в тестовой компании
  const testUser = await prisma.user.upsert({
    where: { email: 'test@ostatokpro.com' },
    update: {},
    create: {
      email: 'test@ostatokpro.com',
      password: hashedPassword,
      firstName: 'Тестовый',
      lastName: 'Пользователь',
      role: 'USER',
      status: 'ACTIVE',
      subscription: 'FREE',
      companyId: testCompany.id
    }
  });

  console.log('✅ Test user created:', testUser.email);

  // Создаем тестовые товары для дефолтной компании
  const products = await Promise.all([
    prisma.product.upsert({
      where: { 
        companyId_sku: {
          companyId: defaultCompany.id,
          sku: 'PROD001'
        }
      },
      update: {},
      create: {
        name: 'Тестовый продукт 1',
        sku: 'PROD001',
        description: 'Описание тестового продукта 1',
        category: 'Электроника',
        brand: 'TestBrand',
        price: 1000.00,
        costPrice: 800.00,
        quantity: 50,
        minQuantity: 5,
        maxQuantity: 100,
        unit: 'шт',
        weight: 0.5,
        dimensions: '10x5x2',
        barcode: '1234567890123',
        tags: ['электроника', 'тест'],
        status: 'ACTIVE',
        userId: adminUser.id,
        companyId: defaultCompany.id
      }
    }),
    prisma.product.upsert({
      where: { 
        companyId_sku: {
          companyId: defaultCompany.id,
          sku: 'PROD002'
        }
      },
      update: {},
      create: {
        name: 'Тестовый продукт 2',
        sku: 'PROD002',
        description: 'Описание тестового продукта 2',
        category: 'Одежда',
        brand: 'TestBrand',
        price: 500.00,
        costPrice: 300.00,
        quantity: 25,
        minQuantity: 3,
        maxQuantity: 50,
        unit: 'шт',
        weight: 0.2,
        dimensions: '5x3x1',
        barcode: '1234567890124',
        tags: ['одежда', 'тест'],
        status: 'ACTIVE',
        userId: adminUser.id,
        companyId: defaultCompany.id
      }
    })
  ]);

  console.log('✅ Test products created:', products.length);

  // Создаем тестовые товары для тестовой компании
  const testProducts = await Promise.all([
    prisma.product.upsert({
      where: { 
        companyId_sku: {
          companyId: testCompany.id,
          sku: 'TEST001'
        }
      },
      update: {},
      create: {
        name: 'Товар тестовой компании 1',
        sku: 'TEST001',
        description: 'Описание товара тестовой компании 1',
        category: 'Книги',
        brand: 'TestPublishing',
        price: 200.00,
        costPrice: 150.00,
        quantity: 30,
        minQuantity: 2,
        maxQuantity: 60,
        unit: 'шт',
        weight: 0.3,
        dimensions: '8x6x1',
        barcode: '9876543210987',
        tags: ['книги', 'тест'],
        status: 'ACTIVE',
        userId: testUser.id,
        companyId: testCompany.id
      }
    })
  ]);

  console.log('✅ Test company products created:', testProducts.length);

  // Создаем тестовые склады
  const warehouses = await Promise.all([
    prisma.warehouse.upsert({
      where: { 
        companyId_name: {
          companyId: defaultCompany.id,
          name: 'Основной склад'
        }
      },
      update: {},
      create: {
        name: 'Основной склад',
        description: 'Основной склад компании',
        address: 'г. Москва, ул. Тестовая, д. 1',
        phone: '+7 (495) 123-45-67',
        email: 'warehouse@company.com',
        manager: 'Иван Иванов',
        capacity: 1000,
        usedCapacity: 200,
        status: 'ACTIVE',
        tags: ['основной'],
        userId: adminUser.id,
        companyId: defaultCompany.id
      }
    }),
    prisma.warehouse.upsert({
      where: { 
        companyId_name: {
          companyId: testCompany.id,
          name: 'Тестовый склад'
        }
      },
      update: {},
      create: {
        name: 'Тестовый склад',
        description: 'Тестовый склад компании',
        address: 'г. Санкт-Петербург, ул. Тестовая, д. 2',
        phone: '+7 (812) 987-65-43',
        email: 'test-warehouse@company.com',
        manager: 'Петр Петров',
        capacity: 500,
        usedCapacity: 100,
        status: 'ACTIVE',
        tags: ['тестовый'],
        userId: testUser.id,
        companyId: testCompany.id
      }
    })
  ]);

  console.log('✅ Test warehouses created:', warehouses.length);

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Test credentials:');
  console.log('Admin (Default Company): admin@ostatokpro.com / password123');
  console.log('User (Default Company): user@ostatokpro.com / password123');
  console.log('User (Test Company): test@ostatokpro.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 