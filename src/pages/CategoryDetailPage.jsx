import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Header from '../components/Header';
import StatCard from '../components/StatCard';
import ProductTable from '../components/ProductTable';
import CategoryTable from '../components/CategoryTable';
import { useClickAway } from 'react-use';
import PriceChart from '../components/PriceChart';
import { Pagination } from '../components/Pagination';
import { useSearch } from '../contexts/SearchContext';
import { getCategories, getProducts, getSources } from '../api/api'; // Убрал getCities
import { useLocation as useLocationCtx } from '../contexts/LocationContext'; // Добавлено: LocationContext
import { SearchBar } from '../components/SearchBar.tsx'; // Импорт нормального SearchBar

const CategoryDetailPage = () => {
  const { retailerName, categorySlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const { searchResults, setSearchResults } = useSearch();
  const { cities, selectedCity, setSelectedCity } = useLocationCtx(); // ИЗМЕНЕНИЕ: из контекста

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [retailerId, setRetailerId] = useState('');
  const [retailerNameDisplay, setRetailerNameDisplay] = useState('');
  const [retailerImage, setRetailerImage] = useState('');
  const [showChart, setShowChart] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedChartData, setSelectedChartData] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialFetchDone, setInitialFetchDone] = useState(false);
  const [error, setError] = useState(null);
  const categoryRef = useRef(null);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoryStack, setCategoryStack] = useState([]);
  const [selectedPath, setSelectedPath] = useState([]);
  const [rawCategories, setRawCategories] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;
  const [stats, setStats] = useState({
    discount: '0 %',
    totalSku: 0,
    medianPercentage: '0 %',
    weekDynamic: '-',
  });

  const isSearch = queryParams.get('search');
  const searchValue = queryParams.get('search') || '';

  const sanitizeText = (text) => {
    return text ? text.replace(/&nbsp;|\u00A0|\s+/g, ' ').replace(/\.+/g, '').trim() : '';
  };

  const buildCategoryTree = useMemo(() => (flatList, parentId = null) => {
    return flatList
      .filter(cat => (cat.pid || null) === parentId)
      .map(cat => ({
        id: cat.id,
        name: sanitizeText(cat.children_titles || cat.name),
        hasChildren: cat.has_children === true,
        children: buildCategoryTree(flatList, cat.id),
      }));
  }, []);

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

  const findCategoryPath = (flatList, targetId, path = [], visited = new Set()) => {
    for (const cat of flatList) {
      if (visited.has(cat.id)) continue;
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
        const newVisited = new Set(visited);
        newVisited.add(cat.id);
        const childPath = findCategoryPath(flatList, targetId, currentPath, newVisited);
        if (childPath) return childPath;
      }
    }
    return null;
  };

  // ИЗМЕНЕНИЕ: используем setSelectedCity из контекста
  const setSelectedCityTest = (cityId) => {
    try {
      setSelectedCity(cityId);
      setSelectedPath([]);
      setCategoryStack([]);
      setRawCategories({});
      setChildCategories([]);
      setSelectedCategory(null);
      setProducts([]);
      // FIXED: проверка перед fetch
      if (Object.keys(rawCategories).length === 0 && retailerId) {
        fetchCategories(cityId, retailerId);
      }
      if (retailerId) {
        fetchRetailerStats(cityId, retailerId);
      }
    } catch {
      console.error('Error saving city to localStorage');
      setError('Ошибка при сохранении города.');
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

  const fetchCategories = async (cityId, sourceId) => {
    if (!cityId || !sourceId) {
      setError('Город или ритейлер не выбран.');
      return;
    }
    // FIXED: проверка на уже загруженные данные
    if (Object.keys(rawCategories).length > 0 && rawCategories[sourceId]) {
      return; // Не перезагружаем
    }
    try {
      const response = await getCategories(cityId, sourceId);
      const rawData = response.data?.data?.items;

      setRawCategories(rawData || {});

      if (!rawData || !Object.keys(rawData).length) {
        setCategoryOptions([]);
        setChildCategories([]);
        setCategoryStack([]);
        setSelectedPath([]);
        setSelectedCategory(null);
        setStats({
          discount: '0 %',
          totalSku: 0,
          medianPercentage: '0 %',
          weekDynamic: '-',
        });
        return;
      }

      const allValues = Object.values(rawData);
      const tree = buildCategoryTree(allValues);
      const treeTable = buildCategoryTreeTable(allValues);
      setCategoryOptions(tree);
      setCategoryStack([treeTable]);

      if (categorySlug && categorySlug !== '0') {
        const currentCategoryRaw = allValues.find(cat => cat.id === categorySlug);
        if (currentCategoryRaw) {
          const fullPath = findCategoryPath(allValues, categorySlug);
          if (fullPath) {
            setSelectedPath(fullPath);
            setSelectedCategory(fullPath[fullPath.length - 1]);
          }
          setStats({
            discount: currentCategoryRaw.sum_delta ? `${parseFloat(currentCategoryRaw.sum_delta).toFixed(1)} %` : '0 %',
            totalSku: currentCategoryRaw.sum || 0,
            medianPercentage: currentCategoryRaw.prices?.p110 ? `${parseFloat(currentCategoryRaw.prices.p110).toFixed(1)} %` : '0 %',
            weekDynamic: currentCategoryRaw.last_delta ? `${parseFloat(currentCategoryRaw.last_delta).toFixed(1)}` : '-',
          });
          if (currentCategoryRaw.has_children) {
            const childrenTable = buildCategoryTreeTable(allValues, categorySlug);
            setChildCategories(childrenTable);
          } else {
            setChildCategories([]);
          }
        } else {
          setSelectedPath([]);
          setSelectedCategory(null);
          setChildCategories(treeTable);
          setStats({
            discount: '0 %',
            totalSku: 0,
            medianPercentage: '0 %',
            weekDynamic: '-',
          });
        }
      } else {
        setChildCategories(treeTable);
        setSelectedPath([]);
        setSelectedCategory(null);
        setStats({
          discount: '0 %',
          totalSku: 0,
          medianPercentage: '0 %',
          weekDynamic: '-',
        });
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setError('Ошибка при загрузке категорий.');
      setSelectedPath([]);
      setCategoryStack([]);
      setRawCategories({});
      setChildCategories([]);
      setSelectedCategory(null);
    }
  };

  const fetchProducts = async (page = 1) => {
    if (childCategories.length > 0) return;
    setIsLoading(true);
    setError(null);
    try {
      if (searchResults.length > 0 && isSearch) {
        setProducts(searchResults);
        setTotalPages(Math.ceil(searchResults.length / itemsPerPage));
        setInitialFetchDone(true);
        return;
      }

      const response = await getProducts(
        selectedCity, // ИЗМЕНЕНИЕ: из контекста
        retailerId,
        categorySlug !== '0' ? categorySlug : undefined
      );

      if (response.data?.data?.items) {
        setProducts(response.data.data.items);
        setTotalPages(Math.ceil(response.data.data.count / itemsPerPage));
        setInitialFetchDone(true);
      } else {
        setProducts([]);
        setTotalPages(1);
        setError('Товары не найдены для выбранной категории.');
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setError('Произошла ошибка при загрузке товаров. Попробуйте позже.');
    } finally {
      setIsLoading(false);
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
    setRetailerNameDisplay(name);
    localStorage.setItem('retailerName', name);
    localStorage.setItem('user_data', JSON.stringify({
      ...JSON.parse(localStorage.getItem('user_data') || '{}'),
      selected_retailer: id,
    }));
  };

  const getCategoryName = async () => {
    if (!categorySlug || categorySlug === '0') {
      setStats({
        discount: '0 %',
        totalSku: 0,
        medianPercentage: '0 %',
        weekDynamic: '-',
      });
      return;
    }
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/categories/get`, {
        params: {
          token: process.env.REACT_APP_API_TOKEN,
          page: 1,
          limit: 10,
          category_id: categorySlug,
        },
        timeout: 10000,
      });
      const category = response.data.data.category;
      setStats({
        discount: category.sum_delta ? `${parseFloat(category.sum_delta).toFixed(1)} %` : '0 %',
        totalSku: category.sum || 0,
        medianPercentage: category.prices?.p110 ? `${parseFloat(category.prices.p110).toFixed(1)} %` : '0 %',
        weekDynamic: category.last_delta ? `${parseFloat(category.last_delta).toFixed(1)}` : '-',
      });
    } catch (err) {
      console.error('Error fetching category name:', err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // ИЗМЕНЕНИЕ: города из контекста, устанавливаем default если null
        if (!selectedCity && cities.length > 0) {
          const defaultCity = cities[0];
          setSelectedCity(defaultCity.id);
        }

        getRetailData();
        if (retailerId) {
          await Promise.all([
            // FIXED: проверка перед fetchCategories
            ...(Object.keys(rawCategories).length === 0 ? [fetchCategories(selectedCity, retailerId)] : []),
            fetchRetailerStats(selectedCity, retailerId),
            getCategoryName(),
            !isSearch && fetchProducts(currentPage),
          ]);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
        setError('Произошла ошибка при загрузке данных. Попробуйте позже.');
      } finally {
        setIsLoading(false);
        setInitialFetchDone(true);
      }
    };

    if (retailerName && retailerName.includes('_')) {
      fetchData();
    } else {
      setError('Некорректный формат URL ритейлера.');
      setIsLoading(false);
      setInitialFetchDone(true);
    }
  }, [retailerName, categorySlug, retailerId, isSearch]); // Зависимости

  useEffect(() => {
    if (currentPage !== 1 && childCategories.length === 0 && !isSearch) {
      fetchProducts(currentPage);
    }
  }, [currentPage]);

  useEffect(() => {
    if (searchResults.length > 0 && isSearch) {
      setProducts(searchResults);
      setTotalPages(Math.ceil(searchResults.length / itemsPerPage));
      setSelectedPath([]);
      setChildCategories([]);
      setIsLoading(false);
      setError(null);
      setInitialFetchDone(true);
    }
  }, [searchResults, isSearch]);

  const handleProductClick = (items, name, median) => {
    const parsedItems = items.map((child) => {
      const price = parseFloat(child.sale) > 0 ? parseFloat(child.sale) : parseFloat(child.current);
      const isPromo = parseFloat(child.sale) > 0;
      return {
        network: child.resource?.brand?.name || child.resource?.name || 'Сеть',
        value: price,
        isPromo,
      };
    });
    setSelectedProduct({ name });
    setSelectedChartData(parsedItems);
    setShowChart(true);
  };

  const handleCategoryClick = (category) => {
    if (!rawCategories || Object.keys(rawCategories).length === 0) {
      setError('Нет данных для подкатегорий. Перезагрузите страницу.');
      return;
    }

    const allValues = Object.values(rawCategories);
    setSelectedCategory(category);
    if (category.children?.length > 0 || category.hasChildren) {
      const newStackItem = buildCategoryTreeTable(allValues, category.id);
      setCategoryStack(prev => [...prev, newStackItem]);
      setChildCategories(newStackItem);
      setProducts([]);
      setError(null);
      setSelectedPath(prev => [...prev, category]);
      setStats({
        discount: category.discount,
        totalSku: category.totalSku,
        medianPercentage: category.medianPercentage,
        weekDynamic: category.weekDynamic,
      });
      navigate(`/retailer/${retailerName}/category/${category.id}`);
    } else {
      setSelectedPath(prev => [...prev, category]);
      navigate(`/retailer/${retailerName}/category/${category.id}`);
    }
  };

  const handleBreadcrumbClick = (index) => {
    if (index === -1) {
      setSelectedCategory(null);
      const rootStack = categoryStack[0] || [];
      setChildCategories(rootStack);
      setCategoryStack([rootStack]);
      setSelectedPath([]);
      setStats({
        discount: '0 %',
        totalSku: 0,
        medianPercentage: '0 %',
        weekDynamic: '-',
      });
      setProducts([]);
      navigate(`/retailer/${retailerName}/category/0`);
      setRetailerImage('');
    } else if (index < selectedPath.length - 1) {
      const newStack = categoryStack.slice(0, index + 1);
      const newPath = selectedPath.slice(0, index + 1);
      setCategoryStack(newStack);
      setChildCategories(newStack[newStack.length - 1] || []);
      setSelectedPath(newPath);
      const parentCategory = newPath[newPath.length - 1];
      setSelectedCategory(parentCategory);
      setStats({
        discount: parentCategory.discount,
        totalSku: parentCategory.totalSku,
        medianPercentage: parentCategory.medianPercentage,
        weekDynamic: parentCategory.weekDynamic,
      });
      setProducts([]);
      navigate(`/retailer/${retailerName}/category/${parentCategory.id}`);
    }
  };

  const CategoryTree = ({ categories, onSelect }) => {
    const [openIds, setOpenIds] = useState([]);

    const toggleOpen = (id) => {
      setOpenIds(prev => (prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]));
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
                  setCurrentPage(1);
                  setIsCategoryOpen(false);
                  navigate(`/retailer/${retailerName}/category/${cat.id}`);
                }
              }}
              className={`cursor-pointer flex items-center space-x-1 hover:underline text-gray-800 dark:text-gray-100 ${selectedCategory?.id === cat.id ? 'font-bold' : ''}`}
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

  useClickAway(categoryRef, () => {
    setIsCategoryOpen(false);
  });

  const breadcrumbs = [
    {
      name: 'Рейтинг ритейлеров',
      id: 'root',
      href: '/',
      onClick: () => {
        setSearchResults([]);
        setSelectedPath([]);
        navigate('/');
      },
    },
    { 
      name: retailerNameDisplay || localStorage.getItem('retailerName') || 'Ритейлер', 
      id: 'retailer',
      href: `/retailer/${retailerName}`,
      onClick: () => {
        setSelectedPath([]);
        navigate(`/retailer/${retailerName}`);
      }
    },
    ...(isSearch 
      ? [{ name: `Поиск по "${searchValue}"`, id: 'search', clickable: false }]
      : selectedPath.map((cat, index) => ({
          name: cat.name,
          id: cat.id,
          href: null,
          onClick: () => handleBreadcrumbClick(index),
          clickable: index < selectedPath.length - 1,
        }))
    ),
  ];

  const paginatedProducts = products.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage); // Для слайса

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header selectedRetailer={retailerId} />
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
                    {retailerNameDisplay ? retailerNameDisplay[0] : ''}
                  </span>
                )}
              </div>
              <div className="py-[5px] pl-[5px]">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{retailerNameDisplay}</h1>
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
                    <span className="text-gray-900 dark:text-white font-medium">{crumb.name}</span>
                  )}
                  {index < breadcrumbs.length - 1 && <ChevronRight className="h-4 w-4" />}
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
                      <svg className="fill-current h-4 w-4" viewBox="0 0 20 20">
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
                          onSelect={handleCategoryClick}
                        />
                      ) : (
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Категории не найдены</p>
                      )}
                    </div>
                  )}
                </div>
                <div className="relative inline-block">
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCityTest(e.target.value)}
                    className="px-4 py-2 h-[42px] border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-[#014252] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none transition-colors duration-200"
                  >
                    {cities.map((city) => (
                      <option key={city.id} value={city.id}>{city.name}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-700 dark:text-gray-300">
                    <svg className="fill-current h-4 w-4" viewBox="0 0 20 20">
                      <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                    </svg>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-start gap-[20px] pb-[30px]">
          <StatCard type="discount" value={stats.discount} label="Среднее отклонение" />
          <StatCard type="sku" value={stats.totalSku} label="Общее SKU" />
          <StatCard type="percentage" value={stats.medianPercentage} label="% Ниже медианы" />
          <StatCard type="dynamic" value={stats.weekDynamic} label="Динамика за 7 дней" />
        </div>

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

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Загрузка...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center min-h-[200px] text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg">
            {error}
          </div>
        ) : childCategories.length > 0 ? (
          <CategoryTable categories={childCategories} onRowClick={handleCategoryClick} title="Дочерние категории" />
        ) : !initialFetchDone ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Загрузка...
          </div>
        ) : products.length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Товары не найдены для выбранной категории.
          </div>
        ) : (
          <>
            <ProductTable
              allProducts={products} // Добавлено: весь массив для сортировки
              products={paginatedProducts} // Слайс
              onRowClick={handleProductClick}
              currentPage={currentPage}
            />
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
          </>
        )}

        {showChart && (
          <PriceChart
            isOpen={showChart}
            onClose={() => setShowChart(false)}
            data={selectedChartData}
            title={selectedProduct?.name}
            median={selectedProduct ? parseFloat(products.find(p => p.name === selectedProduct.name)?.mid_delta) : 0}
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

export default CategoryDetailPage;