export const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  const maxButtons = 7; // максимум кнопок с номерами страниц (включая крайние)
  
  if (totalPages === 0) return null;

  const getPageNumbers = () => {
    let pages = [];

    if (totalPages <= maxButtons) {
      // Показываем все страницы
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      // Всегда показываем первую и последнюю страницы
      const leftSide = Math.max(2, currentPage - 2);
      const rightSide = Math.min(totalPages - 1, currentPage + 2);

      pages.push(1);

      if (leftSide > 2) pages.push('left-ellipsis');

      for (let i = leftSide; i <= rightSide; i++) pages.push(i);

      if (rightSide < totalPages - 1) pages.push('right-ellipsis');

      pages.push(totalPages);
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div className="flex justify-center items-center gap-2 mt-6 flex-wrap">
      <button
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        className="px-3 py-1 rounded bg-gray-300 dark:bg-gray-700 disabled:opacity-50"
      >
        Назад
      </button>

      {pages.map((page, idx) =>
        page === 'left-ellipsis' || page === 'right-ellipsis' ? (
          <span key={page + idx} className="px-2 select-none">…</span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`px-3 py-1 rounded ${
              page === currentPage
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {page}
          </button>
        )
      )}

      <button
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage === totalPages}
        className="px-3 py-1 rounded bg-gray-300 dark:bg-gray-700 disabled:opacity-50"
      >
        Далее
      </button>
    </div>
  );
};
