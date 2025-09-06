import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Создаем дефолтную компанию
  const defaultCompany = await (prisma.company as any).upsert({
    where: { id: 'default-company-id' },
    update: {},
    create: {
      id: 'default-company-id',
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
  const testCompany = await (prisma.company as any).upsert({
    where: { id: 'test-company-id' },
    update: {},
    create: {
      id: 'test-company-id',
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
  const adminUser = await (prisma.user as any).upsert({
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
  const regularUser = await (prisma.user as any).upsert({
    where: { email: 'user@ostatokpro.com' },
    update: {},
    create: {
      email: 'user@ostatokpro.com',
      password: hashedPassword,
      firstName: 'Пользователь',
      lastName: 'Тестовый',
      role: 'EMPLOYEE',
      status: 'ACTIVE',
      subscription: 'FREE',
      companyId: defaultCompany.id
    }
  });

  console.log('✅ Regular user created:', regularUser.email);

  // Создаем пользователя в тестовой компании
  const testUser = await (prisma.user as any).upsert({
    where: { email: 'test@ostatokpro.com' },
    update: {},
    create: {
      email: 'test@ostatokpro.com',
      password: hashedPassword,
      firstName: 'Тестовый',
      lastName: 'Пользователь',
      role: 'EMPLOYEE',
      status: 'ACTIVE',
      subscription: 'FREE',
      companyId: testCompany.id
    }
  });

  console.log('✅ Test user created:', testUser.email);

  // Создаем тестовые товары для дефолтной компании
  const products = await Promise.all([
    (prisma.product as any).upsert({
      where: { 
        id: 'prod-001-id'
      },
      update: {},
      create: {
        id: 'prod-001-id',
        name: 'Тестовый продукт 1',
        sku: 'PROD001',
        description: 'Описание тестового продукта 1',
        costPrice: 800.00,
        barcode: '1234567890123',
        userId: adminUser.id,
      }
    }),
    (prisma.product as any).upsert({
      where: { 
        id: 'prod-002-id'
      },
      update: {},
      create: {
        id: 'prod-002-id',
        name: 'Тестовый продукт 2',
        sku: 'PROD002',
        description: 'Описание тестового продукта 2',
        costPrice: 300.00,
        barcode: '1234567890124',
        userId: adminUser.id,
      }
    })
  ]);

  console.log('✅ Test products created:', products.length);

  // Создаем тестовые товары для тестовой компании
  const testProducts = await Promise.all([
    (prisma.product as any).upsert({
      where: { 
        id: 'test-prod-001-id'
      },
      update: {},
      create: {
        id: 'test-prod-001-id',
        name: 'Товар тестовой компании 1',
        sku: 'TEST001',
        description: 'Описание товара тестовой компании 1',
        costPrice: 150.00,
        barcode: '9876543210987',
        userId: testUser.id,
      }
    })
  ]);

  console.log('✅ Test company products created:', testProducts.length);

  // Склады временно отключены - модель warehouse не существует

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