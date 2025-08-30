import React from 'react';
import Frame1 from '../assets/Frame 70.svg';
import Frame2 from '../assets/Frame 70-1.svg';
import Frame3 from '../assets/Frame 70-2.svg';
import Frame4 from '../assets/Frame 70-3.svg';
import Frame1d from '../assets/Frame 70-d.svg';
import Frame2d from '../assets/Frame 70-1-d.svg';
import Frame3d from '../assets/Frame 70-2-d.svg';
import Frame4d from '../assets/Frame 70-3-d.svg';
import { useTheme } from '../contexts/ThemeContext';

const StatCard = ({ type, value, label }) => {
  const { isDark } = useTheme();

  const icons = {
    discount: isDark ? Frame1d : Frame1,
    sku: isDark ? Frame2d : Frame2,
    percentage: isDark ? Frame3d : Frame3,
    dynamic: isDark ? Frame4d : Frame4,
  };

  const isZeroOrDash = value === '0 %' || value === '0' || value === '-';

  const getValueColor = () => {
    if (type === 'dynamic' || type === 'discount') {
      return 'text-gray-900 dark:text-white'; 
    }
    if (type === 'percentage') {
      if (isZeroOrDash) return 'text-gray-500 dark:text-gray-400';
      const num = parseFloat(value.replace(' %', '')) || 0;
      return num > 0 ? '' : '';
    }
    return 'text-gray-900 dark:text-white';
  };

  const getDynamicTriangle = () => {
    if (type !== 'dynamic' || value === '-' || value === '0') return null;
    const num = parseFloat(value);
    return num > 0 ? (
      <span className="text-green-600 dark:text-green-400 text-xs ml-1">▲</span>
    ) : (
      <span className="text-red-600 dark:text-red-400 text-xs ml-1">▼</span>
    );
  };

  const formatValue = () => {
    if (type === 'dynamic' && value !== '-') {
      return Math.abs(parseFloat(value)).toFixed(1); // Удаляем знак для dynamic
    }
    return value;
  };

  return (
    <div className="bg-white dark:bg-[#014252] rounded-[6px] p-[10px] border border-gray-200 dark:border-[#80A1A9] hover:shadow-lg transition-all duration-300 group min-w-[180px] min-h-[100px]">
      <div className="flex justify-between items-center space-x-3 mb-2">
        <img src={icons[type]} alt={`${type} icon`} />
        <div className="flex items-center">
          <span className={`text-[24px] font-bold ${getValueColor()}`}>
            {formatValue()}
          </span>
          {getDynamicTriangle()}
        </div>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
        {label}
      </p>
    </div>
  );
};

export default StatCard;