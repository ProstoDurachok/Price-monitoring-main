import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Header from '../components/Header';
import { getCategories, getSources } from '../api/api'; // Убрал getCities
import StatCard from '../components/StatCard';
import CategoryTable from '../components/CategoryTable';
import { useTheme } from '../contexts/ThemeContext';
import { SearchBar } from '../components/SearchBar.tsx';
import { useSearch } from '../contexts/SearchContext';
import { useLocation as useLocationCtx } from '../contexts/LocationContext'; // Добавлено: LocationContext
import ProductTable from '../components/ProductTable';
import { Pagination } from '../components/Pagination';

const RetailerDetailPage = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { retailerName } = useParams();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const { searchResults, setSearchResults } = useSearch();
  const { cities, selectedCity, setSelectedCity } = useLocationCtx(); // ИЗМЕНЕНИЕ: из контекста
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedRetailer, setSelectedRetailer] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [retailerId, setRetailerId] = useState('');
  const [retailerDisplayName, setRetailerDisplayName] = useState('');
  const [retailerImage, setRetailerImage] = useState('');
  const categoryRef = useRef(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoryOptionsTable, setCategoryOptionsTable] = useState([]);
  const [categoryStack, setCategoryStack] = useState([]);
  const [currentCategoriesTable, setCurrentCategoriesTable] = useState([]);
  const [selectedPath, setSelectedPath] = useState([]);
  const [rawCategories, setRawCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    discount: '0 %',
    totalSku: 0,
    medianPercentage: '0 %',
    weekDynamic: '-',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const DEFAULT_CITY_ID = '89724176-7911-4116-b035-fb79aafaa41f';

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

  const buildCategoryTreeTable = (flatList, parentId = null) => {
    return flatList
      .filter(cat => (cat.pid || null) === parentId)
      .map(cat => ({
        id: cat.id,
        name: sanitizeText(cat.children_titles || cat.name),
        discount: cat.sum_delta ? `${parseFloat(cat.sum_delta).toFixed(1)} %` : '0 %',
        weekDynamic: cat.last_delta ? `${parseFloat(cat.last_delta).toFixed(1)}` : '-',
        totalSku: cat.sum || 0,
        medianPercentage: cat.prices?.p110 ? `${parseFloat(cat.prices.p110).toFixed(1)} %` : '0 %',
        medianData: [
          cat.prices?.p160 || 0,
          cat.prices?.p150 || 0,
          cat.prices?.p140 || 0,
          cat.prices?.p130 || 0,
          cat.prices?.p120 || 0,
          cat.prices?.p110 || 0,
          cat.prices?.p0 || 0,
          cat.prices?.p210 || 0,
          cat.prices?.p220 || 0,
          cat.prices?.p230 || 0,
          cat.prices?.p240 || 0,
          cat.prices?.p250 || 0,
          cat.prices?.p260 || 0,
        ],
        medianOpacity: [
          cat.prices?.p160_k || 0,
          cat.prices?.p150_k || 0,
          cat.prices?.p140_k || 0,
          cat.prices?.p130_k || 0,
          cat.prices?.p120_k || 0,
          cat.prices?.p110_k || 0,
          cat.prices?.p0_k || 0,
          cat.prices?.p210_k || 0,
          cat.prices?.p220_k || 0,
          cat.prices?.p230_k || 0,
          cat.prices?.p240_k || 0,
          cat.prices?.p250_k || 0,
          cat.prices?.p260_k || 0,
        ],
        children: buildCategoryTreeTable(flatList, cat.id),
      }));
  };

  const findCategoryPath = (flatList, targetId, path = []) => {
    for (const cat of flatList) {
      const currentPathItem = {
        id: cat.id,
        name: sanitizeText(cat.children_titles || cat.name),
        discount: cat.sum_delta ? `${parseFloat(cat.sum_delta).toFixed(1)} %` : '0 %',
        totalSku: cat.sum || 0,
        medianPercentage: cat.prices?.p110 ? `${parseFloat(cat.prices.p110).toFixed(1)} %` : '0 %',
        weekDynamic: cat.last_delta ? `${parseFloat(cat.last_delta).toFixed(1)}` : '-',
      };
      const currentPath = [...path, currentPathItem];
      if (cat.id === targetId) {
        return currentPath;
      }
      if (cat.has_children) {
        const children = flatList.filter(c => c.pid === cat.id);
        const childPath = findCategoryPath(children, targetId, currentPath);
        if (childPath) return childPath;
      }
    }
    return null;
  };

  const handleBreadcrumbClick = (index) => {
    if (index === -1) {
      setCurrentCategoriesTable(categoryOptionsTable);
      setCategoryStack([categoryOptionsTable]);
      setSelectedPath([]);
      setSelectedCategory(null);
      fetchRetailerStats(selectedCity, retailerId);
      setSearchResults([]);
      const qParams = new URLSearchParams(location.search);
      if (qParams.has('search')) {
        qParams.delete('search');
        navigate(`/retailer/${retailerName}?${qParams.toString()}`, { replace: true });
      } else {
        navigate(`/retailer/${retailerName}`);
      }
    } else if (index < selectedPath.length - 1) {
      const newStack = categoryStack.slice(0, index + 1);
      const newPath = selectedPath.slice(0, index + 1);
      setCategoryStack(newStack);
      setCurrentCategoriesTable(newStack[newStack.length - 1]);
      setSelectedPath(newPath);
      const parentCategory = newPath[newPath.length - 1];
      setSelectedCategory(parentCategory);
      setStats({
        discount: parentCategory.discount,
        totalSku: parentCategory.totalSku,
        medianPercentage: parentCategory.medianPercentage,
        weekDynamic: parentCategory.weekDynamic,
      });
      setSearchResults([]);
      const qParams = new URLSearchParams(location.search);
      if (qParams.has('search')) {
        qParams.delete('search');
        navigate(`/retailer/${retailerName}?${qParams.toString()}`, { replace: true });
      }
    }
  };

  // ИЗМЕНЕНИЕ: используем setSelectedCity из контекста
  const setSelectedCityTest = (cityId) => {
    try {
      setSelectedCity(cityId);
      // FIXED: полный сброс при смене города
      setSelectedPath([]);
      setCategoryStack([]);
      setRawCategories({});
      setCurrentCategoriesTable([]);
      setSelectedCategory(null);
      if (retailerId) {
        fetchRetailerStats(cityId, retailerId);
        // Проверяем: если rawCategories пустые — загружаем
        if (Object.keys(rawCategories).length === 0) {
          fetchCategories(cityId, retailerId);
        }
      }
    } catch {
      console.error('Ошибка сохранения города в localStorage');
      setError('Ошибка при сохранении города.');
    }
  };

  const handleCategoryClick = (category) => {
    if (!rawCategories || Object.keys(rawCategories).length === 0) {
      setError('Нет данных для подкатегорий. Перезагрузите страницу.');
      return;
    }

    const allValues = Object.values(rawCategories);
    if (category.children?.length > 0 || category.hasChildren) {
      const newStackItem = buildCategoryTreeTable(allValues, category.id);
      setCategoryStack(prev => [...prev, newStackItem]);
      setCurrentCategoriesTable(newStackItem);
      setSelectedPath(prev => [...prev, category]);
      setSelectedCategory(category);
      setStats({
        discount: category.discount,
        totalSku: category.totalSku,
        medianPercentage: category.medianPercentage,
        weekDynamic: category.weekDynamic,
      });
    } else {
      setSelectedPath(prev => [...prev, category]);
      setSelectedCategory(category);
      saveToLocalStore(selectedRetailer, category.id);
      navigate(`/retailer/${retailerName}/category/${category.id}`);
    }
  };

  const getRetailData = () => {
    if (!retailerName) {
      setError('Ритейлер не указан.');
      return;
    }
    const [id, name] = retailerName.split('_');
    if (!id || !name) {
      setError('Некорректный формат URL ритейлера.');
      return;
    }
    setRetailerId(id);
    setSelectedRetailer(id);
    setRetailerDisplayName(name);
    localStorage.setItem('retailerName', name);
    localStorage.setItem('user_data', JSON.stringify({
      ...JSON.parse(localStorage.getItem('user_data') || '{}'),
      selected_retailer: id,
    }));
  };

  const fetchCategories = async (cityId, sourceId) => {
    if (!cityId || !sourceId) {
      setError('Город или ритейлер не выбран.');
      setLoading(false);
      return;
    }
    // FIXED: проверка на уже загруженные данные
    if (Object.keys(rawCategories).length > 0 && rawCategories[sourceId]) {
      return; // Не перезагружаем
    }
    try {
      setLoading(true);
      const response = await getCategories(cityId, sourceId);
      const rawData = response.data?.data?.items;

      setRawCategories(rawData || {});

      if (!rawData || Object.keys(rawData).length === 0) {
        setCategoryOptions([]);
        setCategoryOptionsTable([]);
        setCurrentCategoriesTable([]);
        setCategoryStack([]);
        setSelectedPath([]);
        setSelectedCategory(null);
        return;
      }

      const allValues = Object.values(rawData);
      const tree = buildCategoryTree(allValues);
      const treeTable = buildCategoryTreeTable(allValues);
      setCategoryOptions(tree);
      setCategoryOptionsTable(treeTable);
      setCurrentCategoriesTable(treeTable);
      setCategoryStack([treeTable]);
      setSelectedPath([]);
      setSelectedCategory(null);
    } catch (error) {
      console.error('Ошибка загрузки категорий:', error);
      setError('Ошибка при загрузке категорий.');
      setSelectedPath([]);
      setCategoryStack([]);
      setRawCategories({});
      setCurrentCategoriesTable([]);
      setSelectedCategory(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchRetailerStats = async (cityId, sourceId) => {
    if (!cityId || !sourceId) {
      setError('Город или ритейлер не выбран.');
      return;
    }
    try {
      const response = await getSources(cityId);
      const retailer = response.data.data.items.find(item => item.id === sourceId);
      if (retailer) {
        setStats({
          discount: retailer.sum_delta ? `${parseFloat(retailer.sum_delta).toFixed(1)} %` : '0 %',
          totalSku: retailer.sum || 0,
          medianPercentage: retailer.prices?.p110 ? `${parseFloat(retailer.prices.p110).toFixed(1)} %` : '0 %',
          weekDynamic: retailer.last_delta ? `${parseFloat(retailer.last_delta).toFixed(1)}` : '-',
        });
        setRetailerImage(retailer.image || '');
      } else {
        setStats({
          discount: '0 %',
          totalSku: 0,
          medianPercentage: '0 %',
          weekDynamic: '-',
        });
        setRetailerImage('');
      }
    } catch (error) {
      console.error('Ошибка загрузки статистики ритейлера:', error);
      setError('Ошибка при загрузке статистики ритейлера.');
    }
  };

  const saveToLocalStore = (selectedRetailer, selectedCategory) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {};
      localStorage.setItem('user_data', JSON.stringify({
        ...userData,
        selected_retailer: selectedRetailer,
        selected_category: selectedCategory || null,
      }));
    } catch {
      console.error('Ошибка сохранения в localStorage');
    }
  };

  const CategoryTree = ({ categories, onSelect, selectedCategoryId }) => {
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
              onClick={() => {
                if (cat.hasChildren) {
                  toggleOpen(cat.id);
                } else {
                  onSelect(cat);
                  setIsCategoryOpen(false);
                  navigate(`/retailer/${retailerName}/category/${cat.id}`);
                }
              }}
              className={`cursor-pointer flex items-center space-x-1 hover:underline text-gray-800 dark:text-gray-100 ${cat.id === selectedCategoryId ? 'font-bold' : ''}`}
            >
              {cat.hasChildren && (
                <span className="text-xs">
                  {openIds.includes(cat.id) ? '▼' : '▶'}
                </span>
              )}
              <span>{cat.name}</span>
            </div>
            {cat.hasChildren && openIds.includes(cat.id) && cat.children.length > 0 && (
              <CategoryTree categories={cat.children} onSelect={onSelect} selectedCategoryId={selectedCategoryId} />
            )}
          </li>
        ))}
      </ul>
    );
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setIsCategoryOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const qParams = new URLSearchParams(location.search);
    if (qParams.has('search')) {
      setSelectedCategory(null);
      setCategoryStack([categoryOptionsTable]);
      setCurrentCategoriesTable(categoryOptionsTable);
      setSelectedPath([]);
    }
  }, [location.search, categoryOptionsTable]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // ИЗМЕНЕНИЕ: города из контекста, устанавливаем default если null
        if (!selectedCity) {
          const defaultCity = cities.find(city => city.id === DEFAULT_CITY_ID) || cities[0];
          if (defaultCity) setSelectedCity(defaultCity.id);
        }

        getRetailData();
        if (retailerName && retailerName.includes('_')) {
          const [id] = retailerName.split('_');
          if (id) {
            await fetchRetailerStats(selectedCity || DEFAULT_CITY_ID, id);
            // FIXED: проверка перед fetchCategories
            if (Object.keys(rawCategories).length === 0) {
              await fetchCategories(selectedCity || DEFAULT_CITY_ID, id);
            }
          } else {
            setError('Некорректный идентификатор ритейлера.');
          }
        } else {
          setError('Некорректный формат URL ритейлера.');
        }
      } catch (error) {
        console.error('Ошибка загрузки начальных данных:', error);
        setError('Ошибка при загрузке данных.');
      } finally {
        setLoading(false);
      }
    };

    if (retailerName) {
      fetchData();
    } else {
      setError('Ритейлер не указан.');
      setLoading(false);
    }
  }, [retailerName]); // Убрал selectedCity — оно из контекста, но fetch только при смене retailer

  const isSearch = queryParams.has('search');

  const breadcrumbs = [
    { 
      name: 'Рейтинг ритейлеров', 
      id: 'root',
      href: '/', 
      onClick: () => {
        setSearchResults([]);
        setSelectedPath([]);
        const qParams = new URLSearchParams(location.search);
        if (qParams.has('search')) {
          qParams.delete('search');
          navigate(`/?${qParams.toString()}`, { replace: true });
        } else {
          navigate('/');
        }
      }
    },
    { 
      name: retailerDisplayName || localStorage.getItem('retailerName') || 'Ритейлер', 
      id: 'retailer',
      href: null,
      clickable: false
    },
    ...(isSearch ? [{ name: `Поиск: "${queryParams.get('search')}"`, id: 'search', href: null, clickable: false }] : selectedPath.map((cat, index) => ({
      name: cat.name,
      id: cat.id,
      href: null,
      onClick: () => handleBreadcrumbClick(index),
      clickable: index < selectedPath.length - 1,
    }))),
  ];

  const safeSearchResults = searchResults || [];
  const totalPages = Math.ceil(safeSearchResults.length / itemsPerPage);
  const paginatedSearchResults = safeSearchResults.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage); // Для слайса

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} />
      <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-18">
        {error && (
          <div className="mb-4 p-4 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg">
            {error}
          </div>
        )}
        <div className="mb-6 flex justify-between items-center bg-white dark:bg-[#014252]">
          <div>
            <div className="flex items-center">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center">
                {retailerImage ? (
                  <img src={retailerImage} alt="Retailer logo" className="w-full h-full object-contain rounded-xl" />
                ) : (
                  <span className="text-white font-bold text-lg bg-[#eab308] w-full h-full flex items-center justify-center rounded-xl">
                    {retailerDisplayName ? retailerDisplayName[0] : ''}
                  </span>
                )}
              </div>
              <div className="py-[5px] pl-[5px]">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {retailerDisplayName || localStorage.getItem('retailerName') || 'Ритейлер'}
                </h1>
              </div>
            </div>
            <nav className="flex items-center mt-2 space-x-2 text-sm text-gray-600 dark:text-gray-400 mb-6">
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={crumb.id || index}>
                  {(crumb.href || (crumb.clickable && crumb.onClick)) ? (
                    <button
                      onClick={crumb.onClick || (() => navigate(crumb.href))}
                      className="hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {crumb.name}
                    </button>
                  ) : (
                    <span className="text-gray-900 dark:text-white font-medium">
                      {crumb.name}
                    </span>
                  )}
                  {index < breadcrumbs.length - 1 && (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>
          <div className="flex flex-wrap items-start gap-4 relative z-10 my-auto">
            <SearchBar />
            {!isSearch && (
              <>
                <div className="relative" ref={categoryRef}>
                  <div className="relative inline-block">
                    <button
                      onClick={() => setIsCategoryOpen(prev => !prev)}
                      className="pl-4 py-2 pr-10 border border-gray-300 h-[42px] dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#014252] transition-colors"
                    >
                      {selectedCategory?.name || 'Категории'}
                    </button>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                      </svg>
                    </div>
                  </div>
                  {isCategoryOpen && (
                    <div className="absolute left-0 mt-2 w-auto min-w-[200px] max-h-[300px] overflow-y-auto bg-white dark:bg-[#014252] border border-gray-300 dark:border-slate-600 rounded-lg shadow-lg p-3 z-20">
                      <h2 className="text-sm font-medium mb-2 text-gray-700 dark:text-white">
                        Выберите категорию
                      </h2>
                      {categoryOptions.length > 0 ? (
                        <CategoryTree
                          categories={categoryOptions}
                          onSelect={(category) => {
                            setSelectedCategory(category);
                            saveToLocalStore(selectedRetailer, category.id);
                            setIsCategoryOpen(false);
                            if (!category.hasChildren) {
                              navigate(`/retailer/${retailerName}/category/${category.id}`);
                            } else {
                              handleCategoryClick(category);
                            }
                          }}
                          selectedCategoryId={selectedCategory?.id}
                        />
                      ) : (
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Категории не найдены</p>
                      )}
                    </div>
                  )}
                </div>
                <div className="relative inline-block">
                  <select
                    value={selectedCity || ''}
                    onChange={(e) => setSelectedCityTest(e.target.value)}
                    className="px-4 py-2 h-[42px] border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none transition-colors duration-200"
                  >
                    {cities.length === 0 ? (
                      <option value="">Города не найдены</option>
                    ) : (
                      cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))
                    )}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                      <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                      </svg>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        
        {!isSearch && (
          <div className="flex items-center justify-start gap-[20px] pb-[30px]">
            <StatCard type="discount" value={stats.discount} label="Среднее отклонение" />
            <StatCard type="sku" value={stats.totalSku} label="Общее SKU" />
            <StatCard type="percentage" value={stats.medianPercentage} label="% Ниже медианы" />
            <StatCard type="dynamic" value={stats.weekDynamic} label="Динамика за 7 дней" />
          </div>
        )}
        
        {selectedPath.length > 0 && !isSearch && (
          <div className="mb-4 text-sm text-blue-600 dark:text-blue-400 flex flex-wrap gap-1 items-center">
            <button
              onClick={() => handleBreadcrumbClick(-1)}
              className="hover:underline"
            >
              Все категории
            </button>
            {selectedPath.slice(0, -1).map((cat, index) => (
              <span key={cat.id} className="flex items-center gap-1">
                <span>/</span>
                <button
                  onClick={() => handleBreadcrumbClick(index)}
                  className="hover:underline"
                >
                  {cat.name}
                </button>
              </span>
            ))}
            {selectedPath.length > 0 && (
              <span className="flex items-center gap-1">
                <span>/</span>
                <span className="font-medium">{selectedPath[selectedPath.length - 1].name}</span>
              </span>
            )}
          </div>
        )}
        {loading ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Загрузка...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg">
            {error}
          </div>
        ) : isSearch ? (
          safeSearchResults.length === 0 ? (
            <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
              Товары не найдены
            </div>
          ) : (
            <>
              <ProductTable 
                allProducts={safeSearchResults} // Добавлено: для сортировки
                products={paginatedSearchResults} // Слайс
              />
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </>
          )
        ) : currentCategoriesTable.length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Категории не найдены
          </div>
        ) : (
          <CategoryTable
            categories={currentCategoriesTable}
            onRowClick={handleCategoryClick}
            title="Категории"
          />
        )}
        <footer className="mt-16 py-8 border-t border-gray-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">ООО «ДАТА КОМПАС»</div>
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
    </div>
  );
};

export default RetailerDetailPage;