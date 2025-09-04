import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Company } from "../../services/authService";

const CompanySwitcher: React.FC = () => {
  const { company, switchCompany } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleCompanySwitch = async (companyId: string) => {
    try {
      setIsLoading(true);
      await switchCompany(companyId);
    } catch (error) {
      console.error("Failed to switch company:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!company) {
    return null;
  }

  return (
    <div className="p-4 bg-white rounded-lg shadow-lg">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Текущая компания
      </h3>
      
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-700">Название:</span>
          <span className="text-gray-900">{company.name}</span>
        </div>
        
        {company.description && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-700">Описание:</span>
            <span className="text-gray-900">{company.description}</span>
          </div>
        )}
        
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-700">Статус:</span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
            company.status === "active" 
              ? "bg-green-100 text-green-800" 
              : company.status === "inactive"
              ? "bg-gray-100 text-gray-800"
              : "bg-red-100 text-red-800"
          }`}>
            {company.status === "active" ? "Активна" : 
             company.status === "inactive" ? "Неактивна" : "Приостановлена"}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-700">Дата создания:</span>
          <span className="text-gray-900">
            {new Date(company.createdAt).toLocaleDateString("ru-RU")}
          </span>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <h4 className="text-md font-medium text-gray-900 mb-3">
          Переключить компанию
        </h4>
        
        <div className="space-y-2">
          <button
            onClick={() => handleCompanySwitch("company-1")}
            disabled={isLoading || company.id === "company-1"}
            className="w-full px-3 py-2 text-left rounded border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="font-medium">Компания 1</div>
            <div className="text-sm text-gray-500">Основная компания</div>
          </button>
          
          <button
            onClick={() => handleCompanySwitch("company-2")}
            disabled={isLoading || company.id === "company-2"}
            className="w-full px-3 py-2 text-left rounded border hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="font-medium">Компания 2</div>
            <div className="text-sm text-gray-500">Дополнительная компания</div>
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="mt-4 flex items-center justify-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-sm text-gray-600">Переключение...</span>
        </div>
      )}
    </div>
  );
};

export default CompanySwitcher;
