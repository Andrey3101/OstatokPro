import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { inventoryService } from "../services/inventoryService";
import { InventoryItem } from "@ostatokpro/shared";
import { StockTableCell } from "../components/common/StockIndicator";
import { ExportModal, TemplateModal } from "../components/export/ExportModal";
import { DocumentArrowDownIcon, DocumentTextIcon } from "@heroicons/react/24/outline";

const InventoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [reserveAmount, setReserveAmount] = useState(1);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const { data: listResp, isLoading, error } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => inventoryService.getInventory()
  });

  const { data: statsResp } = useQuery({
    queryKey: ["inventoryStats"],
    queryFn: () => inventoryService.getInventoryStats()
  });

  const reserveMutation = useMutation({
    mutationFn: (vars: { id: string; amount: number }) =>
      inventoryService.reserveStock(vars.id, { amount: vars.amount }),
    onSuccess: () => {
      toast.success("Резервирование выполнено");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (e: any) => toast.error(e?.message || "Ошибка резервирования")
  });

  const unreserveMutation = useMutation({
    mutationFn: (vars: { id: string; amount: number }) =>
      inventoryService.unreserveStock(vars.id, { amount: vars.amount }),
    onSuccess: () => {
      toast.success("Резерв снят");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (e: any) => toast.error(e?.message || "Ошибка снятия резерва")
  });

  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; currentStock?: number; minStock?: number; maxStock?: number }) =>
      inventoryService.updateInventoryItem(vars.id, {
        currentStock: vars.currentStock,
        minStock: vars.minStock,
        maxStock: vars.maxStock
      }),
    onSuccess: () => {
      toast.success("Остаток обновлен");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (e: any) => toast.error(e?.message || "Ошибка обновления")
  });

  const inventory = listResp?.data?.inventory || [];
  const stats = statsResp?.data?.stats || {} as any;

  const formatDate = (d: Date) => new Date(d).toLocaleString("ru-RU");

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Склад</h1>
            <p className="text-gray-600">Управление складскими запасами</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <DocumentTextIcon className="h-5 w-5 mr-2" />
              Шаблон закупки
            </button>
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
              Экспорт
            </button>
          </div>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Всего позиций</p>
            <p className="text-2xl font-bold">{stats.totalItems ?? inventory.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">В наличии</p>
            <p className="text-2xl font-bold">{stats.inStock ?? 0}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Низкий остаток</p>
            <p className="text-2xl font-bold">{stats.lowStock ?? 0}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Без остатка</p>
            <p className="text-2xl font-bold">{stats.outOfStock ?? 0}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-lg border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Товар</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Доступно</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Резерв</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Мин/Макс</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center">Загрузка...</td></tr>
              ) : error ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-red-600">Ошибка загрузки</td></tr>
              ) : inventory.length > 0 ? (
                inventory.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">{item.productName}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{item.sku}</td>
                    <StockTableCell 
                      currentStock={item.availableStock}
                      minStock={item.minStock}
                      maxStock={item.maxStock}
                      unit="шт"
                    />
                    <td className="px-6 py-4 text-sm text-gray-900">{item.reservedStock}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{item.minStock} / {item.maxStock ?? '-'}</td>
                    <td className="px-6 py-4 text-right text-sm">
                      <div className="inline-flex items-center space-x-2">
                        <input
                          type="number"
                          min={1}
                          value={selectedItem?.id === item.id ? reserveAmount : 1}
                          onChange={(e) => {
                            setSelectedItem(item);
                            setReserveAmount(Math.max(1, Number(e.target.value)));
                          }}
                          className="w-20 border border-gray-300 rounded px-2 py-1"
                        />
                        <button
                          onClick={() => reserveMutation.mutate({ id: item.id, amount: selectedItem?.id === item.id ? reserveAmount : 1 })}
                          className="px-3 py-1 bg-indigo-600 text-white rounded"
                        >
                          Резерв
                        </button>
                        <button
                          onClick={() => unreserveMutation.mutate({ id: item.id, amount: selectedItem?.id === item.id ? reserveAmount : 1 })}
                          className="px-3 py-1 bg-gray-600 text-white rounded"
                        >
                          Снять
                        </button>
                        <button
                          onClick={() => updateMutation.mutate({ id: item.id, minStock: item.minStock + 1 })}
                          className="px-3 py-1 bg-green-600 text-white rounded"
                        >
                          + Мин
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="px-6 py-12 text-center">Нет данных</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Модальные окна */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType="inventory"
        title="Экспорт остатков"
      />
      
      <TemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templateType="purchase"
      />
    </div>
  );
};

export default InventoryPage;
