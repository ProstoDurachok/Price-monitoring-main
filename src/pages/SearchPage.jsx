import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { useSearch } from "../contexts/SearchContext";
import Header from "../components/Header";
import { SearchBar } from "../components/SearchBar.tsx";
import ProductTable from "../components/ProductTable";
import { Pagination } from "../components/Pagination";

const SearchPage = () => {
  const { searchResults } = useSearch();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const query = queryParams.get("search") || "";

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalPages = Math.ceil((searchResults || []).length / itemsPerPage);

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-[#012F3A] transition-colors duration-200">
      <Header />
      <div className="mx-8 px-4 py-4 bg-white dark:bg-[#014252] rounded-[6px] mb-18">
        <div className="mb-6 flex justify-between items-center bg-white dark:bg-[#014252]">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Результаты поиска: «{query}»
          </h1>
          <SearchBar />
        </div>

        {(searchResults || []).length === 0 ? (
          <div className="flex items-center justify-center min-h-[200px] text-center text-gray-600 dark:text-gray-400">
            Товары не найдены
          </div>
        ) : (
          <>
            <ProductTable
              products={searchResults.slice(
                (currentPage - 1) * itemsPerPage,
                currentPage * itemsPerPage
              )}
              currentPage={currentPage}
              onRowClick={(raw, name, median) => {
                console.log('Row clicked:', { raw, name, median }); // Замените на нужную логику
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
              <a
                href="#"
                className="hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                Политика конфиденциальности
              </a>
              <a
                href="#"
                className="hover:text-gray-900 dark:hover:text-white transition-colors"
              >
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