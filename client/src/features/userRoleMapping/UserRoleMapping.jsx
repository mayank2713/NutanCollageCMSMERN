
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import ModulePageLayout from '../../components/common/ModulePageLayout';
import Button from '../../components/common/Button';
import api from '../../services/api';
import '../../styles/user-management.css';

const PAGE_SIZE = 100;

const userName = (user) =>
  [user?.admin_fname, user?.admin_lname].filter(Boolean).join(' ').trim() ||
  user?.admin_username || '—';

export default function UserRoleMapping() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilters = {
    roleId: searchParams.get('roleId') || '',
    status: searchParams.get('status') || '',
  };

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [userFilters, setUserFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [currentPage, setCurrentPage] = useState(
    Math.max(1, Number(searchParams.get('page')) || 1)
  );

  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: PAGE_SIZE,
    totalRecords: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async (filters, page) => {
    setLoading(true);
    setError('');

    try {
      const params = { page };

      if (filters.roleId) params.roleId = filters.roleId;
      if (filters.status !== '') params.status = filters.status;

      const response = await api.get('/user-role-mapping/users', {
        params,
      });

      setUsers(response.data?.data || []);
      setPagination(response.data?.pagination || {
        currentPage: page,
        perPage: PAGE_SIZE,
        totalRecords: 0,
        totalPages: 0,
      });

      const next = new URLSearchParams();

      if (filters.roleId) next.set('roleId', filters.roleId);
      if (filters.status !== '') next.set('status', filters.status);
      if (page > 1) next.set('page', String(page));

      setSearchParams(next, { replace: true });
    } catch (err) {
      setUsers([]);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load users.'
      );
    } finally {
      setLoading(false);
    }
  }, [setSearchParams]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const response = await api.get('/user-role-mapping/options');

        if (active) {
          setRoles(response.data?.data?.roles || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            err.message ||
            'Unable to load role filters.'
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    loadUsers(appliedFilters, currentPage);
  }, [loadUsers, appliedFilters, currentPage]);

  const returnTo = `${location.pathname}${location.search}`;

  const handleSearch = () => {
    setCurrentPage(1);
    setAppliedFilters({ ...userFilters });
  };

  const clearFilters = () => {
    const cleared = { roleId: '', status: '' };
    setUserFilters(cleared);
    setCurrentPage(1);
    setAppliedFilters(cleared);
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);
  const perPage = pagination.perPage || PAGE_SIZE;

  const startRecord = pagination.totalRecords
    ? (currentPage - 1) * perPage + 1
    : 0;

  const endRecord = Math.min(
    currentPage * perPage,
    pagination.totalRecords
  );

  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  ).filter((page) =>
    page === 1 ||
    page === totalPages ||
    Math.abs(page - currentPage) <= 2
  );

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <div className="user-management-header">
          <div className="user-management-title">
            <h1>User &amp; Role Mapping</h1>
            <p>Select a user to view and manage their role mappings.</p>
          </div>
        </div>

        {error && (
          <div className="user-alert user-alert-error">{error}</div>
        )}

        <div className="user-filter-card">
          <div className="user-table-heading">
            <div>
              <h2>User Search</h2>
              <p>Search users by role and account status.</p>
            </div>
          </div>

          <div className="user-form-grid">
            <div className="user-form-field">
              <label>Level / Role</label>
              <select
                value={userFilters.roleId}
                onChange={(e) =>
                  setUserFilters((previous) => ({
                    ...previous,
                    roleId: e.target.value,
                  }))
                }
              >
                <option value="">--SELECT LEVEL/ROLE--</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.upm_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="user-form-field">
              <label>Status</label>
              <select
                value={userFilters.status}
                onChange={(e) =>
                  setUserFilters((previous) => ({
                    ...previous,
                    status: e.target.value,
                  }))
                }
              >
                <option value="">--Search by Status--</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>

            <div className="user-form-actions">
              <Button
                type="button"
                onClick={handleSearch}
                disabled={loading}
              >
                Search
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={clearFilters}
                disabled={loading}
              >
                Clear
              </Button>
            </div>
          </div>
        </div>

        <div className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>User List</h2>
              <p>{pagination.totalRecords} user(s) found</p>
            </div>
          </div>

          {loading ? (
            <div className="user-loading">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="user-empty">
              <h3>No users found</h3>
              <p>No user records match the selected filters.</p>
            </div>
          ) : (
            <>
              <div className="user-table-wrapper">
                <table className="user-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Name</th>
                      <th>Designation</th>
                      <th>User Code</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>User Level / Role</th>
                      <th>Last Modified By</th>
                      <th>Last Modified Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((user, index) => (
                      <tr key={user.admin_id}>
                        <td>{startRecord + index}</td>
                        <td className="user-name-cell">
                          {userName(user)}
                        </td>
                        <td>{user.designation_name || '—'}</td>
                        <td>{user.admin_username || '—'}</td>
                        <td>{user.admin_email || '—'}</td>
                        <td>{user.admin_mobile || '—'}</td>
                        <td>{user.upm_name || '—'}</td>
                        <td>
                          {user.edited_name || user.admin_name || '—'}
                        </td>
                        <td>
                          {user.admin_edit_date
                            ? new Date(user.admin_edit_date).toLocaleString('en-IN')
                            : user.admin_add_date
                              ? new Date(user.admin_add_date).toLocaleString('en-IN')
                              : '—'}
                        </td>
                        <td>
                          <span
                            className={`user-status ${
                              Number(user.admin_status) === 1
                                ? 'user-status-active'
                                : 'user-status-inactive'
                            }`}
                          >
                            {Number(user.admin_status) === 1
                              ? 'Active'
                              : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <Button
                            size="small"
                            variant="secondary"
                            onClick={() =>
                              navigate(
                                `/admin/user-role-mapping/${user.admin_id}`,
                                { state: { returnTo, user } }
                              )
                            }
                          >
                            View Mapping
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="cms-pagination">
                <div className="cms-pagination-info">
                  Showing <strong>{startRecord}</strong> to{' '}
                  <strong>{endRecord}</strong> of{' '}
                  <strong>{pagination.totalRecords}</strong> records
                </div>

                <div className="cms-pagination-controls">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || loading}
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                  >
                    Previous
                  </button>

                  {pageNumbers.map((page, index) => (
                    <span key={page}>
                      {index > 0 && page - pageNumbers[index - 1] > 1 && (
                        <span className="pagination-ellipsis">...</span>
                      )}

                      <button
                        type="button"
                        className={currentPage === page ? 'active' : ''}
                        aria-current={
                          currentPage === page ? 'page' : undefined
                        }
                        disabled={loading}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </span>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages || loading}
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      )
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ModulePageLayout>
  );
}
