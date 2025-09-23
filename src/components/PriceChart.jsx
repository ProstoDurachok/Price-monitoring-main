import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { useClickAway } from 'react-use';

const PriceChart = ({ isOpen, onClose, data, title, median }) => {
  const modalRef = useRef(null);

  // Закрытие модального окна при клике за его пределы
  useClickAway(modalRef, () => {
    onClose();
  });

  if (!isOpen) return null;

  // Фильтрация данных: убираем элементы с нулевыми или отсутствующими ценами
  const filteredData = data.filter(item => item.value > 0);

  const maxValue = Math.max(...filteredData.map(item => item.value), median, 0);
  const minValue = 0; // Фиксируем минимум в 0, как на картинке
  const rangeDiff = maxValue - minValue || 1;

  const formatPrice = (price) => {
    if (typeof price === 'number') {
      return price.toFixed(2).replace('.', ',');
    }
    return price;
  };

  // Генерация меток шкалы от 0 до maxValue
  const getScaleMarks = () => {
    const marks = [];
    const numMarks = 8; // Как на картинке
    const step = maxValue / (numMarks - 1);
    for (let i = 0; i < numMarks; i++) {
      const value = i * step;
      marks.push(formatPrice(Math.round(value * 100) / 100));
    }
    return marks;
  };

  // Линейное масштабирование ширины бара (без логарифма, как на картинке)
  const calculateBarWidth = (value) => {
    const normalizedValue = value / maxValue;
    return Math.min(normalizedValue * 100, 100); // Полная ширина для максимума
  };

  const medianWidth = calculateBarWidth(median);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div
        ref={modalRef}
        className="bg-white dark:bg-[#012F3A] rounded-xl max-w-5xl max-h-[90vh] w-full"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700">
          <h2 className="text-lg text-center w-full font-semibold text-gray-900 dark:text-white">
            {title || 'Название товара'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Chart */}
        <div className="p-6 relative pr-14">
          <div className="space-y-4">
            {filteredData.map((item, index) => {
              // Линейная нормализация ширины бара
              const barWidth = calculateBarWidth(item.value);
              const isMedian = Math.abs(item.value - median) < 0.01; // Проверка на совпадение с медианой
              const barColor = isMedian ? '#FFD54F' : item.color || '#7EC8E3'; // Регулярная цена по умолчанию

              return (
                <div key={index} className="flex items-center space-x-4">
                  {/* Название ритейлера */}
                  <div className="w-[100px] text-sm text-gray-700 dark:text-white text-right pr-2">
                    {item.network || item.name || 'Сеть'}
                  </div>

                  {/* Бар */}
                  <div className="flex-1 relative">
                    <div className="h-8 rounded-md overflow-hidden relative">
                      <div
                        className="h-full transition-all duration-500 ease-out"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    {/* Цена, справа от бара */}
                    <div
                      className="absolute top-1/2 transform -translate-y-1/2 text-sm font-medium text-black dark:text-white whitespace-nowrap"
                      style={{
                        left: `${barWidth}%`,
                        marginLeft: '4px',
                        textAlign: 'left',
                      }}
                    >
                      {formatPrice(item.value)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Общая шкала (ось X) */}
          <div className="flex items-center mt-8 pr-1 pl-2">
            <div className="w-[100px]"></div>
            <div className="flex-1 relative">
              {/* Линия оси */}
              <div className="absolute top-1/2 h-px bg-gray-300 w-full transform -translate-y-1/2"></div>
              
              {/* Метки и тики */}
              {getScaleMarks().map((mark, i) => {
                const position = (i / (getScaleMarks().length - 1)) * 100;
                return (
                  <div
                    key={i}
                    className="absolute flex flex-col items-center"
                    style={{ left: `${position}%`, top: '50%', transform: 'translate(-50%, 0%)' }}
                  >
                    {/* Тик (вертикальная линия вверх от оси) */}
                    <div className="w-0.5 h-4 bg-gray-400"></div>
                    {/* Метка */}
                    <span className="text-xs text-gray-500 mt-2 whitespace-nowrap">
                      {mark}
                    </span>
                  </div>
                );
              })}
              </div>
          </div>

          {/* Легенда */}
          <div className="mt-14 flex justify-end">
            <div className="flex flex-col text-sm rounded-[5px] p-2 bg-white dark:bg-[#012F3A] border border-gray-200 dark:border-slate-700">
              <div className="flex items-center space-x-2 mb-1">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: '#7EC8E3' }}></div>
                <span className="text-black dark:text-white">Регулярная цена</span>
              </div>
              <div className="flex items-center space-x-2 mb-1">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FFA726' }}></div>
                <span className="text-black dark:text-white">Промо цена</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FFD54F' }}></div>
                <span className="text-black dark:text-white">Медиана рынка</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceChart;