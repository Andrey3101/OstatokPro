import React, { useMemo, useState } from 'react';
import {
  calculateUnitEconomics,
  priceSensitivity,
  recommendPrice,
  suggestUsnVatRate,
  TaxRegime,
  UnitEconomicsInput,
  VatRate,
} from '@ostatokpro/shared';
import { useAuth } from '../contexts/AuthContext';
import { rub } from '../services/analyticsService';

/**
 * Калькулятор юнит-экономики. Расчёт выполняется тем же модулем (@ostatokpro/shared),
 * что и на сервере, поэтому цифры в калькуляторе и в отчётах совпадают.
 */
const TAX_LABEL: Record<TaxRegime, string> = {
  USN_INCOME: 'УСН «Доходы» (6%)',
  USN_INCOME_MINUS_EXPENSES: 'УСН «Доходы − расходы» (15%)',
  NPD: 'Самозанятый (НПД 4/6%)',
  OSNO: 'ОСНО (НДС 22% + прибыль 25%)',
};

type NumField = Exclude<keyof UnitEconomicsInput, 'taxRegime' | 'vatRate'>;

const FIELDS: Array<{ key: NumField; label: string; suffix: '₽' | '%' }> = [
  { key: 'price', label: 'Цена продажи', suffix: '₽' },
  { key: 'costPrice', label: 'Себестоимость (закупка)', suffix: '₽' },
  { key: 'packagingCost', label: 'Упаковка и маркировка', suffix: '₽' },
  { key: 'inboundLogisticsCost', label: 'Доставка до склада', suffix: '₽' },
  { key: 'commissionPercent', label: 'Комиссия маркетплейса', suffix: '%' },
  { key: 'marketplaceLogisticsCost', label: 'Логистика маркетплейса', suffix: '₽' },
  { key: 'storageCost', label: 'Хранение на единицу', suffix: '₽' },
  { key: 'acquiringPercent', label: 'Эквайринг', suffix: '%' },
  { key: 'advertisingPercent', label: 'Реклама (ДРР)', suffix: '%' },
  { key: 'returnRatePercent', label: 'Доля возвратов/невыкупа', suffix: '%' },
  { key: 'returnLogisticsCost', label: 'Обратная логистика', suffix: '₽' },
  { key: 'otherCosts', label: 'Прочие расходы', suffix: '₽' },
];

