import React, { useEffect, useState } from "react";
import { useSearch } from "../contexts/SearchContext"; // путь подкорректируй
import { useNavigate } from "react-router-dom";

export const SearchBar = () => {
  const [searchValue, setSearchValue] = useState('');
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedRetailer, setSelectedRetailer] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const { setSearchResults } = useSearch();
  const navigate = useNavigate();

  const loadFromLocalStore = () => {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {
        selected_city: "89724176-7911-4116-b035-fb79aafaa41f",
        selected_retailer: null,
        selected_category: null
      };
  
      console.log('userData', userData)
      setSelectedCity(userData.selected_city);
      setSelectedRetailer(userData.selected_retailer);
      setSelectedCategory(userData.selected_category);
    }

  const handleSearch = async () => {
    const userData = JSON.parse(localStorage.getItem('user_data')) || {};
    const query = searchValue.trim();
    const params = new URLSearchParams();

    if (!query) {
      setSearchResults([]); // Сбрасываем результаты поиска
      return;
    }
    if (query) params.append('search', query);
    if (userData.selected_city) params.append('filter_city', userData.selected_city);
    if (userData.selected_retailer) params.append('filter_source', userData.selected_retailer);
    if (userData.selected_category) params.append('filter_category', userData.selected_category);

    try {
        const response = await fetch(
          `https://pricescheck.ru/api/v1/products/list?token=ETNRKX7hh0Sl&${params.toString()}`
        );

        const data = await response.json();
        setSearchResults(data?.data?.items || []);
        navigate(`/retailer/${userData.selected_retailer || 'null'}/category/null`);
    } catch (error) {
        console.error('Search error:', error);
    }
    };


  useEffect(() => {
    loadFromLocalStore();
  }, [])

  return (
    <>
      <input
        type="text"
        placeholder="Поиск"
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        className="pl-4 pr-10 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-[#80A1A9] text-black dark:text-black placeholder-black dark:placeholder-black focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64 transition-colors duration-200"
      />
    </>
  );
};
