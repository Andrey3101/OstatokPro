import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { PlusIcon, MagnifyingGlassIcon, CalculatorIcon, PencilSquareIcon, TrashIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Product, ProductInput, productService } from '../services/productService';
import { getErrorMessage } from '../services/apiClient';
import { rub } from '../services/analyticsService';

const numberFields: Array<{ key: keyof ProductInput; label: string }> = [
  { key: 'costPrice', label: 'Себестоимость, ₽' },
  { key: 'sellingPrice', label: 'Цена продажи, ₽' },
  { key: 'marketplaceCommission', label: 'Комиссия, %' },
  { key: 'packagingCost', label: 'Упаковка, ₽' },
  { key: 'shippingCost', label: 'Логистика МП, ₽' },
  { key: 'leadTimeDays', label: 'Срок поставки, дн.' },
];

const toInput = (p?: Product | null): ProductInput => ({
  sku: p?.sku ?? '',
  name: p?.name ?? '',
  barcode: p?.barcode ?? '',
  costPrice: p?.costPrice ?? null,
  sellingPrice: p?.sellingPrice ?? null,
  marketplaceCommission: p?.marketplaceCommission ?? null,
  packagingCost: p?.packagingCost ?? null,
  shippingCost: p?.shippingCost ?? null,
  leadTimeDays: p?.leadTimeDays ?? null,
});

const ProductForm: React.FC<{ initial: Product | null; onClose: () => void }> = ({ initial, onClose }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState<ProductInput>(toInput(initial));
  const save = useMutation({
    mutationFn: (input: ProductInput) => (initial ? productService.update(initial.id, input) : productService.create(input)),
    onSuccess: () => {
      toast.success(initial ? 'Товар обновлён' : 'Товар создан');
      void qc.invalidateQueries({ queryKey: ['products'] });
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const num = (v: string) => (v === '' ? null : Number(v.replace(',', '.')));

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <form
        className="modern-card p-6 w-full max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[90vh] overflow-y-auto"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ ...form, barcode: form.barcode || null });
        }}
      >
        <h2 className="md:col-span-2 text-xl font-semibold">{initial ? 'Редактирование товара' : 'Новый товар'}</h2>
        <label className="flex flex-col gap-1 text-sm">
          Артикул (SKU)
          <input className="input-modern" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Штрихкод
          <input className="input-modern" value={form.barcode ?? ''} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          Название
          <input className="input-modern" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        {numberFields.map((f) => (
          <label key={f.key} className="flex flex-col gap-1 text-sm">
            {f.label}
            <input
              className="input-modern"
              inputMode="decimal"
              value={form[f.key] === null || form[f.key] === undefined ? '' : String(form[f.key])}
              onChange={(e) => setForm({ ...form, [f.key]: num(e.target.value) })}
            />
          </label>
        ))}
        {!initial && (
          <label className="flex flex-col gap-1 text-sm">
            Начальный остаток, шт.
            <input
              className="input-modern"
              inputMode="numeric"
              value={form.initialQuantity ?? ''}
              onChange={(e) => setForm({ ...form, initialQuantity: e.target.value === '' ? undefined : Math.max(0, Math.trunc(Number(e.target.value))) })}
            />
          </label>
        )}
        <div className="md:col-span-2 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn-primary" disabled={save.isPending}>
            {save.isPending ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  );
};

