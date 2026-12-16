
import { useEffect, useMemo, useState } from "react";

function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = "No records found.",
  rowKey = "id",
  className = "",
  pageSize = 10,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(
    1,
    Math.ceil(data.length / pageSize)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;

    return data.slice(startIndex, startIndex + pageSize);
  }, [data, currentPage, pageSize]);

  const startRecord =
    data.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endRecord = Math.min(
    currentPage * pageSize,
    data.length
  );

  const changePage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <div className={`cms-table-wrapper ${className}`}>
      <table className="cms-table">
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th
                key={column.key ?? column.field ?? column.label ?? index}
                style={{ textAlign: column.align || "left" }}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="cms-table-message">
                Loading records...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="cms-table-message">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            paginatedData.map((row, index) => {
              const absoluteIndex = (currentPage - 1) * pageSize + index;

              return (
                <tr key={row[rowKey] ?? absoluteIndex}>
                  {columns.map((column, columnIndex) => (
                    <td
                      key={column.key ?? column.field ?? column.label ?? columnIndex}
                      style={{ textAlign: column.align || "left" }}
                    >
                      {column.render
                        ? column.render(row, absoluteIndex)
                        : row[column.field ?? column.key] ?? "-"}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {!loading && data.length > 0 && (
        <div className="cms-pagination">
          <div className="cms-pagination-info">
            Showing <strong>{startRecord}</strong> to{" "}
            <strong>{endRecord}</strong> of{" "}
            <strong>{data.length}</strong> records
          </div>

          <div className="cms-pagination-controls">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)}
            >
              Previous
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                type="button"
                key={page}
                className={currentPage === page ? "active" : ""}
                aria-current={currentPage === page ? "page" : undefined}
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => changePage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
