import { useEffect, useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import { fetchWebsiteSettingsRecords } from "../../services/settingsService";
import "../../styles/user-management.css";
import "../../styles/website-settings.css";

const PAGE_SIZE = 10;

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB").format(date).replaceAll("/", "-");
}

export default function WebsiteSettingsManagement() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({ field: "id", direction: "ascending" });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchWebsiteSettingsRecords()
      .then((response) => {
        if (active) {
          if (!Array.isArray(response.data)) {
            throw new Error("Website Settings list response is invalid.");
          }
          setRecords(response.data);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load Website Settings."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleRecords = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return records
      .filter((record) =>
        [
          record.last_updated_on,
          record.admin_name,
          record.edit_date,
        ].some((value) => String(value || "").toLocaleLowerCase().includes(term))
      )
      .sort((left, right) => {
        const leftValue = left[sort.field] ?? "";
        const rightValue = right[sort.field] ?? "";
        const comparison = String(leftValue).localeCompare(String(rightValue), undefined, {
          numeric: true,
          sensitivity: "base",
        });
        return sort.direction === "ascending" ? comparison : -comparison;
      });
  }, [records, search, sort]);

  const pageCount = Math.max(1, Math.ceil(visibleRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedRecords = visibleRecords.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const startRecord = visibleRecords.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;
  const endRecord = Math.min(currentPage * PAGE_SIZE, visibleRecords.length);

  const toggleSort = (field) => {
    setSort((current) => ({
      field,
      direction:
        current.field === field && current.direction === "ascending"
          ? "descending"
          : "ascending",
    }));
    setPage(1);
  };

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Website Setting"
          description="Review the saved website configuration and open its original add or edit workflow."
          actions={
            <Button type="button" onClick={() => navigate("/admin/menu/3/add")}>
              Add
            </Button>
          }
        />

        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}

        <section className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>Website Setting</h2>
              <p>{visibleRecords.length} record(s) found</p>
            </div>
            <div className="user-form-field master-search">
              <label htmlFor="website-settings-search">Search</label>
              <input
                id="website-settings-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search Website Settings"
              />
            </div>
          </div>

          {loading ? (
            <div className="user-loading" role="status">Loading Website Settings...</div>
          ) : error ? (
            <div className="user-empty">
              <h3>Website Settings could not be loaded.</h3>
              <p>Correct the request error before continuing.</p>
            </div>
          ) : visibleRecords.length === 0 ? (
            <div className="user-empty">
              <h3>No Website Settings records found.</h3>
              <p>Use Add to create the initial configuration record.</p>
            </div>
          ) : (
            <>
              <div className="user-table-wrapper">
                <table className="user-table website-settings-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>
                        <button type="button" onClick={() => toggleSort("last_updated_on")}>
                          Last Updated
                        </button>
                      </th>
                      <th>
                        <button type="button" onClick={() => toggleSort("admin_name")}>
                          Created By
                        </button>
                      </th>
                      <th>
                        <button type="button" onClick={() => toggleSort("edit_date")}>
                          Created Date
                        </button>
                      </th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRecords.map((record, index) => (
                      <tr key={record.id}>
                        <td>{startRecord + index}</td>
                        <td>{formatDate(record.last_updated_on)}</td>
                        <td>{record.admin_name || "—"}</td>
                        <td>{formatDate(record.edit_date)}</td>
                        <td>
                          <Button
                            type="button"
                            variant="secondary"
                            icon={<Pencil size={14} aria-hidden="true" />}
                            onClick={() =>
                              navigate(`/admin/menu/3/edit/${encodeURIComponent(record.id)}`)
                            }
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="cms-pagination">
                <div className="cms-pagination-info">
                  Showing <strong>{startRecord}</strong> to <strong>{endRecord}</strong> of{" "}
                  <strong>{visibleRecords.length}</strong> records
                </div>
                <div className="cms-pagination-controls">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    Previous
                  </button>
                  <span aria-current="page">{currentPage} / {pageCount}</span>
                  <button
                    type="button"
                    disabled={currentPage >= pageCount}
                    onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </ModulePageLayout>
  );
}
