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

  const maxValue = Math.max(...filteredData.map(item => item.value), median);
  const minValue = Math.min(...filteredData.map(item => item.value), median);
  const rangeDiff = maxValue - minValue || 1;
  const maxBarWidth = 80; // Максимальная ширина бара в процентах

  const formatPrice = (price) => {
    if (typeof price === 'number') {
      return price.toFixed(2).replace('.', ',');
    }
    return price;
  };

  // Генерация меток шкалы с минимальным значением слева и максимальным справа
  const getScaleMarks = () => {
    const marks = [];
    const step = rangeDiff / 7; // 7 меток
    for (let i = 0; i <= 7; i++) {
      const value = minValue + i * step;
      marks.push(formatPrice(Math.round(value)));
    }
    return marks;
  };

  // Функция для нелинейного масштабирования ширины бара
  const calculateBarWidth = (value) => {
    const normalizedValue = (value - minValue) / rangeDiff; // Нормализация в диапазон [0, 1]
    const logScaled = Math.log1p(normalizedValue * 9) / Math.log1p(9); // Логарифмическое сжатие
    const barWidth = Math.max(10, Math.min(logScaled * maxBarWidth, maxBarWidth)); // Минимальная 10%, максимальная 80%
    return barWidth;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div
        ref={modalRef}
        className="bg-white dark:bg-[#012F3A] rounded-xl max-w-5xl max-h-[90vh] w-full overflow-auto"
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
        <div className="p-6 relative">
          <div className="space-y-4">
            {filteredData.map((item, index) => {
              // Нормализация ширины бара с нелинейным масштабированием
              const barWidth = calculateBarWidth(item.value);
              const isMedian = Math.abs(item.value - median) < 0.01; // Проверка на совпадение с медианой
              const barColor = isMedian ? '#FFD54F' : item.color || '#7EC8E3'; // Регулярная цена по умолчанию

              return (
                <div key={index} className="flex items-center space-x-4">
                  {/* Название ритейлера */}
                  <div className="w-[100px] text-sm text-gray-700 dark:text-white text-right">
                    {item.network || item.name || 'Сеть'}
                  </div>

                  {/* Бар */}
                  <div className="flex-1 relative w-auto max-w-[800px]">
                    <div className="h-8 rounded-md overflow-hidden relative">
                      <div
                        className="h-full transition-all duration-500 ease-out"
                        style={{
                          width: `${barWidth}%`, // Используем рассчитанную ширину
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

          {/* Шкала цен снизу */}
          <div>
            <div className="mt-4 flex justify-between text-xs text-black dark:text-white ml-[120px] max-w-[800px] border-t border-black">
              {getScaleMarks().map((mark, index) => (
                <div key={index} className="flex flex-col items-center justify-center">
                  <div className="w-1 my-auto min-h-[10px] border-r border-black"></div>
                  <span>{mark}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Легенда */}
          <div className="w-auto mt-4 flex flex-col justify-center text-sm absolute right-[35px] rounded-[5px] bottom-[60px] p-1 bg-white dark:bg-[#012F3A]">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: '#7EC8E3' }}></div>
              <span className="text-black dark:text-white">Регулярная цена</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FFA726' }}></div>
              <span className="text-black dark:text-white">Промоцена</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FFD54F' }}></div>
              <span className="text-black dark:text-white">Медиана рынка</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceChart;