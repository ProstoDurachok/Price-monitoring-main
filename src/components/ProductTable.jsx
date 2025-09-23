import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const ProductTable = ({ allProducts = [], onRowClick, currentPage }) => {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const itemsPerPage = 10;

  // ФИКС: Проверяем, что allProducts — массив
  const safeProducts = Array.isArray(allProducts) ? allProducts : [];

  const parsePrice = (value) => {
    const num = parseFloat(String(value || '0'));
    return isNaN(num) ? 0 : num;
  };

  const analyzeChildrenPrices = (children, median) => {
    if (!children || !children.items || !Array.isArray(children.items) || children.items.length === 0) {
      return { minPrice: median, maxPrice: median, deviation: 0, count: 0, networks: [], raw: [] };
    }

    const prices = children.items
      .map((child) => {
        const price = parsePrice(child.sale) > 0 ? parsePrice(child.sale) : parsePrice(child.current);
        return {
          price: price > 0 ? price : null, // ФИКС: Игнорируем нулевые цены
          network: child.resource?.name || 'Сеть', // ФИКС: resource.name вместо brand
          raw: child,
        };
      })
      .filter((p) => p.price > 0); // Только валидные цены

    if (prices.length === 0) {
      return { minPrice: median, maxPrice: median, deviation: 0, count: 0, networks: [], raw: children.items };
    }

    const minPrice = Math.min(...prices.map((p) => p.price));
    const maxPrice = Math.max(...prices.map((p) => p.price));
    const avgDeviation = prices.reduce((acc, p) => acc + (p.price - median), 0) / prices.length;

    return {
      minPrice,
      maxPrice,
      deviation: parseFloat(avgDeviation.toFixed(2)),
      count: prices.length,
      networks: prices,
      raw: children.items,
    };
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortValue = (product) => {
    switch (sortField) {
      case 'name':
        return product.name?.toLowerCase() || '';
      case 'producer':
        return product.brand?.name?.toLowerCase() || '';
      case 'median':
        return parsePrice(product.mid_delta);
      case 'retailerDeviation':
        return analyzeChildrenPrices(product.children || {}, parsePrice(product.mid_delta)).deviation;
      default:
        return 0;
    }
  };

  // ФИКС: useMemo на safeProducts, слайс после полной сортировки
  const sortedProducts = useMemo(() => {
    if (safeProducts.length === 0) return [];
    const sorted = [...safeProducts].sort((a, b) => {
      if (!sortField) return 0;
      const aValue = getSortValue(a);
      const bValue = getSortValue(b);
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    });
    return sorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [safeProducts, sortField, sortDirection, currentPage]);

  // Дебаг: console.log('Sorted products:', sortedProducts.length); // Убери после теста

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronDown className="h-4 w-4 opacity-30" />;
    return sortDirection === 'asc' ? (
      <ChevronUp className="h-4 w-4 text-blue-600" />
    ) : (
      <ChevronDown className="h-4 w-4 text-blue-600" />
    );
  };

  return (
    <div className="bg-white dark:bg-[#014252] rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
          <colgroup>
            <col className="w-[300px]" />
            <col className="w-48" />
            <col className="w-32" />
            <col className="w-[500px]" />
          </colgroup>
          <thead className="bg-gray-50 dark:bg-[#014252]">
            <tr>
              <th
                className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center space-x-2">
                  <span>Товар</span>
                  <SortIcon field="name" />
                </div>
              </th>
              <th
                className="px-6 py-4 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
                onClick={() => handleSort('producer')}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Производитель</span>
                  <SortIcon field="producer" />
                </div>
              </th>
              <th
                className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-600/50 transition-colors"
                onClick={() => handleSort('median')}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Медиана рынка</span>
                  <SortIcon field="median" />
                </div>
              </th>
              <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                <div className="flex flex-col items-end">
                  <span>Отклонение цены ретейлеров</span>
                  <span>от медианы рынка и диапазон</span>
                  <span>цен конкурентов</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-[#014252] divide-y divide-gray-200 dark:divide-slate-700">
            {sortedProducts.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-600 dark:text-gray-400">
                  Товары не найдены
                </td>
              </tr>
            ) : (
              sortedProducts.map((product, index) => {
                const median = parsePrice(product.mid_delta);
                const analysis = analyzeChildrenPrices(product.children || {}, median);
                const { minPrice, maxPrice, deviation, count } = analysis;

                const rangeDiff = Math.max(maxPrice - minPrice, 1); // ФИКС: Избежать деления на 0
                const medianPercent = 50;
                const scaleFactor = rangeDiff / 100;
                const minPercent = ((minPrice - (median - 50 * scaleFactor)) / rangeDiff) * 100;
                const maxPercent = ((maxPrice - (median - 50 * scaleFactor)) / rangeDiff) * 100;
                const concentration = deviation < 0 ? 'left' : 'right'; // ФИКС: Логика концентрации

                return (
                  <tr
                    key={product.id || index}
                    className="hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-all duration-200 group"
                    onClick={() => onRowClick && onRowClick(analysis.raw, product.name, median)}
                  >
                    <td className="px-6 py-4 max-w-[300px]">
                      <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors whitespace-normal break-words line-clamp-2">
                        {product.name || '–'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {product.brand?.name || '–'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center font-semibold text-gray-900 dark:text-white">
                      {median.toFixed(2)} ₽
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-[5px]">
                        <span className="text-sm text-gray-600 dark:text-gray-400">{minPrice.toFixed(0)} ₽</span>
                        <div className="relative flex-1 max-w-[400px] h-2 bg-[#D9D9D9] dark:bg-[#80A1A9] rounded-full overflow-hidden">
                          {/* Бар для левой части (ниже медианы) */}
                          <div
                            className="absolute h-2 rounded-full transition-all duration-300"
                            style={{
                              left: `${Math.max(minPercent, 0)}%`,
                              width: `${Math.min(((median - minPrice) / rangeDiff) * 100, 100)}%`,
                              background: concentration === 'left'
                                ? 'linear-gradient(to right, #10b981, #FFD54F)'
                                : '#D9D9D9',
                            }}
                          />
                          {/* Бар для правой части (выше медианы) */}
                          <div
                            className="absolute h-2 rounded-full transition-all duration-300"
                            style={{
                              left: `${medianPercent}%`,
                              width: `${Math.min(((maxPrice - median) / rangeDiff) * 100, 100)}%`,
                              background: concentration === 'right'
                                ? 'linear-gradient(to right, #FFD54F, #ef4444)'
                                : '#D9D9D9',
                            }}
                          />
                          {/* Маркер медианы */}
                          <div
                            className="absolute h-4 w-1 bg-[#FFD54F] rounded-full top-1/2 transform -translate-y-1/2"
                            style={{ left: `${medianPercent}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{maxPrice.toFixed(0)} ₽</span>
                      </div>
                      {/* ФИКС: Добавил отображение deviation и count */}
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Откл: {deviation.toFixed(2)} ₽ ({count} сетей)
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProductTable;