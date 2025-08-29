import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const ProductTable = ({ products, onRowClick, currentPage }) => {
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const itemsPerPage = 10;

  const parsePrice = (value) => {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : num;
  };

  const analyzeChildrenPrices = (children, median) => {
    if (!children || !children.items || children.items.length === 0) {
      return { minPrice: 0, maxPrice: 0, deviation: 0, count: 0, networks: [], raw: [] };
    }

    const prices = children.items.map((child) => {
      const price = parsePrice(child.sale) > 0 ? parsePrice(child.sale) : parsePrice(child.current);
      return {
        price,
        network: child.resource?.brand?.name || child.resource?.name || 'Сеть',
        raw: child,
      };
    });

    const minPrice = Math.min(...prices.map((p) => p.price));
    const maxPrice = Math.max(...prices.map((p) => p.price));
    const deviation = prices.length
      ? (prices.reduce((acc, p) => acc + (p.price - median), 0) / prices.length).toFixed(2)
      : 0;

    return {
      minPrice,
      maxPrice,
      deviation,
      count: children.items.length,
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

  const sortedProducts = [...products].sort((a, b) => {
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
            <col className="w-12" /> {/* № */}
            <col className="w-[300px]" /> {/* Товар */}
            <col className="w-48" /> {/* Производитель */}
            <col className="w-32" /> {/* Медиана */}
            <col className="w-[500px]" /> {/* График */}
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
              <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-400 dim-400 uppercase tracking-wider">
                Отклонение цены ретейлеров от медианы рынка и диапазон цен конкурентов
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
              const currentPercent = ((median - minPrice) / rangeDiff) * 100;

              const chartData = networks.map((n) => ({
                name: n.network,
                value: n.price,
                color:
                  n.price <= minPrice + rangeDiff * 0.33
                    ? '#10b981'
                    : n.price <= minPrice + rangeDiff * 0.66
                    ? '#f59e0b'
                    : '#3b82f6',
              }));

              return (
                <tr
                  key={product.id || index}
                  className="hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-all duration-200 group"
                  onClick={() => onRowClick && onRowClick(raw, product.name)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white font-medium">
                    {absoluteIndex}
                  </td>
                  <td className="px-6 py-4 max-w-[300px]">
                    <div className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors whitespace-normal break-words line-clamp-2">
                      {product.name}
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
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center space-y-1">
                      <div className="flex w-full align-center items-center gap-[5px]">
                        <span>{minPrice.toFixed(0)}</span>

                        <div className="w-full h-2 bg-[#D9D9D9] dark:bg-[#80A1A9] rounded-full relative">
                          <div
                            className="h-2 rounded-full transition-all duration-300"
                            style={{
                              width: `${currentPercent}%`,
                              background: `linear-gradient(to right, #10b981 0%, #f59e0b ${33 * (currentPercent / 100)}%, #f59e0b ${66 * (currentPercent / 100)}%)`,
                            }}
                          />
                        </div>
                        <span>{maxPrice.toFixed(0)}</span>
                      </div>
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