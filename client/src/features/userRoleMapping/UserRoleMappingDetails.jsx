
import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import ModulePageLayout from '../../components/common/ModulePageLayout';
import Button from '../../components/common/Button';
import api from '../../services/api';

import '../../styles/user-management.css';

const getName = (user) =>
  [user?.admin_fname, user?.admin_lname]
    .filter(Boolean)
    .join(' ')
    .trim() || user?.admin_username || '—';

export default function UserRoleMappingDetails() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(location.state?.user || null);
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [statusDrafts, setStatusDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const loadMappings = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [mappingResponse, optionsResponse] = await Promise.all([
        api.get('/user-role-mapping', {
          params: { userId: String(userId) },
        }),
        api.get('/user-role-mapping/options'),
      ]);

      const list = mappingResponse.data?.data || [];

      setMappings(list);

      setStatusDrafts(
        Object.fromEntries(
          list.map((item) => [
            String(item.id),
            String(item.status),
          ])
        )
      );

      if (!user) {
        const users = optionsResponse.data?.data?.users || [];

        setUser(
          users.find(
            (item) => Number(item.admin_id) === Number(userId)
          ) || null
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load user mappings.'
      );
    } finally {
      setLoading(false);
    }
  }, [userId, user]);

  useEffect(() => {
    loadMappings();
  }, [loadMappings]);

  const backToUsers = () => {
    navigate(location.state?.returnTo || '/admin/menu/25', {
      replace: true,
    });
  };

  const addMapping = () => {
    navigate(`/admin/user-role-mapping/new/${userId}`, {
      state: {
        user,
        returnTo: location.pathname,
      },
    });
  };

  const saveStatus = async (mappingId) => {
    setSavingId(String(mappingId));
    setError('');
    setSuccess('');

    try {
      const response = await api.patch(
        `/user-role-mapping/${mappingId}/status`,
        {
          status: Number(statusDrafts[String(mappingId)]),
        }
      );

      setSuccess(
        response.data?.message || 'Mapping status updated.'
      );

      await loadMappings();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to update status.'
      );
    } finally {
      setSavingId(null);
    }
  };

  const setDefault = async (mappingId) => {
    if (!window.confirm('Set this mapping as the default mapping?')) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const response = await api.patch(
        `/user-role-mapping/${mappingId}/default`,
        {}
      );

      setSuccess(
        response.data?.message || 'Default mapping updated.'
      );

      await loadMappings();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to set default mapping.'
      );
    }
  };

  const documentUrl = (document) => {
    if (!document) return '';

    const name = String(document).split('/').pop();

    return `${api.defaults.baseURL}/user-role-mapping/document/${encodeURIComponent(name)}`;
  };

  return (
    <ModulePageLayout>
      <div className="user-management-page">

        <div className="user-management-header">
          <div className="user-management-title">
            <h1>User Role Mapping List</h1>
            <p>
              Existing role assignments for the selected user.
            </p>
          </div>

          <div style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'center'
          }}>
            <Button
              type="button"
              variant="secondary"
              onClick={backToUsers}
            >
              Back to User List
            </Button>

            <Button
              type="button"
              onClick={addMapping}
            >
              Add Mapping
            </Button>
          </div>
        </div>

        {error && (
          <div className="user-alert user-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="user-alert user-alert-success">
            {success}
          </div>
        )}

        {/* User Information */}
        <div className="user-form-card">
          <div className="user-form-heading">
            <div>
              <h2>User Present Info</h2>
              <p>Selected administrator information.</p>
            </div>
          </div>

          {user ? (
            <div className="user-form-grid">
              <div className="user-form-field">
                <label>Name</label>
                <input readOnly value={getName(user)} />
              </div>

              <div className="user-form-field">
                <label>User Code</label>
                <input
                  readOnly
                  value={user.admin_username || ''}
                />
              </div>

              <div className="user-form-field">
                <label>Email</label>
                <input
                  readOnly
                  value={user.admin_email || ''}
                />
              </div>

              <div className="user-form-field">
                <label>Current Role</label>
                <input
                  readOnly
                  value={user.upm_name || ''}
                />
              </div>
            </div>
          ) : (
            <p>User information is unavailable.</p>
          )}
        </div>

        {/* Existing Mapping Records */}
        <div className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>User Access List</h2>
              <p>{mappings.length} mapping(s) found</p>
            </div>
          </div>

          {loading ? (
            <div className="user-loading">
              Loading mappings...
            </div>
          ) : mappings.length === 0 ? (
            <div className="user-empty">
              <h3>No role mappings found</h3>
              <p>Add a mapping for this user.</p>
            </div>
          ) : (
            <div className="user-table-wrapper">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Role</th>
                    <th>From Date</th>
                    <th>To Date</th>
                    <th>Verification Document</th>
                    <th>Status</th>
                    <th>Default</th>
                  </tr>
                </thead>

                <tbody>
                  {mappings.map((item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>

                      <td>
                        {item.role_name || item.fk_upm_id}
                      </td>

                      <td>
                        {item.from_date
                          ? new Date(item.from_date).toLocaleDateString('en-IN')
                          : '—'}
                      </td>

                      <td>
                        {item.to_date
                          ? new Date(item.to_date).toLocaleDateString('en-IN')
                          : '—'}
                      </td>

                      <td>
                        {item.verification_doc ? (
                          <a
                            href={documentUrl(item.verification_doc)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View Document
                          </a>
                        ) : '—'}
                      </td>

                      <td>
                        <div style={{
                          display: 'flex',
                          gap: 6,
                          alignItems: 'center'
                        }}>
                          <select
                            value={
                              statusDrafts[String(item.id)] ??
                              String(item.status)
                            }
                            onChange={(event) =>
                              setStatusDrafts((previous) => ({
                                ...previous,
                                [String(item.id)]: event.target.value,
                              }))
                            }
                          >
                            <option value="1">Active</option>
                            <option value="0">Inactive</option>
                          </select>

                          <Button
                            size="small"
                            disabled={
                              savingId === String(item.id) ||
                              String(statusDrafts[String(item.id)]) ===
                                String(item.status)
                            }
                            onClick={() => saveStatus(item.id)}
                          >
                            {savingId === String(item.id)
                              ? 'Saving...'
                              : 'Save'}
                          </Button>
                        </div>
                      </td>

                      <td>
                        {Number(item.is_default) === 1 ? (
                          <strong>Yes</strong>
                        ) : (
                          <>
                            <span>No</span>

                            {Number(item.status) === 1 && (
                              <Button
                                size="small"
                                variant="secondary"
                                onClick={() => setDefault(item.id)}
                              >
                                Set Default
                              </Button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </ModulePageLayout>
  );
}
