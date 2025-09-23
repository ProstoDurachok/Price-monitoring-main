import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useClickAway } from 'react-use';
import Header from '../components/Header';
import RetailerCard from '../components/RetailerCard';
import { SearchBar } from '../components/SearchBar.tsx';
import { getSources, getCategories } from '../api/api'; // Убрал getCities
import LogoImg from '../assets/logoImg.svg';
import LogoImgWhite from '../assets/logoImgWhite.svg';
import Logo from '../assets/logo.svg';
import LogoWhite from '../assets/logoWhite.svg';
import { useTheme } from '../contexts/ThemeContext';
import { useSearch } from '../contexts/SearchContext';
import { useLocation as useLocationCtx } from '../contexts/LocationContext'; // Добавлено: LocationContext

const sanitizeText = (text) => {
  if (!text) return '';
  return text.replace(/&nbsp;|\u00A0|\s+/g, ' ').replace(/\.+/g, '').trim();
};

const buildCategoryTree = (flatList, parentId = null) => {
  return flatList
    .filter(cat => (cat.pid || null) === parentId)
    .map(cat => ({
      id: cat.id,
      name: sanitizeText(cat.children_titles || cat.name),
      hasChildren: cat.has_children === true,
      children: buildCategoryTree(flatList, cat.id),
    }));
};

