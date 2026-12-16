import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

import Admin from '../admin/admin.model.js';
import AdminDetail from '../adminMapping/adminDetail.model.js';
import Role from '../role/role.model.js';
import Designation from '../adminMapping/designation.model.js';
import PrivilegeAssignment from '../privilegeAssignment/privilegeAssignment.model.js';
import AdditionalChargeReason from './additionalChargeReason.model.js';

import { getNextSequence } from '../../utils/counter.util.js';
import Counter from '../menu/counter.model.js';

const MANAGER_ROLES = [1, 2];

const HIERARCHY_FIELDS = [
  'circle_id',
  'division_id',
  'sub_division_id',
  'depot_id',
  'beat_id',
];

const asDate = (value, label) => {
  const d = new Date(value);

  if (!value || Number.isNaN(d.getTime())) {
    throw new Error(`${label} is required and must be a valid date.`);
  }

  return d;
};

export async function listMappings({
  currentRoleId,
  userId = '',
  status = '',
}) {
  if (!MANAGER_ROLES.includes(Number(currentRoleId))) {
    throw new Error(
      'You are not authorized to manage user role mappings.'
    );
  }

  const filter = { is_delete: 0 };

  if (userId) {
    filter.fk_admin_id = Number(userId);
  }

  if (status !== '') {
    filter.status = Number(status);
  }

  const rows = await PrivilegeAssignment.find(filter)
    .sort({ fk_admin_id: 1, from_date: -1, id: -1 })
    .lean();

  const adminIds = [
    ...new Set(rows.map((x) => Number(x.fk_admin_id))),
  ];

  const roleIds = [
    ...new Set(rows.map((x) => Number(x.fk_upm_id))),
  ];

  const [admins, roles] = await Promise.all([
    Admin.find({ admin_id: { $in: adminIds } })
      .select(
        'admin_id admin_fname admin_lname admin_username admin_email admin_status'
      )
      .lean(),

    Role.find({ id: { $in: roleIds } })
      .select('id upm_name')
      .lean(),
  ]);

  const aMap = new Map(
    admins.map((x) => [Number(x.admin_id), x])
  );

  const rMap = new Map(
    roles.map((x) => [Number(x.id), x])
  );

  return rows.map((x) => ({
    ...x,
    admin: aMap.get(Number(x.fk_admin_id)) || null,
    role_name:
      rMap.get(Number(x.fk_upm_id))?.upm_name || '',
  }));
}

export async function getMappingOptions({ currentRoleId }) {
  if (!MANAGER_ROLES.includes(Number(currentRoleId))) {
    throw new Error(
      'You are not authorized to manage user role mappings.'
    );
  }

  const [users, roles, designations, reasons] =
    await Promise.all([
      Admin.find({ admin_status: 1 })
        .select(
          'admin_id admin_fname admin_lname admin_username'
        )
        .sort({ admin_fname: 1 })
        .lean(),

      Role.find({ isdelete: 0 })
        .select('id upm_name')
        .sort({ id: 1 })
        .lean(),

      Designation.find({ designation_status: 1 })
        .select(
          'designation_id upm_id designation_name'
        )
        .sort({ designation_name: 1 })
        .lean(),

      AdditionalChargeReason.find({ status: 1 })
        .select('id reason_name')
        .sort({ id: 1 })
        .lean(),
    ]);

  return {
    users,
    roles,
    designations,
    reasons,
  };
}


async function storeVerificationDocument(dataUrl) {
  if (
    typeof dataUrl !== 'string' ||
    !dataUrl.startsWith('data:')
  ) {
    throw new Error('Verification document is mandatory.');
  }

  const match = dataUrl.match(
    /^data:(application\/pdf|image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/
  );

  if (!match) {
    throw new Error(
      'Verification document must be a PDF, JPG or PNG file.'
    );
  }

  const buffer = Buffer.from(match[2], 'base64');

  // Original CMS restriction: maximum 500 KB
  if (
    !buffer.length ||
    buffer.length > 500 * 1024
  ) {
    throw new Error(
      'Verification document must not exceed 500 KB.'
    );
  }

  const ext =
    match[1] === 'application/pdf'
      ? '.pdf'
      : match[1] === 'image/png'
        ? '.png'
        : '.jpg';

  const dir = path.resolve(
    process.cwd(),
    'uploads',
    'role-verifications'
  );

  await fs.mkdir(dir, { recursive: true });

  const name = `${Date.now()}-${randomUUID()}${ext}`;

  await fs.writeFile(
    path.join(dir, name),
    buffer,
    { flag: 'wx' }
  );

  return `/uploads/role-verifications/${name}`;
}


export async function createMapping({
  payload,
  actorId,
  currentRoleId,
}) {
  if (!MANAGER_ROLES.includes(Number(currentRoleId))) {
    throw new Error(
      'You are not authorized to manage user role mappings.'
    );
  }

  const userId = Number(payload.user_id);
  const roleId = Number(payload.role_id);
  const designationId = Number(payload.designation_id);

  if (
    !Number.isInteger(userId) ||
    userId < 1 ||
    userId === Number(actorId)
  ) {
    throw new Error(
      'Select a valid user. You cannot assign a role to yourself.'
    );
  }

  const [admin, role, designation] = await Promise.all([
    Admin.findOne({
      admin_id: userId,
      admin_status: 1,
    }).lean(),

    Role.findOne({
      id: roleId,
      isdelete: 0,
    }).lean(),

    Designation.findOne({
      designation_id: designationId,
      upm_id: roleId,
      designation_status: 1,
    }).lean(),
  ]);

  if (!admin) {
    throw new Error(
      'Selected user does not exist or is inactive.'
    );
  }

  if (!role) {
    throw new Error(
      'Selected role does not exist or is inactive.'
    );
  }

  if (!designation) {
    throw new Error(
      'Select an active designation for this role.'
    );
  }

  const from = asDate(payload.from_date, 'From date');
  const to = asDate(payload.to_date, 'To date');

  if (from > to) {
    throw new Error(
      'From date must be on or before To date.'
    );
  }

  const reasonId = Number(payload.reason_id);

  if (
    !Number.isInteger(reasonId) ||
    reasonId < 1
  ) {
    throw new Error(
      'Select a reason for additional charge.'
    );
  }

  const hierarchy = {};

  for (const [key, field] of Object.entries({
    circle_id: 'fk_circle_id',
    division_id: 'fk_division_id',
    sub_division_id: 'fk_sub_division_id',
    depot_id: 'fk_depot_id',
    beat_id: 'fk_beat_id',
  })) {
    const value =
      payload[key] === '' || payload[key] == null
        ? 0
        : Number(payload[key]);

    if (!Number.isInteger(value) || value < 0) {
      throw new Error(
        `Invalid ${key
          .replace('_id', '')
          .replace('_', ' ')}.`
      );
    }

    hierarchy[field] = value;
  }

  const overlapping = await PrivilegeAssignment.findOne({
    fk_admin_id: userId,
    fk_upm_id: roleId,
    is_delete: 0,
    from_date: { $lte: to },
    to_date: { $gte: from },
  }).lean();

  if (overlapping) {
    throw new Error(
      'This role already exists for this user for the selected date range.'
    );
  }

  const verificationDoc =
    await storeVerificationDocument(
      payload.verification_doc_data
    );

  const scope = {
    fk_upm_id: roleId,
    status: 1,
    is_delete: 0,
    fk_admin_id: { $ne: userId },
  };

  for (const field of [
    'fk_circle_id',
    'fk_division_id',
    'fk_sub_division_id',
    'fk_depot_id',
    'fk_beat_id',
  ]) {
    if (hierarchy[field] > 0) {
      scope[field] = hierarchy[field];
    }
  }

  const incumbent = await PrivilegeAssignment.findOne(scope)
    .sort({ id: -1 })
    .lean();

  const highest = await PrivilegeAssignment.findOne(
    {},
    { id: 1 }
  )
    .sort({ id: -1 })
    .lean();

  await Counter.updateOne(
    { _id: 'adminPrivilegeId' },
    {
      $max: {
        sequence_value: Number(highest?.id || 0),
      },
    },
    { upsert: true }
  );

  const id = await getNextSequence('adminPrivilegeId');
  const now = new Date();

  const record = await PrivilegeAssignment.create({
    id,
    actual_admin_user: Number(
      incumbent?.fk_admin_id || 0
    ),
    fk_admin_id: userId,
    fk_upm_id: roleId,
    fk_designation_id: designationId,
    ...hierarchy,
    from_date: from,
    to_date: to,
    additional_charge_reason: reasonId,
    verification_doc: verificationDoc,
    remark: String(payload.remark || '')
      .trim()
      .slice(0, 1000),
    status: 1,
    added_by: Number(actorId),
    added_date: now,
    edit_by: Number(actorId),
    edit_date: now,
    is_default: 0,
    is_delete: 0,
  });

  if (
    incumbent &&
    from <= new Date() &&
    to >= new Date()
  ) {
    await Admin.updateOne(
      { admin_id: incumbent.fk_admin_id },
      {
        $set: {
          admin_status: 0,
          admin_edit_by: Number(actorId),
          admin_edit_date: now,
        },
      }
    );
  }

  return record.toObject();
}

export async function changeMappingStatus({
  id,
  status,
  actorId,
  currentRoleId,
}) {
  if (!MANAGER_ROLES.includes(Number(currentRoleId))) {
    throw new Error(
      'You are not authorized to manage user role mappings.'
    );
  }

  const record = await PrivilegeAssignment.findOne({
    id: Number(id),
    is_delete: 0,
  });

  if (!record) {
    throw new Error('Mapping record not found.');
  }

  if (![0, 1].includes(Number(status))) {
    throw new Error('Invalid mapping status.');
  }

  if (Number(status) === 0) {
    if (Number(record.is_default) === 1) {
      throw new Error(
        'Default access cannot be deactivated. Set another mapping as default first.'
      );
    }

    const activeCount =
      await PrivilegeAssignment.countDocuments({
        fk_admin_id: record.fk_admin_id,
        status: 1,
        is_delete: 0,
      });

    if (activeCount <= 1) {
      throw new Error(
        'The user must have at least one active role mapping.'
      );
    }
  }

  record.status = Number(status);
  record.edit_by = Number(actorId);
  record.edit_date = new Date();

  await record.save();

  return record.toObject();
}

export async function setDefaultMapping({
  id,
  actorId,
  currentRoleId,
}) {
  if (!MANAGER_ROLES.includes(Number(currentRoleId))) {
    throw new Error(
      'You are not authorized to manage user role mappings.'
    );
  }

  const record = await PrivilegeAssignment.findOne({
    id: Number(id),
    is_delete: 0,
    status: 1,
  });

  if (!record) {
    throw new Error(
      'Active mapping record not found.'
    );
  }

  await PrivilegeAssignment.updateMany(
    { fk_admin_id: record.fk_admin_id },
    { $set: { is_default: 0 } }
  );

  record.is_default = 1;
  record.edit_by = Number(actorId);
  record.edit_date = new Date();

  await record.save();

  // Keep the legacy active-role columns synchronized
  // with the chosen default.
  await Admin.updateOne(
    { admin_id: record.fk_admin_id },
    {
      $set: {
        admin_upm_id: record.fk_upm_id,
        admin_designation: record.fk_designation_id,
      },
    }
  );

  await AdminDetail.updateOne(
    { fk_admin_id: record.fk_admin_id },
    {
      $set: {
        fk_circle_id: record.fk_circle_id || 0,
        division_code: record.fk_division_id || 0,
        fk_sub_division_id:
          record.fk_sub_division_id || 0,
        fk_depo_id: record.fk_depot_id || 0,
        fk_beat_id: record.fk_beat_id || 0,
        updated_by: Number(actorId),
        update_date: new Date(),
      },
    }
  );

  return record.toObject();
}