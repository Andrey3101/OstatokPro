import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { labelService, TemplatesResponse } from "../../services/labelService";
import { LabelTemplate, CreateTemplateRequest, UpdateTemplateRequest } from "@ostatokpro/shared";

const LabelManager: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<LabelTemplate | null>(null);
  const [formData, setFormData] = useState<CreateTemplateRequest>({
    name: "",
    description: "",
    type: "PRODUCT" as any,
    format: "PDF" as any,
    htmlTemplate: "",
    cssStyles: "",
    variables: []
  });

  // Fetch templates
  const { data: templates, isLoading, refetch } = useQuery({
    queryKey: ["templates"],
    queryFn: () => labelService.getTemplates()
  });

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: (data: CreateTemplateRequest) => labelService.createTemplate(data),
    onSuccess: () => {
      refetch();
      setIsCreating(false);
      setFormData({
        name: "",
        description: "",
        type: "PRODUCT" as any,
        format: "PDF" as any,
        htmlTemplate: "",
        cssStyles: "",
        variables: []
      });
    },
    onError: (error) => {
      console.error("Failed to create template:", error);
    }
  });

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTemplateRequest }) => 
      labelService.updateTemplate(id, data),
    onSuccess: () => {
      refetch();
      setEditingTemplate(null);
    },
    onError: (error) => {
      console.error("Failed to update template:", error);
    }
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => labelService.deleteTemplate(id),
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      console.error("Failed to delete template:", error);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTemplate) {
      updateTemplateMutation.mutate({ id: editingTemplate.id, data: formData });
    } else {
      createTemplateMutation.mutate(formData);
    }
  };

  const handleEdit = (template: LabelTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || "",
      type: template.type,
      format: template.format,
      htmlTemplate: template.htmlTemplate,
      cssStyles: template.cssStyles || "",
      variables: template.variables || []
    });
    setIsCreating(true);
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingTemplate(null);
    setFormData({
      name: "",
      description: "",
      type: "PRODUCT" as any,
      format: "PDF" as any,
      htmlTemplate: "",
      cssStyles: "",
      variables: []
    });
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Вы уверены, что хотите удалить этот шаблон?")) {
      deleteTemplateMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const templatesList = templates?.data || [];

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          Управление шаблонами этикеток
        </h2>
        <button
          onClick={() => setIsCreating(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Создать шаблон
        </button>
      </div>

      {/* Create/Edit Form */}
      {isCreating && (
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <h3 className="text-lg font-semibold mb-4">
            {editingTemplate ? "Редактировать шаблон" : "Создать новый шаблон"}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Название
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Тип
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="PRODUCT">Товар</option>
                  <option value="SHIPMENT">Отгрузка</option>
                  <option value="WAREHOUSE">Склад</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Описание
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Формат
                </label>
                <select
                  value={formData.format}
                  onChange={(e) => setFormData({ ...formData, format: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="PDF">PDF</option>
                  <option value="PNG">PNG</option>
                  <option value="SVG">SVG</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                HTML шаблон
              </label>
              <textarea
                value={formData.htmlTemplate}
                onChange={(e) => setFormData({ ...formData, htmlTemplate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={6}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                CSS стили
              </label>
              <textarea
                value={formData.cssStyles}
                onChange={(e) => setFormData({ ...formData, cssStyles: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
              />
            </div>

            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={createTemplateMutation.isPending || updateTemplateMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {editingTemplate ? "Обновить" : "Создать"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
              >
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Templates List */}
      <div className="space-y-4">
        {templatesList.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Шаблоны не найдены
          </div>
        ) : (
          templatesList.map((template) => (
            <div key={template.id} className="p-4 border rounded-lg hover:bg-gray-50">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {template.name}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {template.description}
                  </p>
                  <div className="flex space-x-4 mt-2 text-sm text-gray-500">
                    <span>Тип: {template.type}</span>
                    <span>Формат: {template.format}</span>
                    {template.isDefault && (
                      <span className="text-blue-600 font-medium">По умолчанию</span>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(template)}
                    className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    Редактировать
                  </button>
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="px-3 py-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LabelManager;