const EconomicsPage: React.FC = () => {
  const { user } = useAuth();
  const [input, setInput] = useState<UnitEconomicsInput>({
    price: 1500,
    costPrice: 500,
    packagingCost: 30,
    inboundLogisticsCost: 20,
    commissionPercent: 19,
    marketplaceLogisticsCost: 90,
    storageCost: 10,
    acquiringPercent: 0,
    advertisingPercent: 5,
    returnRatePercent: 10,
    returnLogisticsCost: 50,
    otherCosts: 0,
    taxRegime: (user?.company?.taxRegime as TaxRegime) ?? 'USN_INCOME',
    vatRate: (user?.company?.vatRate as VatRate) ?? 0,
  });
  const [targetMargin, setTargetMargin] = useState(20);
  const [revenue, setRevenue] = useState('');

  const result = useMemo(() => calculateUnitEconomics(input), [input]);
  const recommended = useMemo(() => {
    const { price: _price, ...rest } = input;
    return recommendPrice(rest, targetMargin);
  }, [input, targetMargin]);
  const sensitivity = useMemo(() => priceSensitivity(input), [input]);

  const set = (key: NumField, v: string) => setInput((s) => ({ ...s, [key]: v === '' ? 0 : Number(v.replace(',', '.')) }));

  const rows: Array<[string, number, boolean?]> = [
    ['Выручка с учётом возвратов', result.effectiveRevenue],
    ['Комиссия', -result.commission],
    ['Эквайринг', -result.acquiring],
    ['Логистика и хранение', -(result.logistics + result.storage)],
    ['Возвраты (обратная логистика)', -result.returnsCost],
    ['К перечислению от маркетплейса', result.payout, true],
    ['Реклама', -result.advertising],
    ['Себестоимость, упаковка, доставка', -result.productCost],
    ['НДС к уплате', -result.vat],
    ['Налог', -result.incomeTax],
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Юнит-экономика</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">Расчёт на один заказ с учётом возвратов, комиссий и налогов по правилам 2026 года.</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="modern-card p-6 lg:col-span-1 space-y-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-gray-700 dark:text-gray-300">{f.label}</span>
              <span className="flex items-center gap-1">
                <input
                  className="input-modern w-28 text-right"
                  inputMode="decimal"
                  value={String(input[f.key] ?? '')}
                  onChange={(e) => set(f.key, e.target.value)}
                />
                <span className="w-4 text-gray-500">{f.suffix}</span>
              </span>
            </label>
          ))}
          <label className="flex flex-col gap-1 text-sm pt-2">
            Налоговый режим
            <select className="input-modern" value={input.taxRegime} onChange={(e) => setInput((s) => ({ ...s, taxRegime: e.target.value as TaxRegime }))}>
              {Object.entries(TAX_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {input.taxRegime !== 'NPD' && (
            <label className="flex flex-col gap-1 text-sm">
              Ставка НДС
              <select className="input-modern" value={input.vatRate ?? 0} onChange={(e) => setInput((s) => ({ ...s, vatRate: Number(e.target.value) as VatRate }))}>
                {[0, 5, 7, 10, 22].map((r) => (
                  <option key={r} value={r}>
                    {r === 0 ? 'Без НДС (освобождение)' : `${r}%`}
                  </option>
                ))}
              </select>
            </label>
          )}
          {input.taxRegime.startsWith('USN') && (
            <label className="flex flex-col gap-1 text-sm">
              Доход за прошлый год, ₽ — подобрать ставку НДС
              <span className="flex gap-2">
                <input className="input-modern flex-1" inputMode="numeric" value={revenue} onChange={(e) => setRevenue(e.target.value)} />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setInput((s) => ({ ...s, vatRate: suggestUsnVatRate(Number(revenue) || 0, new Date().getFullYear()) }))}
                >
                  Подобрать
                </button>
              </span>
            </label>
          )}
        </section>

        <section className="modern-card p-6 lg:col-span-2 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Прибыль на заказ</p>
              <p className={`text-2xl font-bold ${result.netProfit < 0 ? 'text-red-600' : 'text-green-600'}`}>{rub(result.netProfit)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Маржинальность</p>
              <p className="text-2xl font-bold">{result.marginPercent}%</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">ROI</p>
              <p className="text-2xl font-bold">{result.roiPercent}%</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Безубыточность</p>
              <p className="text-2xl font-bold">{Number.isFinite(result.breakEvenPrice) ? rub(result.breakEvenPrice) : '—'}</p>
            </div>
          </div>

          <table className="w-full text-sm">
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {rows.map(([label, value, bold]) => (
                <tr key={label} className={bold ? 'font-semibold' : ''}>
                  <td className="py-1.5">{label}</td>
                  <td className={`py-1.5 text-right ${value < 0 ? 'text-gray-700 dark:text-gray-300' : ''}`}>{rub(value)}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className="py-2">Чистая прибыль</td>
                <td className="py-2 text-right">{rub(result.netProfit)}</td>
              </tr>
            </tbody>
          </table>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>Цена для маржи</span>
            <input className="input-modern w-20 text-right" value={targetMargin} onChange={(e) => setTargetMargin(Number(e.target.value) || 0)} />
            <span>% —</span>
            <b>{Number.isFinite(recommended) ? rub(recommended) : 'недостижимо при текущих процентах'}</b>
            {Number.isFinite(recommended) && (
              <button className="btn-secondary" onClick={() => setInput((s) => ({ ...s, price: recommended }))}>
                Применить
              </button>
            )}
          </div>

          <div>
            <h3 className="font-semibold mb-2">Чувствительность к цене</h3>
            <div className="grid grid-cols-7 gap-2 text-center text-xs">
              {sensitivity.map((s) => (
                <div key={s.changePercent} className={`rounded p-2 ${s.netProfit < 0 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>
                  <div className="font-semibold">{s.changePercent > 0 ? `+${s.changePercent}` : s.changePercent}%</div>
                  <div>{rub(s.price)}</div>
                  <div>{rub(s.netProfit)}</div>
                </div>
              ))}
            </div>
          </div>

          {result.warnings.length > 0 && (
            <ul className="text-sm text-amber-800 bg-amber-50 rounded p-3 list-disc pl-6">
              {result.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-gray-500">
            Расчёт справочный: налоговая база зависит от вашей учётной политики и договора с маркетплейсом. Пороги УСН/НДС проверяйте ежегодно.
          </p>
        </section>
      </div>
    </div>
  );
};

export default EconomicsPage;
