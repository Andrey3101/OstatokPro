import { MarketplaceIntegration } from '@prisma/client';
import { decryptSecret } from '../utils/crypto';
import { MarketplaceApiError, MarketplaceClient } from './types';
import { WildberriesClient } from './wildberries';
import { OzonClient } from './ozon';
import { YandexMarketClient } from './yandexMarket';

export * from './types';

/** Создаёт клиент маркетплейса по сохранённой интеграции (секреты расшифровываются в памяти). */
export function createMarketplaceClient(integration: MarketplaceIntegration): MarketplaceClient {
  const apiKey = decryptSecret(integration.apiKey);
  if (!apiKey) throw new MarketplaceApiError('Не указан API-ключ', integration.type);
  const clientId = decryptSecret(integration.apiSecret);
  const creds = {
    apiKey,
    ...(clientId ? { clientId } : {}),
    ...(integration.campaignId ? { campaignId: integration.campaignId } : {}),
    ...(integration.businessId ? { businessId: integration.businessId } : {}),
    ...(integration.warehouseId ? { warehouseId: integration.warehouseId } : {}),
  };
  switch (integration.type) {
    case 'WILDBERRIES':
      return new WildberriesClient(creds);
    case 'OZON':
      return new OzonClient(creds);
    case 'YANDEX_MARKET':
      return new YandexMarketClient(creds);
    default:
      throw new MarketplaceApiError(`Неподдерживаемый маркетплейс: ${String(integration.type)}`, integration.type);
  }
}
