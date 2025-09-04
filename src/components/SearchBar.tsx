import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useSearch } from '../contexts/SearchContext';
import axios from 'axios';

const API_BASE_URL = 'https://pricescheck.ru/api/v1';
const API_TOKEN = 'l69zhSkK974C';

export const SearchBar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { setSearchResults } = useSearch();

  const handleSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    try {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {};
      const cityId = userData.selected_city || '89724176-7911-4116-b035-fb79aafaa41f';

      const response = await axios.get(`${API_BASE_URL}/products/list`, {
        params: {
          token: API_TOKEN,
          s: searchTerm,
          filter_city: cityId,
          filter_grass: 'on', // Фильтр по бренду Grass, если требуется
        },
      });

      if (response.data?.code === 200 && response.data?.data?.items) {
        // Преобразуем данные API в ожидаемый формат
        const products = response.data.data.items.map((item: any) => ({
          id: item.id || `product-${Math.random()}`, // Уникальный ID, если отсутствует
          name: item.name || 'Без названия',
          brand: item.brand || { name: '–' },
          mid_delta: item.mid_delta || '0.00',
          children: item.children || { items: [] },
          concentration: item.children?.items?.length > 0 
            ? (parseFloat(item.mid_delta || '0') > parseFloat(item.children.items[0].current || '0') ? 'left' : 'right') 
            : 'left',
        }));
        setSearchResults(products);
        const queryParams = new URLSearchParams(location.search);
        queryParams.set('search', searchTerm);
        navigate(`${location.pathname}?${queryParams.toString()}`, { replace: true });
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Ошибка поиска:', error);
      setSearchResults([]);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative">
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Поиск товаров..."
        className="pl-4 pr-10 py-2 h-[42px] border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors duration-200"
      />
      <button
        type="submit"
        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
      >
        <Search className="h-5 w-5" />
      </button>
    </form>
  );
};