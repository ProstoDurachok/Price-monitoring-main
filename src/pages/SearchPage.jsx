import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { useSearch } from "../contexts/SearchContext";
import { useLocation as useLocationCtx } from "../contexts/LocationContext"; // Добавлено: LocationContext
import Header from "../components/Header";
import { SearchBar } from "../components/SearchBar.tsx";
import ProductTable from "../components/ProductTable";
import { Pagination } from "../components/Pagination";

const SearchPage = () => {
  const { searchResults } = useSearch();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const query = queryParams.get("search") || "";
  const { cities, selectedCity, setSelectedCity } = useLocationCtx(); // Добавлено: из контекста

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ФИКС: Извлекаем items из data, если searchResults — объект API
  const products = Array.isArray(searchResults) 
    ? searchResults 
    : (searchResults?.data?.items || []);

  const totalPages = Math.ceil(products.length / itemsPerPage);

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header />
      <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-8">
        <div className="mb-6 flex justify-between items-center bg-white dark:bg-[#014252]">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Результаты поиска: «{query}»
          </h1>
          <div className="flex items-center space-x-4">
            <SearchBar />
            {/* Добавлено: Выбор города как в других страницах */}
            <div className="relative inline-block">
              <select
                value={selectedCity || ''}
                onChange={(e) => setSelectedCity(e.target.value)}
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
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {products.length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Товары не найдены
          </div>
        ) : (
          <>
            <ProductTable
              allProducts={products}
              currentPage={currentPage}
              onRowClick={(raw, name, median) => {
                console.log('Row clicked:', { raw, name, median }); // Логика клика
              }}
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}

        <footer className="mt-16 py-8 border-t border-gray-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500 dark:text-gray-400">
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
    </div>
  );
};

export default SearchPage;