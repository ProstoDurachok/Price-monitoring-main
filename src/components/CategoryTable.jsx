import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const CategoryTable = ({ categories, onRowClick, title = "Динамика медиан" }) => {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedCategories = [...categories].sort((a, b) => {
    if (!sortField) return 0;

    let aValue = a[sortField];
    let bValue = b[sortField];

    if (sortField === 'discount' || sortField === 'weekDynamic' || sortField === 'medianPercentage') {
      aValue = parseFloat(aValue.replace(' %', '')) || 0;
      bValue = parseFloat(bValue.replace(' %', '')) || 0;
    }

    return sortDirection === 'asc'
      ? aValue > bValue ? 1 : -1
      : aValue < bValue ? 1 : -1;
  });

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronDown className="h-4 w-4 opacity-30" />;
    return sortDirection === 'asc' ? (
      <ChevronUp className="h-4 w-4 text-blue-600" />
    ) : (
      <ChevronDown className="h-4 w-4 text-blue-600" />
    );
  };

  const totalPages = Math.ceil(sortedCategories.length / itemsPerPage);
  const paginatedCategories = sortedCategories.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getDiscountColor = () => {
    return 'text-gray-900 dark:text-white'; // Все черным
  };

  const getDynamicTriangle = (value) => {
    if (value === '-') return null;
    const num = parseFloat(value) || 0;
    if (num === 0) return null;
    return num > 0 ? (
      <span className="text-green-600 dark:text-green-400 text-xs ml-1">▲</span>
    ) : (
      <span className="text-red-600 dark:text-red-400 text-xs ml-1">▼</span>
    );
  };

  const formatDynamicValue = (value) => {
    if (value === '-') return value;
    return Math.abs(parseFloat(value)).toFixed(1); // Удаляем знак
  };

  const labels = ['<50', '50-40', '40-30', '30-20', '20-10', '10-0', '=', '0-10', '10-20', '20-30', '30-40', '40-50', '>50'];

  const medianColors = [
    '34, 197, 94',    
    '71, 197, 81',    
    '111, 200, 68',   
    '150, 200, 55',   
    '186, 201, 43',   
    '223, 203, 30',   
    '250, 204, 21',   
    '251, 183, 28',   
    '252, 151, 38',   
    '253, 115, 50',   
    '253, 74, 62',    
    '254, 41, 72',    
    '255, 0, 84',     
  ];

  return (
    <div className="bg-white dark:bg-[#014252] rounded-lg border border-gray-200 dark:border-[#80A1A9] overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
        <colgroup>
          <col className="w-12" />
          <col className="w-[250px]" />
          <col className="w-[150px]" />
          <col className="w-[150px]" />
          <col className="w-[100px]" />
          {labels.map((_, i) => (
            <col key={i} className="w-[50px]" />
          ))}
        </colgroup>

        <thead className="bg-gray-50 dark:bg-[#014252]">
          <tr className="border-b border-gray-200 dark:border-[#80A1A9]">
            <th colSpan={2}>
              <div className="text-lg font-medium text-gray-900 dark:text-white px-6 py-4">
                {title}
              </div>
            </th>
            <th colSpan={3}></th>
            <th colSpan={6}>
              <div className="text-center font-medium text-gray-900 dark:text-white px-6 py-4">
                Дешевле медианы
              </div>
            </th>
            <th colSpan={1}>
              <div className="text-center font-medium text-gray-900 dark:text-white">
                Медиана
              </div>
            </th>
            <th colSpan={6}>
              <div className="text-center font-medium text-gray-900 dark:text-white">
                Дороже медианы
              </div>
            </th>
          </tr>
        </thead>

        <thead className="bg-gray-50 dark:bg-[#014252]">
          <tr>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              №
            </th>
            <th
              className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
              onClick={() => handleSort('name')}
            >
              <div className="flex items-center space-x-1">
                <span>Группа</span>
                <SortIcon field="name" />
              </div>
            </th>
            <th
              className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
              onClick={() => handleSort('discount')}
            >
              <div className="flex items-center justify-center space-x-1">
                <span>Среднее отклонение</span>
                <SortIcon field="discount" />
              </div>
            </th>
            <th
              className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
              onClick={() => handleSort('weekDynamic')}
            >
              <div className="flex items-center justify-center space-x-1">
                <span>Динамика за 7 дней</span>
                <SortIcon field="weekDynamic" />
              </div>
            </th>
            <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Общих SKU
            </th>
            {labels.map((label, i) => (
              <th
                key={i}
                className="px-1 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
              >
                <div className="text-[10px]">{label}</div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white dark:bg-[#014252] divide-y divide-gray-200 dark:divide-slate-700">
          {paginatedCategories.length === 0 ? (
            <tr>
              <td
                colSpan={labels.length + 5}
                className="px-3 py-4 text-center text-sm text-gray-600 dark:text-gray-400"
              >
                Категории не найдены
              </td>
            </tr>
          ) : (
            paginatedCategories.map((category, index) => (
              <tr
                key={category.id || index}
                className="hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors duration-200"
                onClick={() => onRowClick?.(category)}
              >
                <td className="px-3 py-3 text-sm text-gray-900 dark:text-white font-medium text-center">
                  {(currentPage - 1) * itemsPerPage + index + 1}
                </td>
                <td className="px-3 py-3 max-w-[250px]">
                  <div className="text-sm font-medium text-gray-900 dark:text-white break-words line-clamp-2">
                    {category.name || 'Без названия'}
                  </div>
                </td>
                <td className="px-3 py-3 text-center">
                  <span className={`text-sm font-semibold ${getDiscountColor(category.discount)}`}>
                    {category.discount || '0 %'}
                  </span>
                </td>
                <td className="px-3 py-3 text-center">
                  <div className="flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {formatDynamicValue(category.weekDynamic)}
                    </span>
                    {getDynamicTriangle(category.weekDynamic)}
                  </div>
                </td>
                <td
                  className={`px-3 py-3 text-center text-sm ${
                    category.totalSku === 0 ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'
                  }`}
                >
                  {category.totalSku || 0}
                </td>
                {category.medianData.map((value, i) => (
                  <td
                    key={i}
                    className={`px-1 py-3 text-center text-sm ${
                      value === 0 ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'
                    }`}
                    style={{
                      backgroundColor: value > 0 ? `rgba(${medianColors[i]}, ${category.medianOpacity[i] || 0})` : 'transparent',
                    }}
                  >
                    {value || 0}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      {totalPages > 1 && (
        <div className="flex justify-center mt-4 space-x-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg text-gray-900 dark:text-white disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
          >
            Назад
          </button>
          <span className="px-4 py-2 text-gray-900 dark:text-white">
            Страница {currentPage} из {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg text-gray-900 dark:text-white disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
          >
            Вперед
          </button>
        </div>
      )}
    </div>
  );
};

export default CategoryTable;