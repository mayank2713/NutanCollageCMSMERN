import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";

import {
  fetchUserById,
  updateUser,
  fetchDesignations,
  fetchDepartments,
  fetchActivePrivilege,
} from "../../services/userService";

import { fetchRoles } from "../../services/roleService";

import "../../styles/user-management.css";

const ROLE_FALLBACKS = {
  1: [
    { id: 2, name: "Administrator" },
    { id: 3, name: "CMS User" },
    { id: 4, name: "Department" },
  ],
  2: [
    { id: 3, name: "CMS User" },
    { id: 4, name: "Department" },
    { id: 5, name: "CMO" },
    { id: 6, name: "CS" },
  ],
};

const INITIAL_FORM = {
  fname: "",
  lname: "",
  email: "",
  mob: "",
  pid: "",
  designation: "",
  department: "",
  status: "1",
  eid: "",
  is_transfer: false,
  alternate_emailid: "",
  alternate_mob: "",
  add_charge: "",
  transfer_remark: "",
};

const getError = (err, fallback) =>
  err?.response?.data?.message ||
  err?.message ||
  fallback;

const UserEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);

  const [roles, setRoles] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [currentRoleId, setCurrentRoleId] = useState(null);
  const [originalRoleId, setOriginalRoleId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [designationLoading, setDesignationLoading] =
    useState(false);
  const [departmentLoading, setDepartmentLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUser = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const record = await fetchUserById(id);

      if (
        !record ||
        Number(record.admin_id) !== Number(id)
      ) {
        throw new Error(
          "Unable to retrieve user details."
        );
      }

      setForm({
        fname: record.admin_fname ?? "",
        lname: record.admin_lname ?? "",
        email: record.admin_email ?? "",
        mob: record.admin_mobile ?? "",
        pid: String(record.admin_upm_id ?? ""),
        designation: String(
          record.designation_id ??
            record.admin_designation ??
            ""
        ),
        department: String(
          record.fk_department_id ?? ""
        ),
        status: String(record.admin_status ?? 1),
        eid: String(record.employee_id ?? ""),
        is_transfer:
          Number(record.is_transfer ?? 0) === 1,
        alternate_emailid:
          record.alternate_email ?? "",
        alternate_mob:
          record.alternate_mobile_no ?? "",
        add_charge: record.additional_charge ?? "",
        transfer_remark:
          record.transferDetails?.remark ?? "",
      });
      setOriginalRoleId(Number(record.admin_upm_id));
    } catch (err) {
      console.error(
        "User details loading error:",
        err
      );

      setError(
        getError(err, "Failed to load user details.")
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadRoleOptions = useCallback(async () => {
    try {
      const [roleResponse, privilege] =
        await Promise.all([
          fetchRoles(),
          fetchActivePrivilege(),
        ]);

      const roleData =
        roleResponse?.data?.roles ??
        roleResponse?.roles ??
        roleResponse?.data ??
        [];

      const activeRoleId = Number(privilege?.role_id);
      const primaryRoleId = Number(privilege?.primary_role_id);
      const managementRoleId =
        primaryRoleId === 1 ? primaryRoleId : activeRoleId;

      if (
        Array.isArray(roleData) &&
        roleData.length
      ) {
        setRoles(roleData);
      } else if (ROLE_FALLBACKS[managementRoleId]) {
        setRoles(
          ROLE_FALLBACKS[managementRoleId].map(
            (role) => ({
              upm_id: role.id,
              upm_name: role.name,
            })
          )
        );
      }

      if (
        Number.isInteger(managementRoleId) &&
        managementRoleId > 0
      ) {
        setCurrentRoleId(managementRoleId);
      }
    } catch (err) {
      console.error("Role loading error:", err);
    }
  }, []);

  useEffect(() => {
    loadUser();
    loadRoleOptions();
  }, [loadUser, loadRoleOptions]);

  useEffect(() => {
    if (!form.pid) {
      setDesignations([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setDesignationLoading(true);

      try {
        const response = await fetchDesignations(
          form.pid
        );

        const data = response?.data;

        if (
          !response?.success ||
          !Array.isArray(data)
        ) {
          throw new Error(
            response?.message ||
              "Unable to load designations."
          );
        }

        if (!cancelled) {
          setDesignations(data);
        }
      } catch (err) {
        console.error(
          "Designation loading error:",
          err
        );

        if (!cancelled) {
          setDesignations([]);
          setError(
            getError(
              err,
              "Unable to load designations."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setDesignationLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [form.pid]);

  useEffect(() => {
    if (Number(form.pid) !== 4) {
      setDepartments([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setDepartmentLoading(true);

      try {
        const response = await fetchDepartments();

        const data =
          response?.data?.data ??
          response?.data ??
          response;

        if (!Array.isArray(data)) {
          throw new Error(
            "Invalid department response."
          );
        }

        if (!cancelled) {
          setDepartments(data);
        }
      } catch (err) {
        console.error(
          "Department loading error:",
          err
        );

        if (!cancelled) {
          setDepartments([]);
          setError(
            getError(
              err,
              "Unable to load departments."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setDepartmentLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [form.pid]);

  const getRoleId = (role) =>
    Number(role.upm_id ?? role.id);

  const visibleRoles = roles.filter((role) => {
    const allowed = ROLE_FALLBACKS[currentRoleId];

    if (!allowed) return true;

    return (
      Number(originalRoleId) === getRoleId(role) ||
      allowed.some((item) => item.id === getRoleId(role))
    );
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "pid"
        ? {
            designation: "",
            department: "",
          }
        : {}),
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.fname.trim() ||
      !form.lname.trim()
    ) {
      setError(
        "Please enter the first name and last name."
      );
      return;
    }

    if (
      !form.email.trim() ||
      !form.mob.trim()
    ) {
      setError(
        "Email and mobile number are required."
      );
      return;
    }

    if (!form.pid || !form.designation) {
      setError(
        "Please select a role and designation."
      );
      return;
    }

    if (
      Number(form.pid) === 4 &&
      !form.department
    ) {
      setError("Please select a department.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        fname: form.fname.trim(),
        lname: form.lname.trim(),
        email: form.email.trim(),
        mob: form.mob.trim(),
        pid: Number(form.pid),
        designation: Number(form.designation),
        status: Number(form.status),
        eid: form.eid,
        is_transfer: form.is_transfer ? 1 : 0,
        alternate_emailid: form.alternate_emailid,
        alternate_mob: form.alternate_mob,
        add_charge: form.add_charge,
        transfer_remark: form.transfer_remark,

        ...(Number(form.pid) === 4
          ? {
              department: Number(form.department),
            }
          : {}),
      };

      const result = await updateUser(id, payload);

      if (!result?.success) {
        throw new Error(
          result?.message ||
            "Unable to update user."
        );
      }

      setSuccess(
        result.message ||
          "User details updated successfully."
      );
    } catch (err) {
      console.error("User update error:", err);

      setError(
        getError(err, "Failed to update user.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (!saving) {
      navigate("/admin/menu/4");
    }
  };

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <div className="user-management-header">
          <div className="user-management-title">
            <h1>Edit User</h1>
            <p>
              Update the user's account and employment
              details.
            </p>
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

        <div className="user-form-card">
          {loading ? (
            <div className="user-loading">
              Loading user details...
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="user-form-heading">
                <div>
                  <h2>Personal Details</h2>
                  <p>
                    Fields marked with * are mandatory.
                  </p>
                </div>
              </div>

              <div className="user-form-grid">
                <div className="user-form-field">
                  <label htmlFor="edit-fname">
                    First Name <span>*</span>
                  </label>
                  <input
                    id="edit-fname"
                    name="fname"
                    type="text"
                    value={form.fname}
                    onChange={handleChange}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-lname">
                    Last Name <span>*</span>
                  </label>
                  <input
                    id="edit-lname"
                    name="lname"
                    type="text"
                    value={form.lname}
                    onChange={handleChange}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-role">
                    User Level / Role <span>*</span>
                  </label>
                  <select
                    id="edit-role"
                    name="pid"
                    value={form.pid}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      Select Role
                    </option>

                    {visibleRoles.map((role) => {
                      const roleId = getRoleId(role);

                      return (
                        <option
                          key={roleId}
                          value={roleId}
                        >
                          {role.upm_name ||
                            role.role_name ||
                            "Unnamed Role"}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-designation">
                    Designation <span>*</span>
                  </label>
                  <select
                    id="edit-designation"
                    name="designation"
                    value={form.designation}
                    onChange={handleChange}
                    disabled={
                      !form.pid ||
                      designationLoading
                    }
                    required
                  >
                    <option value="">
                      {designationLoading
                        ? "Loading designations..."
                        : "Select Designation"}
                    </option>

                    {designations.map((item) => (
                      <option
                        key={item.designation_id}
                        value={item.designation_id}
                      >
                        {item.designation_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-email">
                    Email Address <span>*</span>
                  </label>
                  <input
                    id="edit-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-mobile">
                    Mobile Number <span>*</span>
                  </label>
                  <input
                    id="edit-mobile"
                    name="mob"
                    type="tel"
                    value={form.mob}
                    onChange={handleChange}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    inputMode="numeric"
                    required
                  />
                </div>

                {Number(form.pid) === 4 && (
                  <div className="user-form-field">
                    <label htmlFor="edit-department">
                      Department <span>*</span>
                    </label>
                    <select
                      id="edit-department"
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      disabled={departmentLoading}
                      required
                    >
                      <option value="">
                        {departmentLoading
                          ? "Loading departments..."
                          : "Select Department"}
                      </option>

                      {departments.map(
                        (department) => (
                          <option
                            key={department.department_id}
                            value={department.department_id}
                          >
                            {department.department_name}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}

                <div className="user-form-field">
                  <label htmlFor="edit-eid">
                    Employee ID
                  </label>
                  <input
                    id="edit-eid"
                    name="eid"
                    value={form.eid}
                    onChange={handleChange}
                    maxLength={60}
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="edit-transfer">
                    Transfer / Update Employment Details
                  </label>
                  <select
                    id="edit-transfer"
                    name="is_transfer"
                    value={form.is_transfer ? "1" : "0"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        is_transfer:
                          e.target.value === "1",
                      }))
                    }
                  >
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                  </select>
                </div>

                {form.is_transfer && (
                  <>
                    <div className="user-form-field">
                      <label htmlFor="edit-alt-mobile">
                        Alternate Mobile
                      </label>
                      <input
                        id="edit-alt-mobile"
                        name="alternate_mob"
                        value={form.alternate_mob}
                        onChange={handleChange}
                        maxLength={13}
                      />
                    </div>

                    <div className="user-form-field">
                      <label htmlFor="edit-alt-email">
                        Alternate Email
                      </label>
                      <input
                        id="edit-alt-email"
                        name="alternate_emailid"
                        type="email"
                        value={form.alternate_emailid}
                        onChange={handleChange}
                        maxLength={64}
                      />
                    </div>

                    <div className="user-form-field">
                      <label htmlFor="edit-add-charge">
                        Additional Charge
                      </label>
                      <input
                        id="edit-add-charge"
                        name="add_charge"
                        value={form.add_charge}
                        onChange={handleChange}
                        maxLength={64}
                      />
                    </div>

                    <div
                      className="user-form-field"
                      style={{ gridColumn: "1/-1" }}
                    >
                      <label htmlFor="edit-transfer-remark">
                        Transfer Remark
                      </label>
                      <textarea
                        id="edit-transfer-remark"
                        name="transfer_remark"
                        value={form.transfer_remark}
                        onChange={handleChange}
                        maxLength={300}
                        rows="3"
                      />
                    </div>
                  </>
                )}

                <div className="user-form-field">
                  <label htmlFor="edit-status">
                    Status
                  </label>
                  <select
                    id="edit-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="user-form-actions">
                <Button
                  variant="primary"
                  disabled={
                    saving ||
                    designationLoading ||
                    departmentLoading
                  }
                >
                  {saving ? "Updating..." : "Update"}
                </Button>

                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleBack}
                  disabled={saving}
                >
                  Back
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </ModulePageLayout>
  );
};

export default UserEdit;