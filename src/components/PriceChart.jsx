import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'https://pricescheck.ru/api/v1';
const API_TOKEN = 'ETNRKX7hh0Sl';

const PriceChart = ({ isOpen, onClose, data, title }) => {
  if (!isOpen) return null;

  const [retailers, setRetailers] = useState([]);
  const maxValue = Math.max(...data.map(item => item.value));

  const formatPrice = (price) => {
    if (typeof price === 'number') {
      return price.toFixed(2).replace('.', ',');
    }
    return price;
  };

  // Запрос списка ритейлеров
  useEffect(() => {
    const fetchRetailers = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/sources/list`, {
          params: {
            token: API_TOKEN,
            city_id: '5de40393-8441-4de8-8346-65497dced2fb',
          },
        });
        setRetailers(response.data.data.items.map(item => item.name));
      } catch (error) {
        console.error('Error fetching retailers:', error);
      }
    };
    fetchRetailers();
  }, []);

  // Сопоставление данных с названиями ритейлеров
  const getRetailerName = (index) => {
    return retailers[index] || `Ритейлер ${index + 1}`;
  };

  // Генерация промежуточных меток для шкалы
  const getScaleMarks = () => {
    const step = maxValue / 7; // 7 меток: 0, 20, 40, 60, 80, 100, 120, max
    return [0, 20, 40, 60, 80, 100, 120, maxValue].map(value =>
      formatPrice(Math.round(value * maxValue / 140))
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-[#012F3A] rounded-xl max-w-5xl max-h-[90vh] w-full overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700">
          <h2 className="text-lg text-center w-full font-semibold text-gray-900 text-black dark:text-white">
            {title || "Туалетное крем-мыло для лица и тела Caring cream bar, DURU, 90г"}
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
            {data.map((item, index) => {
              const barWidth = (item.value / maxValue) * 100;

              return (
                <div key={index} className="flex items-center space-x-4">
                  {/* Название ритейлера */}
                  <div className="w-[100px] text-sm text-gray-700 text-black dark:text-white text-right">
                    {getRetailerName(index)}
                  </div>

                  {/* Бар */}
                  <div className="flex-1 relative w-auto">
                    <div className="h-8 rounded-md overflow-hidden relative max-w-[800px]">
                      <div
                        className="h-full max-w-7xl transition-all duration-500 ease-out"
                        style={{
                          width: `${barWidth > 0 ? barWidth : 0}%`,
                          backgroundColor: item.color,
                        }}
                      />
                      {/* Пунктирная линия посередине */}
                      <div className="absolute inset-y-0 left-0 w-full border-t border-dashed border-gray-400 opacity-50 top-1/2 transform"></div>
                    </div>
                    {/* Цена, позиционированная сразу после заполненной части */}
                    <div
                      className="absolute top-1/2 transform -translate-y-1/2 text-sm font-medium text-black dark:text-white whitespace-nowrap"
                      style={{ left: `${(barWidth - 5) > 0 ? (barWidth - 5) : barWidth}%`, 'margin-left': '4px' }}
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
            <div className="mt-4 flex justify-between text-xs text-black dark:text-white ml-[120px] border-t border-black">
              {getScaleMarks().map((mark, index) => (
                <div className='flex flex-col align-center items-center justify-center'>
                  <div className='flex w-1 my-auto min-h-[10px] border-r border-black'></div>
                  <span key={index}>{mark}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Легенда внизу по центру */}
          <div className="w-auto mt-4 items-left flex flex-col justify-center text-sm absolute right-[35px] rounded-[5px] bottom-[60px] p-1 bg-white dark:bg-[#012F3A]">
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