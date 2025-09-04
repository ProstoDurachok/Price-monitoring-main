import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const ProductTable = ({ products, onRowClick, currentPage }) => {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const itemsPerPage = 10;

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
          price,
          network: child.resource?.brand?.name || child.resource?.name || 'Сеть',
          raw: child,
        };
      })
      .filter((p) => p.price > 0);

    const minPrice = prices.length ? Math.min(...prices.map((p) => p.price)) : median;
    const maxPrice = prices.length ? Math.max(...prices.map((p) => p.price)) : median;
    const deviation = prices.length
      ? (prices.reduce((acc, p) => acc + (p.price - median), 0) / prices.length).toFixed(2)
      : '0.00';

    return {
      minPrice,
      maxPrice,
      deviation: parseFloat(deviation),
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
        return parseFloat(analyzeChildrenPrices(product.children, parsePrice(product.mid_delta)).deviation);
      default:
        return 0;
    }
  };

  const sortedProducts = [...(products || [])].sort((a, b) => {
    if (!sortField) return 0;

    const aValue = getSortValue(a);
    const bValue = getSortValue(b);

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    } else {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    }
  });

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
            <col className="w-12" />
            <col className="w-[300px]" />
            <col className="w-48" />
            <col className="w-32" />
            <col className="w-[500px]" />
          </colgroup>
          <thead className="bg-gray-50 dark:bg-[#014252]">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                №
              </th>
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
            {sortedProducts.map((product, index) => {
              const absoluteIndex = (currentPage - 1) * itemsPerPage + index + 1;
              const median = parsePrice(product.mid_delta);
              const { minPrice, maxPrice, deviation, count, networks, raw } = analyzeChildrenPrices(
                product.children,
                median
              );

              const rangeDiff = maxPrice - minPrice || 1;
              const medianPercent = 50;
              const scaleFactor = rangeDiff / 100;
              const minPercent = ((minPrice - (median - 50 * scaleFactor)) / rangeDiff) * 100;
              const maxPercent = ((maxPrice - (median - 50 * scaleFactor)) / rangeDiff) * 100;
              const concentration = product.concentration || 'left';

              return (
                <tr
                  key={product.id || index}
                  className="hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-all duration-200 group"
                  onClick={() => onRowClick && onRowClick(raw, product.name, median)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white font-medium">
                    {absoluteIndex}
                  </td>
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
                    {median.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-[5px]">
                      <span>{minPrice.toFixed(0)}</span>
                      <div className="relative flex-1 max-w-[400px] h-2 bg-[#D9D9D9] dark:bg-[#80A1A9] rounded-full overflow-hidden">
                        <div
                          className="absolute h-2 rounded-full transition-all duration-300"
                          style={{
                            left: `${minPercent}%`,
                            width: `${((median - minPrice) / rangeDiff) * 100}%`,
                            background: concentration === 'left'
                              ? 'linear-gradient(to right, #10b981, #FFD54F)'
                              : '#D9D9D9',
                          }}
                        />
                        <div
                          className="absolute h-2 rounded-full transition-all duration-300"
                          style={{
                            left: `${medianPercent}%`,
                            width: `${((maxPrice - median) / rangeDiff) * 100}%`,
                            background: concentration === 'right'
                              ? 'linear-gradient(to right, #FFD54F, #ef4444)'
                              : '#D9D9D9',
                          }}
                        />
                        <div
                          className="absolute h-4 w-1 bg-[#FFD54F] rounded-full top-1/2 transform -translate-y-1/2"
                          style={{ left: `${medianPercent}%` }}
                        />
                      </div>
                      <span>{maxPrice.toFixed(0)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProductTable;