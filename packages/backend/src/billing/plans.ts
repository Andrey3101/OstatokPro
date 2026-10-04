/**
 * Тарифы OstatokPro. Единый источник цен и лимитов для API, фронтенда и биллинга.
 * Цены сопоставлены с рынком 2026 (Mpfinassist от 2 990 ₽, пакетная интеграция
 * МойСклад от 3 500 ₽, MPStats от 4 800 ₽ в месяц) — см. docs/MARKET.md.
 */
export type PlanId = 'BASIC' | 'PRO' | 'ENTERPRISE';

export interface Plan {
  id: PlanId;
  name: string;
  /** Цена за месяц, ₽ */
  priceMonthly: number;
  /** Цена за год, ₽ (скидка ~2 месяца) */
  priceYearly: number;
  limits: { products: number | null; integrations: number | null; users: number | null; syncIntervalMinutes: number };
  features: string[];
  popular?: boolean;
}

export const TRIAL_DAYS = 14;

export const PLANS: Record<PlanId, Plan> = {
  BASIC: {
    id: 'BASIC',
    name: 'Базовый',
    priceMonthly: 990,
    priceYearly: 9900,
    limits: { products: 1000, integrations: 2, users: 1, syncIntervalMinutes: 30 },
    features: [
      'До 1 000 товаров',
      'Два маркетплейса',
      'Единый остаток и автовыгрузка каждые 30 минут',
      'Сканирование штрихкодов и кодов маркировки',
      'Уведомления в Telegram',
    ],
  },
  PRO: {
    id: 'PRO',
    name: 'Профессиональный',
    priceMonthly: 1990,
    priceYearly: 19900,
    limits: { products: 10000, integrations: 3, users: 3, syncIntervalMinutes: 15 },
    features: [
      'До 10 000 товаров',
      'Wildberries, Ozon и Яндекс Маркет',
      'Синхронизация каждые 15 минут',
      'Юнит-экономика с налогами 2026 (НДС 22%, УСН 5/7%, НПД)',
      'Прогноз исчерпания и точка заказа',
      'AI-рекомендации (российская LLM)',
    ],
    popular: true,
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Бизнес',
    priceMonthly: 4990,
    priceYearly: 49900,
    limits: { products: null, integrations: null, users: 10, syncIntervalMinutes: 5 },
    features: [
      'Без ограничений по товарам и кабинетам',
      'Несколько кабинетов одного маркетплейса',
      'Синхронизация каждые 5 минут',
      'Экспорт и API-доступ',
      'Приоритетная поддержка',
    ],
  },
};

export const isPlanId = (v: unknown): v is PlanId => typeof v === 'string' && v in PLANS;
