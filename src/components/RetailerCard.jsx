import React, { useState, useEffect } from 'react';

const RetailerCard = ({ retailer, onClick, isSelected = false }) => {
  const getDynamicTriangle = (dynamic) => {
    if (dynamic === '-') return null;
    const value = parseFloat(dynamic);
    if (isNaN(value)) return null;
    return value >= 0 ? (
      <span className="text-green-600 dark:text-green-400 text-xs ml-1">▲</span>
    ) : (
      <span className="text-red-600 dark:text-red-400 text-xs ml-1">▼</span>
    );
  };

  const formatDynamic = (dynamic) => {
    if (dynamic === '-') return dynamic;
    const value = parseFloat(dynamic);
    if (isNaN(value)) return dynamic;
    return value.toFixed(1);
  };

  const [retailerName, setRetailerName] = useState('');

  const colorPalette = [
    '#EA580C',
    '#1D4ED8',
    '#15803D',
    '#B91C1C',
    '#7C3AED',
    '#C026D3',
    '#0E7490',
    '#B45309',
  ];

  const getRetailerColor = (id) => {
    const index = Math.abs(id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)) % colorPalette.length;
    return colorPalette[index];
  };

  useEffect(() => {
    setRetailerName(retailer.name.split('')[0]);
  }, [retailer.name]);

  const retailerColor = getRetailerColor(retailer.id);

  return (
    <div
      onClick={() => onClick && onClick(retailer)}
      className={`bg-white dark:bg-[#014252] rounded-[6px] p-[12px] px-[10px] shadow-sm border cursor-pointer transition-all duration-300 group min-w-[220px] max-w-[220px] min-h-[127px] ${
        isSelected
          ? 'bg-gray-200 dark:bg-slate-600 shadow-lg scale-[1.02] border-blue-500 dark:border-blue-400'
          : 'border-[#D9D9D9] dark:border-white hover:bg-gray-100 dark:hover:bg-slate-700 hover:shadow-lg hover:scale-[1.02]'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          {retailer.image ? (
            <img
              src={retailer.image}
              alt={`${retailer.name} logo`}
              className="w-10 h-10 rounded-lg object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ backgroundColor: retailerColor, display: retailer.image ? 'none' : 'flex' }}
          >
            {retailerName}
          </div>
          <span className="pl-[5px] font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {retailer.name}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-dark-500 dark:text-white">
            Среднее отклонение:
          </span>
          <span className="font-semibold text-xs text-dark-600 dark:text-white">
            {retailer.deviation} %
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-xs text-dark-400 dark:text-white">
            Динамика за 7 дней:
          </span>
          <div className="flex items-center">
            <span className="text-xs font-medium text-dark-400 dark:text-white">
              {formatDynamic(retailer.dynamic)}
            </span>
            {getDynamicTriangle(retailer.dynamic)}
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-dark-500 dark:text-white">
            SKU: {retailer.totalSku}
          </span>
        </div>
      </div>
    </div>
  );
};

export default RetailerCard;