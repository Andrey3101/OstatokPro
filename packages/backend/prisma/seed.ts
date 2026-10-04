/**
 * Демо-данные для локальной разработки: компания, администратор и несколько товаров.
 * Пароль берётся из SEED_ADMIN_PASSWORD (по умолчанию генерируется и печатается в консоль).
 * Не запускайте в продакшене.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  if (process.env['NODE_ENV'] === 'production') throw new Error('Seed запрещён в production');

  const email = process.env['SEED_ADMIN_EMAIL'] ?? 'admin@ostatokpro.local';
  const password = process.env['SEED_ADMIN_PASSWORD'] ?? crypto.randomBytes(9).toString('base64url');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Пользователь ${email} уже существует — пропускаю`);
    return;
  }

  const company = await prisma.company.create({ data: { name: 'Демо-компания', taxRegime: 'USN_INCOME', vatRate: 0 } });
  const user = await prisma.user.create({
    data: { email, password: await bcrypt.hash(password, 12), name: 'Администратор', role: 'ADMIN', companyId: company.id },
  });

  const demo = [
    { sku: 'TSHIRT-BLK-M', name: 'Футболка чёрная, M', barcode: '4600000000015', costPrice: 350, sellingPrice: 1290, marketplaceCommission: 19, qty: 40 },
    { sku: 'MUG-WHT-300', name: 'Кружка белая 300 мл', barcode: '4600000000022', costPrice: 120, sellingPrice: 590, marketplaceCommission: 17, qty: 120 },
    { sku: 'CASE-IP15-CLR', name: 'Чехол прозрачный iPhone 15', barcode: '4600000000039', costPrice: 60, sellingPrice: 490, marketplaceCommission: 21, qty: 3 },
  ];
  for (const d of demo) {
    const p = await prisma.product.create({
      data: {
        userId: user.id,
        sku: d.sku,
        name: d.name,
        barcode: d.barcode,
        costPrice: d.costPrice,
        sellingPrice: d.sellingPrice,
        marketplaceCommission: d.marketplaceCommission,
        packagingCost: 25,
        shippingCost: 80,
        inventory: { create: { userId: user.id, quantity: d.qty, availableQuantity: d.qty, minQuantity: 5 } },
      },
    });
    await prisma.stockMovement.create({ data: { userId: user.id, productId: p.id, delta: d.qty, reason: 'INVENTORY', source: 'MANUAL', quantityAfter: d.qty } });
  }

  console.log('✅ Демо-данные созданы');
  console.log(`   Вход: ${email} / ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
