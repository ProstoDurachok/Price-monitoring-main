import React, { useState, useEffect, useRef } from 'react';
import { useClickAway } from 'react-use';
import { useParams, Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import Header from '../components/Header';
import { getCategories, getSources, getCities } from '../api/api';
import StatCard from '../components/StatCard';
import CategoryTable from '../components/CategoryTable';
import { useTheme } from '../contexts/ThemeContext';
import LogoImg from '../assets/logoImg.svg';
import LogoImgWhite from '../assets/logoImgWhite.svg';
import Logo from '../assets/logo.svg';
import LogoWhite from '../assets/logoWhite.svg';
import { SearchBar } from '../components/SearchBar.tsx';
import { useNavigate } from 'react-router-dom';

const RetailerDetailPage = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { retailerName } = useParams();
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(null);
  const [selectedRetailer, setSelectedRetailer] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [retailerId, setRetailerId] = useState('');
  const [retailerDisplayName, setRetailerDisplayName] = useState('');
  const [cities, setCities] = useState([]);
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const filterCity = queryParams.get('city');
  const filterSource = queryParams.get('source');
  const categoryRef = useRef(null);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoryOptionsTable, setCategoryOptionsTable] = useState([]);
  const [categoryStack, setCategoryStack] = useState([]);
  const [currentCategories, setCurrentCategories] = useState([]);
  const [currentCategoriesTable, setCurrentCategoriesTable] = useState([]);
  const [selectedPath, setSelectedPath] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    discount: '0%',
    totalSku: 0,
    medianPercentage: '0%',
    weekDynamic: '-'
  });

  const DEFAULT_CITY_ID = '89724176-7911-4116-b035-fb79aafaa41f'; // Москва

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
        children: buildCategoryTree(flatList, cat.id)
      }));
  };

  const buildCategoryTreeTable = (flatList, parentId = null) => {
    return flatList
      .filter(cat => (cat.pid || null) === parentId)
      .map(cat => ({
        id: cat.id,
        name: sanitizeText(cat.children_titles || cat.name),
        discount: cat.sum_delta ? `${parseFloat(cat.sum_delta).toFixed(1)}%` : '0%',
        weekDynamic: cat.last_delta ? `${cat.last_delta >= 0 ? '+' : ''}${parseFloat(cat.last_delta).toFixed(1)}` : '-',
        totalSku: cat.sum || 0,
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
          cat.prices?.p250 || 0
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
          cat.prices?.p250_k || 0
        ],
        children: buildCategoryTreeTable(flatList, cat.id)
      }));
  };

  const handleBreadcrumbClick = (index) => {
    if (index === -1) {
      setCurrentCategories(categoryOptions);
      setCurrentCategoriesTable(categoryOptionsTable);
      setCategoryStack([categoryOptions]);
      setSelectedPath([]);
      setSelectedCategory(null);
    } else {
      const newStack = categoryStack.slice(0, index + 1);
      const newPath = selectedPath.slice(0, index + 1);
      setCurrentCategories(categoryStack[index]);
      setCurrentCategoriesTable(categoryStack[index]);
      setCategoryStack(newStack);
      setSelectedPath(newPath);
      setSelectedCategory(newPath[newPath.length - 1]);
    }
  };

  const setSelectedCityTest = (city) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {};
      localStorage.setItem('user_data', JSON.stringify({
        ...userData,
        selected_city: city.id
      }));
      setSelectedCity(city.id);
      fetchRetailerStats(city.id, retailerId);
      fetchCategories(city.id, retailerId);
    } catch {
      console.error('Error saving city to localStorage');
    }
  };

  const handleCategoryClick = (category) => {
    if (category.hasChildren && category.children?.length > 0) {
      setCategoryStack(prev => [...prev, category.children]);
      setCurrentCategories(category.children);
      setCurrentCategoriesTable(category.children);
      setSelectedPath(prev => [...prev, category]);
      setSelectedCategory(category);
    } else {
      setSelectedCategory(category);
      saveToLocalStore(selectedRetailer, category.id);
      navigate(`/retailer/${retailerName}/category/${category.id}`);
    }
  };

  const getRetailData = () => {
    const [id, name] = retailerName.split('_');
    setRetailerId(id);
    setSelectedRetailer(id);
    setRetailerDisplayName(name);
    localStorage.setItem('retailerName', name);
  };

  const fetchCategories = async (cityId, sourceId) => {
    try {
      setLoading(true);
      setCurrentCategories([]);
      setCurrentCategoriesTable([]);
      console.log('Fetching categories with params:', { filter_city: cityId, filter_source: sourceId }); // Отладка
      const response = await getCategories(cityId, sourceId);
      console.log('Categories API response:', response.data); // Отладка
      const rawData = response.data?.data?.items;

      if (!rawData || Object.keys(rawData).length === 0) {
        console.warn('No categories returned from API');
        setCategoryOptions([]);
        setCategoryOptionsTable([]);
        setCurrentCategories([]);
        setCurrentCategoriesTable([]);
        setCategoryStack([]);
        setSelectedPath([]);
        return;
      }

      const allValues = Object.values(rawData);
      const tree = buildCategoryTree(allValues);
      const treeTable = buildCategoryTreeTable(allValues);
      setCategoryOptions(tree);
      setCategoryOptionsTable(treeTable);
      setCurrentCategories(tree);
      setCurrentCategoriesTable(treeTable);
      setCategoryStack([tree]);
      setSelectedPath([]);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRetailerStats = async (cityId, sourceId) => {
    try {
      console.log('Fetching retailers with params:', { cityId }); // Отладка
      const response = await getSources(cityId);
      console.log('Retailers API response:', response.data); // Отладка
      const retailer = response.data.data.items.find(item => item.id === sourceId);
      if (retailer) {
        setStats({
          discount: `${retailer.sum_delta ? parseFloat(retailer.sum_delta).toFixed(1) : 0}%`,
          totalSku: retailer.sum || 0,
          medianPercentage: retailer.prices?.p110 ? `${parseFloat(retailer.prices.p110).toFixed(1)}%` : '0%',
          weekDynamic: retailer.last_delta ? `${retailer.last_delta >= 0 ? '+' : ''}${parseFloat(retailer.last_delta).toFixed(1)}` : '-'
        });
      } else {
        console.warn('Retailer not found for ID:', sourceId);
      }
    } catch (error) {
      console.error('Error fetching retailer stats:', error);
    }
  };

  const saveToLocalStore = (selectedRetailer, selectedCategory) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user_data')) || {};
      localStorage.setItem('user_data', JSON.stringify({
        ...userData,
        selected_retailer: selectedRetailer,
        selected_category: selectedCategory || null
      }));
    } catch {
      console.error('Error saving to localStorage');
    }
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
              onClick={() => cat.hasChildren ? toggleOpen(cat.id) : onSelect(cat)}
              className={`cursor-pointer flex items-center space-x-1 hover:underline text-gray-800 dark:text-gray-100 ${selectedCategory?.id === cat.id ? 'font-bold' : ''}`}
            >
              {cat.hasChildren && (
                <span className="text-xs">
                  {openIds.includes(cat.id) ? '▼' : '▶'}
                </span>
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const citiesResponse = await getCities();
        console.log('Cities API response:', citiesResponse.data); // Отладка
        const cityList = citiesResponse.data.data.items.map(city => ({
          id: city.id,
          name: city.name
        }));

        console.log('Fetched cities:', cityList); // Отладка
        setCities(cityList);

        const userData = JSON.parse(localStorage.getItem('user_data')) || {};
        const defaultCity = cityList.find(city => city.id === userData.selected_city) ||
                           cityList.find(city => city.id === DEFAULT_CITY_ID) ||
                           cityList[0];
        setSelectedCity(defaultCity?.id || DEFAULT_CITY_ID);

        getRetailData();
        if (retailerId) {
          await fetchRetailerStats(defaultCity?.id || DEFAULT_CITY_ID, retailerId);
          await fetchCategories(defaultCity?.id || DEFAULT_CITY_ID, retailerId);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
        setLoading(false);
      }
    };

    if (retailerName) {
      fetchData();
    }
  }, [retailerName, retailerId]);

  useClickAway(categoryRef, () => {
    setIsCategoryOpen(false);
  });

  const breadcrumbs = [
    { name: 'Рейтинг ритейлеров', href: '/' },
    { name: retailerDisplayName || localStorage.getItem('retailerName') || '', href: null }
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />
      
      <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-18">
        {/* Page Header */}
        <div className="mb-6 flex justify-between items-center bg-white dark:bg-[#014252]">
          <div>
            <div className="flex items-center">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: '#eab308' }}
              >
                {retailerDisplayName ? retailerDisplayName.split('')[0] : ''}
              </div>
              <div className="py-[5px] pl-[5px]">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {retailerDisplayName}
                </h1>
              </div>
            </div>
            <nav className="flex items-center mt-2 space-x-2 text-sm text-gray-600 dark:text-gray-400 mb-6">
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={index}>
                  {crumb.href ? (
                    <Link
                      to={crumb.href}
                      className="hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {crumb.name}
                    </Link>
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
                onChange={(e) => setSelectedCityTest({ id: e.target.value, name: cities.find(city => city.id === e.target.value)?.name })}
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
          </div>
        </div>

        {/* Карточки статистики */}
        <div className="flex items-center justify-start gap-[20px] pb-[30px]">
          <StatCard type="discount" value={stats.discount} label="Среднее отклонение" />
          <StatCard type="sku" value={stats.totalSku} label="Общее SKU" />
          <StatCard type="percentage" value={stats.medianPercentage} label="% Ниже медианы" />
          <StatCard type="dynamic" value={stats.weekDynamic} label="Динамика за 7 дней" />
        </div>

        {/* Секция для отображения всех городов */}
       

        {categoryStack.length > 1 && (
          <div className="mb-4 text-sm text-blue-600 dark:text-blue-400 flex flex-wrap gap-1 items-center">
            <button
              onClick={() => handleBreadcrumbClick(-1)}
              className="hover:underline"
            >
              Все категории
            </button>
            {selectedPath.map((cat, index) => (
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
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Загрузка...
          </div>
        ) : currentCategoriesTable.length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Категории не найдены
          </div>
        ) : (
          <CategoryTable
            categories={currentCategoriesTable}
            onRowClick={handleCategoryClick}
            title="Динамика медиан"
          />
        )}
      </div>

      <footer className="py-8 mx-8 bg-[#F8F8F8] dark:bg-[#012F3A]">
        <Link to="/" className="flex items-center space-x-2 pb-6">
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
        </Link>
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
      </footer>
    </div>
  );
};

export default RetailerDetailPage;