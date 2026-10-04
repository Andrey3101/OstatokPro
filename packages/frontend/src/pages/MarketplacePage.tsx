import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getErrorMessage } from '../services/apiClient';
import { Integration, IntegrationInput, marketplaceService, MarketplaceType, SyncReport } from '../services/marketplaceService';
import { MARKETPLACE_LABEL } from '../services/analyticsService';

/** Подсказки по ключам для каждой площадки (актуально на 2026). */
const HINTS: Record<MarketplaceType, string> = {
  WILDBERRIES:
    'Кабинет WB → Настройки → Доступ к API. Для облачного сервиса нужен сервисный токен с категориями «Контент», «Маркетплейс», «Статистика», «Аналитика». Токен действует 180 дней.',
  OZON: 'Кабинет Ozon → Настройки → Seller API: Client-Id и API-ключ с ролью «Admin read only» + «Товары». Новые ключи действуют 3 месяца.',
  YANDEX_MARKET: 'Кабинет Маркета → Настройки → API и модули → Api-Key токен (OAuth устарел) и ID кампании магазина.',
};

const emptyForm: IntegrationInput = { name: '', type: 'WILDBERRIES', apiKey: '' };

const MarketplacePage: React.FC = () => {
  const qc = useQueryClient();
  const [form, setForm] = useState<IntegrationInput>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [warehouses, setWarehouses] = useState<Record<string, Array<{ id: string; name: string }>>>({});
  const [lastReport, setLastReport] = useState<SyncReport | null>(null);

  const { data: integrations, isLoading } = useQuery({ queryKey: ['integrations'], queryFn: marketplaceService.list });
  const refresh = () => qc.invalidateQueries({ queryKey: ['integrations'] });

  const create = useMutation({
    mutationFn: marketplaceService.create,
    onSuccess: () => {
      toast.success('Кабинет подключён. Проверьте ключ и выберите склад.');
      setForm(emptyForm);
      setShowForm(false);
      void refresh();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const test = useMutation({
    mutationFn: (id: string) => marketplaceService.test(id),
    onSuccess: (r, id) => {
      toast.success(`Ключ работает${r.account ? `: ${r.account}` : ''}`);
      setWarehouses((w) => ({ ...w, [id]: r.warehouses }));
      void refresh();
    },
    onError: (e) => {
      toast.error(getErrorMessage(e));
      void refresh();
    },
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof marketplaceService.update>[1] }) => marketplaceService.update(id, patch),
    onSuccess: () => void refresh(),
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const sync = useMutation({
    mutationFn: (id: string) => marketplaceService.sync(id),
    onSuccess: (r) => {
      setLastReport(r);
      if (r.errors.length) toast.error(`Синхронизация с ошибками: ${r.errors.length}`);
      else toast.success('Синхронизация завершена');
      void refresh();
      void qc.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => marketplaceService.remove(id),
    onSuccess: () => void refresh(),
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate({ ...form, name: form.name || MARKETPLACE_LABEL[form.type] || form.type });
  };

  const warehouseSelect = (i: Integration) => {
    const list = warehouses[i.id];
    if (i.type === 'YANDEX_MARKET') return <span className="text-sm text-gray-600">Кампания: {i.campaignId}</span>;
    if (!list?.length) {
      return (
        <span className="text-sm text-gray-600">
          Склад для остатков: {i.warehouseId ?? <b className="text-amber-700">не выбран</b>} — нажмите «Проверить», чтобы загрузить склады
        </span>
      );
    }
    return (
      <label className="text-sm text-gray-700 flex items-center gap-2">
        Склад для остатков:
        <select
          className="input-modern"
          value={i.warehouseId ?? ''}
          onChange={(e) => update.mutate({ id: i.id, patch: { warehouseId: e.target.value } })}
        >
          <option value="">— выберите —</option>
          {list.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} ({w.id})
            </option>
          ))}
        </select>
      </label>
    );
  };

  if (isLoading) return <LoadingSpinner size="lg" className="h-64" />;

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Маркетплейсы</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Единый остаток выгружается на все подключённые кабинеты. Ключи хранятся в зашифрованном виде.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Отмена' : 'Подключить кабинет'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="modern-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm">
            Маркетплейс
            <select className="input-modern" value={form.type} onChange={(e) => setForm({ ...emptyForm, type: e.target.value as MarketplaceType })}>
              {Object.entries(MARKETPLACE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Название
            <input className="input-modern" value={form.name} placeholder={MARKETPLACE_LABEL[form.type]} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          {form.type === 'OZON' && (
            <label className="flex flex-col gap-1 text-sm">
              Client-Id
              <input className="input-modern" required value={form.clientId ?? ''} onChange={(e) => setForm({ ...form, clientId: e.target.value })} />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            {form.type === 'WILDBERRIES' ? 'Токен API' : 'API-ключ'}
            <input className="input-modern" required type="password" autoComplete="off" value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} />
          </label>
          {form.type === 'YANDEX_MARKET' && (
            <>
              <label className="flex flex-col gap-1 text-sm">
                ID кампании (магазина)
                <input className="input-modern" required value={form.campaignId ?? ''} onChange={(e) => setForm({ ...form, campaignId: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                ID кабинета (необязательно)
                <input className="input-modern" value={form.businessId ?? ''} onChange={(e) => setForm({ ...form, businessId: e.target.value })} />
              </label>
            </>
          )}
          <p className="md:col-span-2 text-xs text-gray-500">{HINTS[form.type]}</p>
          <div className="md:col-span-2">
            <button className="btn-primary" disabled={create.isPending}>
              {create.isPending ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </div>
        </form>
      )}

      {!integrations?.length && !showForm && <p className="text-gray-500">Кабинеты ещё не подключены.</p>}

      <div className="space-y-4">
        {integrations?.map((i) => (
          <div key={i.id} className="modern-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {i.name} <span className="text-sm font-normal text-gray-500">· {MARKETPLACE_LABEL[i.type]}</span>
                </h2>
                <p className="text-xs text-gray-500">
                  Ключ {i.apiKey}
                  {i.clientId ? `, Client-Id ${i.clientId}` : ''} · связано товаров: {i.linkedProducts ?? 0}
                  {i.apiKeyExpiresAt ? ` · ключ действует до ${new Date(i.apiKeyExpiresAt).toLocaleDateString('ru-RU')}` : ''}
                </p>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  i.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : i.status === 'ERROR' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {i.status === 'ACTIVE' ? 'Активна' : i.status === 'ERROR' ? 'Ошибка' : 'Отключена'}
              </span>
            </div>

            {warehouseSelect(i)}

            <label className="text-sm text-gray-700 flex items-center gap-2">
              Вес канала (для пропорционального распределения):
              <input
                type="number"
                min={0}
                step={0.5}
                className="input-modern w-24"
                defaultValue={i.stockWeight}
                onBlur={(e) => Number(e.target.value) !== i.stockWeight && update.mutate({ id: i.id, patch: { stockWeight: Number(e.target.value) } })}
              />
            </label>

            {i.lastError && <p className="text-sm text-red-700 bg-red-50 rounded p-2 whitespace-pre-line">{i.lastError}</p>}
            <p className="text-xs text-gray-500">{i.lastSyncAt ? `Последняя синхронизация: ${new Date(i.lastSyncAt).toLocaleString('ru-RU')}` : 'Синхронизаций ещё не было'}</p>

            <div className="flex flex-wrap gap-2">
              <button className="btn-secondary" disabled={test.isPending} onClick={() => test.mutate(i.id)}>
                Проверить
              </button>
              <button className="btn-primary" disabled={sync.isPending} onClick={() => sync.mutate(i.id)}>
                {sync.isPending && sync.variables === i.id ? 'Синхронизация…' : 'Синхронизировать'}
              </button>
              <button
                className="btn-secondary"
                onClick={() => update.mutate({ id: i.id, patch: { status: i.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE' } })}
              >
                {i.status === 'INACTIVE' ? 'Включить' : 'Приостановить'}
              </button>
              <button className="btn-error" onClick={() => window.confirm(`Удалить интеграцию «${i.name}»?`) && remove.mutate(i.id)}>
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>

      {lastReport && (
        <div className="modern-card p-5 text-sm">
          <h3 className="font-semibold mb-2">Отчёт последней синхронизации ({MARKETPLACE_LABEL[lastReport.marketplace] ?? lastReport.marketplace})</h3>
          <p>
            Сопоставлено карточек: {lastReport.productsLinked} (новых товаров: {lastReport.productsCreated}); заказов: {lastReport.ordersImported}; движений
            остатка: {lastReport.stockMovements}; выгружено остатков: {lastReport.stocksPushed}
          </p>
          {lastReport.errors.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-red-700">
              {lastReport.errors.slice(0, 10).map((e, idx) => (
                <li key={idx}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default MarketplacePage;