const ProductsPage: React.FC = () => {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['products', page, search],
    queryFn: () => productService.list({ page, limit: 50, ...(search ? { search } : {}) }),
    placeholderData: keepPreviousData,
  });
  const stats = useQuery({ queryKey: ['products', 'stats'], queryFn: productService.stats });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['products'] });
  const remove = useMutation({ mutationFn: productService.remove, onSuccess: invalidate, onError: (e) => toast.error(getErrorMessage(e)) });
  const bulkRemove = useMutation({
    mutationFn: productService.bulkRemove,
    onSuccess: (n) => {
      toast.success(`Удалено товаров: ${n}`);
      setSelected([]);
      void invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const recalc = useMutation({
    mutationFn: (id: string) => productService.recalculate(id),
    onSuccess: (p) => {
      toast.success(`Прибыль ${rub(p.netProfit ?? 0)}, рекомендуемая цена ${p.recommendedPrice ? rub(p.recommendedPrice) : '—'}`);
      void invalidate();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const items = data?.data ?? [];
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Товары</h1>
          {stats.data && (
            <p className="text-gray-600 dark:text-gray-400">
              Всего {stats.data.total}, связано с маркетплейсами {stats.data.linkedToMarketplaces}, без себестоимости {stats.data.withoutCost}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <button className="btn-error" onClick={() => window.confirm(`Удалить ${selected.length} товаров?`) && bulkRemove.mutate(selected)}>
              Удалить выбранные ({selected.length})
            </button>
          )}
          <button className="btn-primary inline-flex items-center gap-1" onClick={() => setEditing(null)}>
            <PlusIcon className="h-5 w-5" /> Добавить
          </button>
        </div>
      </div>

      <div className="relative mb-4 max-w-md">
        <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-2.5 text-gray-400" />
        <input
          className="input-modern pl-10 w-full"
          placeholder="Название, артикул или штрихкод"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="h-64" />
      ) : isError ? (
        <p className="text-red-600">Не удалось загрузить товары.</p>
      ) : items.length === 0 ? (
        <p className="text-gray-500">Товаров нет. Добавьте вручную или синхронизируйте карточки маркетплейсов.</p>
      ) : (
        <div className="modern-card overflow-x-auto">
          <table className="min-w-full text-sm divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-500">
                <th className="px-3 py-3" />
                <th className="px-3 py-3">Товар</th>
                <th className="px-3 py-3 text-right">Остаток</th>
                <th className="px-3 py-3 text-right">Себестоимость</th>
                <th className="px-3 py-3 text-right">Цена</th>
                <th className="px-3 py-3 text-right">Прибыль</th>
                <th className="px-3 py-3 text-right">Маржа</th>
                <th className="px-3 py-3">Площадки</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2">
                    <input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} aria-label={`Выбрать ${p.sku}`} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-gray-500">
                      {p.sku}
                      {p.barcode ? ` · ${p.barcode}` : ''}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">{p.inventory?.availableQuantity ?? 0}</td>
                  <td className="px-3 py-2 text-right">{p.costPrice !== null ? rub(p.costPrice) : '—'}</td>
                  <td className="px-3 py-2 text-right">{p.sellingPrice !== null ? rub(p.sellingPrice) : '—'}</td>
                  <td className={`px-3 py-2 text-right ${(p.netProfit ?? 0) < 0 ? 'text-red-600' : ''}`}>{p.netProfit !== null ? rub(p.netProfit) : '—'}</td>
                  <td className="px-3 py-2 text-right">{p.profitMargin !== null ? `${p.profitMargin}%` : '—'}</td>
                  <td className="px-3 py-2 text-xs text-gray-500">{p.marketplaces.length || '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-right">
                    <button className="p-1 text-gray-500 hover:text-blue-600" title="Пересчитать экономику" onClick={() => recalc.mutate(p.id)}>
                      <CalculatorIcon className="h-5 w-5" />
                    </button>
                    <button className="p-1 text-gray-500 hover:text-blue-600" title="Редактировать" onClick={() => setEditing(p)}>
                      <PencilSquareIcon className="h-5 w-5" />
                    </button>
                    <button
                      className="p-1 text-gray-500 hover:text-red-600"
                      title="Удалить"
                      onClick={() => window.confirm(`Удалить «${p.name}»?`) && remove.mutate(p.id)}
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="flex justify-end gap-2 mt-4">
          <button className="btn-secondary" disabled={!data.pagination.hasPrev} onClick={() => setPage((p) => p - 1)}>
            Назад
          </button>
          <span className="self-center text-sm text-gray-600">
            {data.pagination.page} / {data.pagination.totalPages}
          </span>
          <button className="btn-secondary" disabled={!data.pagination.hasNext} onClick={() => setPage((p) => p + 1)}>
            Вперёд
          </button>
        </div>
      )}

      {editing !== undefined && <ProductForm initial={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
};

export default ProductsPage;
