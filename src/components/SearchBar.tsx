import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useSearch } from '../contexts/SearchContext';
import { useNavigate, useLocation } from 'react-router-dom';

export const SearchBar = () => {
  const [searchValue, setSearchValue] = useState('');
  const { setSearchResults } = useSearch();
  const navigate = useNavigate();
  const location = useLocation();
  const [retailerName, setRetailerName] = useState('');

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const searchQuery = queryParams.get('search') || '';
    setSearchValue(searchQuery);

    // Load retailer name from localStorage
    const storedRetailerName = localStorage.getItem('retailerName') || 'Ритейлер';
    setRetailerName(storedRetailerName);

    // Reset search when navigating to the home page
    if (location.pathname === '/') {
      setSearchValue('');
      setSearchResults([]);
      if (queryParams.has('search')) {
        queryParams.delete('search');
        navigate(location.pathname + (queryParams.toString() ? `?${queryParams.toString()}` : ''), { replace: true });
      }
    }
  }, [location, navigate, setSearchResults]);

  const loadFromLocalStore = () => {
    return JSON.parse(localStorage.getItem('user_data')) || {
      selected_city: '89724176-7911-4116-b035-fb79aafaa41f',
      selected_retailer: null,
      selected_category: null,
    };
  };

  const handleSearch = async () => {
    const userData = loadFromLocalStore();
    const query = searchValue.trim();
    const params = new URLSearchParams();

    if (!query) {
      setSearchResults([]);
      navigate(`/retailer/${userData.selected_retailer || 'null'}/category/null`);
      return;
    }

    if (query) params.append('search', query);
    if (userData.selected_city) params.append('filter_city', userData.selected_city);
    if (userData.selected_retailer) params.append('filter_source', userData.selected_retailer);

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_BASE_URL}/products/list?token=${process.env.REACT_APP_API_TOKEN}&${params.toString()}`
      );
      const data = await response.json();
      setSearchResults(data?.data?.items || []);
      navigate(`/retailer/${userData.selected_retailer || 'null'}/category/null?search=${encodeURIComponent(query)}`);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    }
  };

  return (
    <div className="relative w-64">
      <input
        type="text"
        placeholder="Поиск"
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        className="pl-4 pr-10 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-[#80A1A9] text-black dark:text-black placeholder-black dark:placeholder-black focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full transition-colors duration-200"
      />
      <Search
        className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 cursor-pointer hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
        onClick={handleSearch}
      />
    </div>
  );
};