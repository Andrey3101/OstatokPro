import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
// import { Inventory } from '@ostatokpro/shared'; // Удаляем неиспользуемый импорт

export async function inventoryCommand(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) {
      await ctx.reply('❌ Ошибка: не удалось определить пользователя');
      return;
    }

    // Обновляем активность пользователя
    await UserService.updateUserActivity(telegramId);

    // Проверяем аутентификацию
    const isAuthenticated = await UserService.isUserAuthenticated(telegramId);
    if (!isAuthenticated) {
      await ctx.reply('🔐 Для доступа к инвентарю необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const sku = args[0];
      await showProductInventory(ctx, sku);
    } else {
      await showInventoryOverview(ctx);
    }
    
  } catch (error) {
    logger.error('Error in inventory command:', error);
    await ctx.reply('❌ Произошла ошибка при получении инвентаря.');
  }
}

async function showInventoryOverview(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getInventory({ limit: 50 });
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные об остатках');
      return;
    }

    const inventory = response.data;
    const totalProducts = inventory.length;
    const lowStock = inventory.filter(item => item.availableQuantity <= 10).length;
    const mediumStock = inventory.filter(item => item.availableQuantity > 10 && item.availableQuantity <= 50).length;
    const goodStock = inventory.filter(item => item.availableQuantity > 50).length;

    const overviewMessage = `
📊 Обзор остатков:

🔄 Обновлено: ${new Date().toLocaleString('ru-RU')}

📦 Всего товаров: ${totalProducts}
🔴 Низкий остаток (≤10): ${lowStock}
🟡 Средний остаток (11-50): ${mediumStock}
🟢 Достаточно (>50): ${goodStock}

${lowStock > 0 ? `⚠️ Внимание: ${lowStock} товаров с низким остатком!` : ''}

💡 Для просмотра конкретного товара отправьте: /inventory [SKU]
    `;
    
    await ctx.reply(overviewMessage.trim());
  } catch (error) {
    logger.error('Error showing inventory overview:', error);
    await ctx.reply('❌ Ошибка при загрузке обзора остатков');
  }
}

async function showProductInventory(ctx: Context, sku: string): Promise<void> {
  try {
    // Сначала получаем товар по SKU
    const productResponse = await apiService.getProductBySku(sku);
    
    if (!productResponse.success || !productResponse.data) {
      await ctx.reply(`❌ Товар с SKU "${sku}" не найден`);
      return;
    }

    const product = productResponse.data;
    
    // Получаем остатки для товара
    const inventoryResponse = await apiService.getProductInventory(product.id);
    
    let inventoryInfo = '📊 Остатки:\n• Товар не найден на складах';
    let totalQuantity = 0;
    let totalReserved = 0;
    let totalAvailable = 0;

    if (inventoryResponse.success && inventoryResponse.data && inventoryResponse.data.length > 0) {
      const inventory = inventoryResponse.data;
      totalQuantity = inventory.reduce((sum, item) => sum + item.quantity, 0);
      totalReserved = inventory.reduce((sum, item) => sum + item.reservedQuantity, 0);
      totalAvailable = inventory.reduce((sum, item) => sum + item.availableQuantity, 0);

      inventoryInfo = `📊 Остатки:\n• Всего: ${totalQuantity} шт.\n• Доступно: ${totalAvailable} шт.\n• Зарезервировано: ${totalReserved} шт.`;
    }

    const productMessage = `
🔍 Товар: ${product.name}
📋 SKU: ${product.sku}
💰 Цена: ${product.price}

${inventoryInfo}

📈 Информация:
• Категория: ${product.category || 'Не указана'}
• Бренд: ${product.brand || 'Не указан'}
• Создан: ${new Date(product.createdAt).toLocaleDateString('ru-RU')}

${totalAvailable <= 10 ? '⚠️ Внимание: низкий остаток!' : ''}
    `;
    
    await ctx.reply(productMessage.trim());
  } catch (error) {
    logger.error('Error showing product inventory:', error);
    await ctx.reply(`❌ Ошибка при получении информации о товаре ${sku}`);
  }
} 