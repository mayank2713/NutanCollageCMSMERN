
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import ModulePageLayout from '../../components/common/ModulePageLayout';
import Button from '../../components/common/Button';
import api from '../../services/api';

import '../../styles/user-management.css';

const blank = {
  user_id: '',
  role_id: '',
  designation_id: '',
  from_date: '',
  to_date: '',
  circle_id: '',
  division_id: '',
  sub_division_id: '',
  depot_id: '',
  beat_id: '',
  reason_id: '',
  remark: '',
  verification_doc_data: '',
};

const userName = (user) =>
  [
    user?.admin_fname,
    user?.admin_lname,
  ]
    .filter(Boolean)
    .join(' ')
    .trim() || user?.admin_username || '—';

export default function UserRoleMappingForm() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ...blank,
    user_id: String(userId || ''),
  });

  const [options, setOptions] = useState({
    users: [],
    roles: [],
    designations: [],
    reasons: [],
  });

  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let mounted = true;

    const loadOptions = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await api.get(
          '/user-role-mapping/options'
        );

        if (!mounted) return;

        const data = response.data?.data || {};

        setOptions({
          users: data.users || [],
          roles: data.roles || [],
          designations: data.designations || [],
          reasons: data.reasons || [],
        });

        const selectedUser = (data.users || []).find(
          (user) => Number(user.admin_id) === Number(userId)
        );

        if (!selectedUser) {
          setError(
            'Selected user was not found. Please return to User List and select a user.'
          );
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Unable to load mapping options.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadOptions();

    return () => {
      mounted = false;
    };
  }, [userId]);

  const set = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];

    setError('');
    setFileName('');

    if (!file) {
      setForm((previous) => ({
        ...previous,
        verification_doc_data: '',
      }));
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Only PDF, JPG and PNG files are allowed.');
      e.target.value = '';
      setForm((previous) => ({
        ...previous,
        verification_doc_data: '',
      }));
      return;
    }

    if (file.size > 500 * 1024) {
      setError('Verification document must not exceed 500 KB.');
      e.target.value = '';
      setForm((previous) => ({
        ...previous,
        verification_doc_data: '',
      }));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((previous) => ({
        ...previous,
        verification_doc_data: reader.result,
      }));
      setFileName(file.name);
    };

    reader.onerror = () => {
      setError('Unable to read the selected document.');
      setFileName('');
    };

    reader.readAsDataURL(file);
  };

  const submit = async (e) => {
    e.preventDefault();

    if (!form.user_id) {
      setError('Please select a user.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.post(
        '/user-role-mapping',
        form
      );

      setSuccess(
        response.data?.message ||
          'User role mapping created successfully.'
      );

      navigate('/admin/menu/25', {
        state: {
          mappingSaved: true,
          message:
            response.data?.message ||
            'User role mapping created successfully.',
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to save mapping.'
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedUser = options.users.find(
    (user) => Number(user.admin_id) === Number(userId)
  );

  const designations = options.designations.filter(
    (designation) =>
      !form.role_id ||
      Number(designation.upm_id) === Number(form.role_id)
  );

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <div className="user-management-header">
          <div className="user-management-title">
            <h1>Add User Role Mapping</h1>
            <p>
              Assign a role and designation to the selected
              administrative user.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/admin/menu/25')}
          >
            Back to User List
          </Button>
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

        {loading ? (
          <div className="user-loading">
            Loading mapping options...
          </div>
        ) : (
          <div className="user-form-card">
            <div className="user-form-heading">
              <div>
                <h2>New User Role Mapping</h2>
                <p>
                  All fields marked * are mandatory.
                  Verification document: PDF/JPG/PNG,
                  maximum 500 KB.
                </p>
              </div>
            </div>

            <form onSubmit={submit}>
              <div className="user-form-grid">
                <div className="user-form-field">
                  <label>User *</label>
                  <select
                    name="user_id"
                    value={form.user_id}
                    onChange={set}
                    required
                  >
                    <option value="">Select user</option>

                    {options.users.map((user) => (
                      <option
                        key={user.admin_id}
                        value={user.admin_id}
                      >
                        {userName(user)} ({user.admin_username})
                      </option>
                    ))}
                  </select>

                  {selectedUser && (
                    <small>
                      Selected user: {userName(selectedUser)}
                    </small>
                  )}
                </div>

                <div className="user-form-field">
                  <label>Role *</label>
                  <select
                    name="role_id"
                    value={form.role_id}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        role_id: e.target.value,
                        designation_id: '',
                      }))
                    }
                    required
                  >
                    <option value="">Select role</option>

                    {options.roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.upm_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="user-form-field">
                  <label>Designation *</label>
                  <select
                    name="designation_id"
                    value={form.designation_id}
                    onChange={set}
                    required
                  >
                    <option value="">Select designation</option>

                    {designations.map((designation) => (
                      <option
                        key={designation.designation_id}
                        value={designation.designation_id}
                      >
                        {designation.designation_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="user-form-field">
                  <label>From Date *</label>
                  <input
                    type="date"
                    name="from_date"
                    value={form.from_date}
                    onChange={set}
                    required
                  />
                </div>

                <div className="user-form-field">
                  <label>To Date *</label>
                  <input
                    type="date"
                    name="to_date"
                    value={form.to_date}
                    min={form.from_date || undefined}
                    onChange={set}
                    required
                  />
                </div>

                {[
                  ['circle_id', 'Circle ID'],
                  ['division_id', 'Division ID'],
                  ['sub_division_id', 'Sub Division ID'],
                  ['depot_id', 'Depot ID'],
                  ['beat_id', 'Beat ID'],
                ].map(([field, label]) => (
                  <div className="user-form-field" key={field}>
                    <label>{label}</label>
                    <input
                      type="number"
                      min="0"
                      name={field}
                      value={form[field]}
                      onChange={set}
                    />
                  </div>
                ))}

                <div className="user-form-field">
                  <label>Reason for Additional Charge *</label>
                  <select
                    name="reason_id"
                    value={form.reason_id}
                    onChange={set}
                    required
                  >
                    <option value="">Select reason</option>

                    {options.reasons.map((reason) => (
                      <option key={reason.id} value={reason.id}>
                        {reason.reason_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="user-form-field">
                  <label>Verification Document *</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={onFile}
                    required
                  />
                  <small>
                    {fileName || 'No file selected'}
                  </small>
                  <small>
                    Allowed: PDF, JPG, PNG. Maximum 500 KB.
                  </small>
                </div>

                <div
                  className="user-form-field"
                  style={{ gridColumn: '1 / -1' }}
                >
                  <label>Remarks</label>
                  <textarea
                    name="remark"
                    maxLength={1000}
                    value={form.remark}
                    onChange={set}
                    rows="3"
                  />
                </div>
              </div>

              <div className="user-form-actions">
                <Button
                  disabled={
                    saving || !form.verification_doc_data
                  }
                >
                  {saving ? 'Saving...' : 'Save Mapping'}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => navigate('/admin/menu/25')}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </ModulePageLayout>
  );
}