const CategoryTree = ({ categories, onSelect }) => {
  const [openIds, setOpenIds] = useState([]);

  const toggleOpen = (id) => {
    setOpenIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  return (
    <ul className="pl-2 text-sm space-y-1">
      {categories.map(cat => (
        <li key={cat.id}>
          <div
            onClick={() => (cat.hasChildren ? toggleOpen(cat.id) : onSelect(cat))}
            className="cursor-pointer flex items-center space-x-1 hover:underline text-gray-800 dark:text-gray-100"
          >
            {cat.hasChildren && (
              <span className="text-xs">{openIds.includes(cat.id) ? '▼' : '▶'}</span>
            )}
            <span>{cat.name}</span>
          </div>
          {cat.hasChildren && openIds.includes(cat.id) && cat.children.length > 0 && (
            <CategoryTree categories={cat.children} onSelect={onSelect} />
          )}
        </li>
      ))}
    </ul>
  );
};

const HomePage = () => {
  const { isDark } = useTheme();
  const { setSearchResults } = useSearch();
  const { cities, selectedCity, setSelectedCity } = useLocationCtx(); // ИЗМЕНЕНИЕ: из контекста
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedRetailer, setSelectedRetailer] = useState(null);
  const [retailers, setRetailers] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isCityOpen, setIsCityOpen] = useState(false);

  const categoryRef = useRef(null);
  const cityRef = useRef(null);

  useClickAway(categoryRef, () => setIsCategoryOpen(false));
  useClickAway(cityRef, () => setIsCityOpen(false));

  useEffect(() => {
    document.body.style.overflow = isCityOpen ? 'hidden' : 'auto';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isCityOpen]);

  // ИСПРАВЛЕНИЕ: Отдельный useEffect для проверки search params при изменении URL
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    if (queryParams.has('search')) {
      setSearchResults([]); // Сброс результатов поиска
      navigate('/search', { replace: true });
    }
  }, [location.search, navigate, setSearchResults]);

  const fetchRetailersByCity = async (cityId) => {
    try {
      setLoading(true);
      const response = await getSources(cityId);
      const mappedRetailers = (response?.data?.data?.items || []).map(item => ({
        id: item.id || `retailer-${Math.random()}`,
        name: item.name || 'Без названия',
        image: item.image || '',
        totalSku: item.sum || 0,
        deviation: item.sum_delta ? parseFloat(item.sum_delta).toFixed(1) : '0.0',
        dynamic: item.last_delta ? parseFloat(item.last_delta).toFixed(1) : '-',
        productsLink: item.products_link || '',
      }));

      setRetailers(mappedRetailers);

      if (mappedRetailers.length > 0) {
        const savedRetailerId = localStorage.getItem('selected_retailer');
        const defaultRetailer = mappedRetailers.find(r => r.id === savedRetailerId) || mappedRetailers[0];
        setSelectedRetailer(defaultRetailer.id);
        localStorage.setItem('selected_retailer', defaultRetailer.id);
        localStorage.setItem('retailerName', defaultRetailer.name);
        saveToLocalStore(cityId, defaultRetailer.id);
        await fetchCategories(cityId, defaultRetailer.id);
      } else {
        setCategoryOptions([]);
      }
    } catch (error) {
      console.error('Error fetching retailers:', error);
      setRetailers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async (cityId, sourceId) => {
    try {
      const response = await getCategories(cityId, sourceId);
      const rawData = response?.data?.data?.items || {};
      const allValues = Object.values(rawData);
      const tree = buildCategoryTree(allValues);
      setCategoryOptions(tree);
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategoryOptions([]);
    }
  };

  const saveToLocalStore = (cityId, retailerId) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {
        selected_city: null,
        selected_retailer: null,
        selected_category: null,
      };
      localStorage.setItem(
        'user_data',
        JSON.stringify({
          ...userData,
          selected_city: cityId || null,
          selected_retailer: retailerId || null,
        })
      );
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  // ИЗМЕНЕНИЕ: используем setSelectedCity из контекста
  const setSelectedCityAndReload = (cityId) => {
    setSelectedCity(cityId);
    setIsCityOpen(false);
    saveToLocalStore(cityId, selectedRetailer);
    // Добавлено: принудительно перезапустить fetch после установки selectedCity
    setTimeout(() => fetchRetailersByCity(cityId), 0);
  };

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        // ИЗМЕНЕНИЕ: города из контекста, устанавливаем default если null
        if (!selectedCity && cities.length > 0) {
          const defaultCity = cities.find(city => city.name.toLowerCase() === 'москва') || cities[0];
          if (defaultCity) setSelectedCity(defaultCity.id);
        }

        const userData = JSON.parse(localStorage.getItem('user_data')) || {};
        const savedCityId = userData.selected_city;
        const savedRetailerId = userData.selected_retailer;

        const defaultCityId = selectedCity || savedCityId || (cities[0]?.id);

        if (defaultCityId) {
          setSelectedRetailer(savedRetailerId || null);
          saveToLocalStore(defaultCityId, savedRetailerId);
          await fetchRetailersByCity(defaultCityId);
        } else {
          console.error('No default city found');
          setRetailers([]);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
        setRetailers([]);
      } finally {
        setLoading(false);
      }
    };

    if (cities.length > 0) { // Ждём загрузки городов из контекста
      init();
    }
  }, [cities]); // Зависимость от cities из контекста

  // ИЗМЕНЕНИЕ: Добавлен useEffect для пересчёта при смене selectedCity
  useEffect(() => {
    if (selectedCity && !loading) {
      fetchRetailersByCity(selectedCity);
    }
  }, [selectedCity]);

  const handleRetailerClick = (retailer) => {
    try {
      const retailerId = String(retailer.id);
      setSelectedRetailer(retailerId);
      localStorage.setItem('selected_retailer', retailerId);
      localStorage.setItem('retailerName', retailer.name);
      saveToLocalStore(selectedCity, retailerId);
      navigate(`/retailer/${retailerId}_${retailer.name}`);
    } catch (error) {
      console.error('Error navigating to retailer:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header selectedRetailer={selectedRetailer} />
      <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-18">
        <div className="mb-8 flex justify-between items-center bg-white dark:bg-[#014252]">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Рейтинг ритейлеров
          </h1>
          <div className="flex flex-wrap items-start gap-4 relative z-10 my-auto">
            <SearchBar />
            <div className="relative" ref={categoryRef}>
              <div className="relative inline-block">
                <button
                  onClick={() => setIsCategoryOpen(prev => !prev)}
                  className="pl-4 py-2 pr-10 border border-gray-300 h-[42px] dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#014252] transition-colors"
                >
                  Категории
                </button>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                  </svg>
                </div>
              </div>
              {isCategoryOpen && (
                <div className="absolute left-0 mt-2 w-auto min-w-[200px] max-h-[300px] overflow-y-auto bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg shadow-lg p-3 z-20">
                  <h2 className="text-sm font-medium mb-2 text-gray-700 dark:text-white">Выберите категорию</h2>
                  {categoryOptions.length > 0 ? (
                    <CategoryTree
                      categories={categoryOptions}
                      onSelect={(category) => {
                        setIsCategoryOpen(false);
                        const retailerName = localStorage.getItem('retailerName') || 'retailer';
                        if (selectedRetailer) {
                          navigate(`/retailer/${selectedRetailer}_${retailerName}/category/${category.id}`);
                        }
                      }}
                    />
                  ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Категории не найдены</p>
                  )}
                </div>
              )}
            </div>
            <div className="relative" ref={cityRef}>
              <div className="relative inline-block">
                <button
                  onClick={() => setIsCityOpen(prev => !prev)}
                  className="pl-4 py-2 pr-10 border border-gray-300 h-[42px] dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#014252] transition-colors"
                >
                  {cities.find(city => city.id === selectedCity)?.name || 'Выберите город'}
                </button>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                  </svg>
                </div>
              </div>
              {isCityOpen && (
                <div className="absolute left-0 mt-2 w-auto min-w-[200px] max-h-[300px] overflow-y-auto bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg shadow-lg p-3 z-20">
                  <h2 className="text-sm font-medium mb-2 text-gray-700 dark:text-white">Выберите город</h2>
                  {cities.length > 0 ? (
                    <ul className="pl-2 text-sm space-y-1">
                      {cities.map(city => (
                        <li
                          key={city.id}
                          onClick={() => setSelectedCityAndReload(city.id)}
                          className={`cursor-pointer hover:underline text-gray-800 dark:text-gray-100 ${city.id === selectedCity ? 'font-bold' : ''}`}
                        >
                          {city.name}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Города не найдены</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Загрузка...
          </div>
        ) : retailers.length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Ритейлеры не найдены
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-[10px]">
            {retailers.map(retailer => (
              <RetailerCard
                key={retailer.id}
                retailer={retailer}
                onClick={handleRetailerClick}
                isSelected={retailer.id === selectedRetailer}
              />
            ))}
          </div>
        )}
      </div>
      <footer className="py-8 mx-8 bg-[#F8F8F8] dark:bg-[#012F3A]">
        <div className="flex flex-col justify-between">
          <div className="flex items-center space-x-2 pb-6">
            <div className="w-[30px] h-[30px] flex items-center justify-center">
              {isDark ? (
                <img src={LogoImgWhite} alt="White logo image" />
              ) : (
                <img src={LogoImg} alt="Default logo image" />
              )}
            </div>
            <div className="flex flex-col">
              {isDark ? (
                <img src={LogoWhite} alt="Price monitoring logo" />
              ) : (
                <img src={Logo} alt="Price monitoring logo" />
              )}
              <span className="text-xs text-gray-500 dark:text-gray-400">Мониторинг цен</span>
            </div>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 pb-2">
            ООО «ДАТА КОМПАС»
          </div>
          <div className="flex space-x-6 text-sm text-gray-500 dark:text-gray-400">
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
              Политика конфиденциальности
            </a>
            <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
              Соглашение
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;