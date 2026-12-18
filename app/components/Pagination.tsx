type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
};

export function getPageNumbers(page: number, pageCount: number, maxButtons = 5) {
  if (pageCount <= maxButtons) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  if (page <= 3) {
    return Array.from({ length: maxButtons }, (_, i) => i + 1);
  }
  if (page >= pageCount - 2) {
    return Array.from({ length: maxButtons }, (_, i) => pageCount - maxButtons + 1 + i);
  }
  return Array.from({ length: maxButtons }, (_, i) => page - 2 + i);
}

export default function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  label = "users",
}: PaginationProps) {
  if (total <= 0) return null;

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const pages = getPageNumbers(page, pageCount);

  return (
    <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
      <p className="text-sm text-gray-600">
        {start}–{end} of <span className="font-medium">{total}</span> {label}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        {pages.map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              page === pageNum
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50"
            }`}
          >
            {pageNum}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page >= pageCount}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
