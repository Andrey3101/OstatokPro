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



  // Склады временно отключены - модель warehouse не существует

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Default credentials:');
  console.log('Admin: admin@ostatokpro.com / password123');
  console.log('User: user@ostatokpro.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 