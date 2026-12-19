
// import mongoose from "mongoose";

// import ACL from "./acl.model.js";
// import ACLLog from "./aclLog.model.js";

// import Role from "../role/role.model.js";
// import AccessList from "../accessList/accessList.model.js";
// import Admin from "../admin/admin.model.js";

// import { getNextSequence } from "../../utils/counter.util.js";

// const ACL_COUNTER = "acl_id";
// const ACL_LOG_COUNTER = "acl_log_id";

// // --------------------------------------------------
// // Validation helpers
// // --------------------------------------------------

// function validatePositiveId(value, fieldName) {
//   const id = Number(value);

//   if (!Number.isInteger(id) || id < 1) {
//     throw new Error(`Please select a valid ${fieldName}.`);
//   }

//   return id;
// }

// function validatePayload(payload = {}) {
//   const priviledge_id = validatePositiveId(
//     payload.priviledge_id ?? payload.pid,
//     "Privilege"
//   );

//   const menu_id = validatePositiveId(
//     payload.menu_id,
//     "Module"
//   );

//   const status = Number(payload.status);

//   if (![0, 1].includes(status)) {
//     throw new Error("Invalid status.");
//   }

//   let auth_function = "";

//   const functions = payload.function_name ??
//     payload.auth_function;

//   if (functions !== undefined && functions !== null) {
//     if (!Array.isArray(functions)) {
//       throw new Error("Function names must be provided as a list.");
//     }

//     const cleanedFunctions = functions.map((item) =>
//       String(item).trim()
//     );

//     if (
//       cleanedFunctions.some(
//         (item) =>
//           !item ||
//           !/^[a-zA-Z,_\-\s]+$/.test(item)
//       )
//     ) {
//       throw new Error("Please enter valid function names.");
//     }

//     auth_function = cleanedFunctions.join(",");
//   }

//   if (auth_function.length > 512) {
//     throw new Error(
//       "Function names must not exceed 512 characters."
//     );
//   }

//   return {
//     priviledge_id,
//     menu_id,
//     auth_function,
//     status,
//   };
// }

// // --------------------------------------------------
// // Verify role and module
// // --------------------------------------------------

// async function verifyRoleExists(roleId, session = null) {
//   const query = Role.findOne({
//     id: roleId,
//     isdelete: 0,
//   });

//   if (session) query.session(session);

//   const role = await query.lean();

//   if (!role) {
//     throw new Error(
//       "Selected Privilege does not exist or is deleted."
//     );
//   }

//   return role;
// }

// async function verifyModuleExists(menuId, session = null) {
//   const query = AccessList.findOne({
//     menu_id: menuId,
//     status: 1,
//   });

//   if (session) query.session(session);

//   const moduleRecord = await query.lean();

//   if (!moduleRecord) {
//     throw new Error(
//       "Selected Module does not exist or is inactive."
//     );
//   }

//   return moduleRecord;
// }

// // --------------------------------------------------
// // Dropdown data
// // --------------------------------------------------

// export async function getActiveRoles() {
//   return Role.find({
//     isdelete: 0,
//   })
//     .sort({ upm_name: 1 })
//     .select("id upm_name")
//     .lean();
// }

// export async function getActiveModules() {
//   return AccessList.find({
//     status: 1,
//   })
//     .sort({ controller_title: 1 })
//     .select("menu_id controller_title auth_function_name")
//     .lean();
// }

// // --------------------------------------------------
// // Audit user enrichment
// // --------------------------------------------------

// async function enrichAuditUsers(records) {
//   if (!records.length) return records;

//   const adminIds = [
//     ...new Set(
//       records.flatMap((record) => [
//         Number(record.added_by),
//         Number(record.edit_by),
//       ]).filter((id) => Number.isInteger(id) && id > 0)
//     ),
//   ];

//   if (!adminIds.length) {
//     return records.map((record) => ({
//       ...record,
//       admin_name: "-",
//       edited_name: "-",
//     }));
//   }

//   const admins = await Admin.find({
//     admin_id: { $in: adminIds },
//   })
//     .select(
//       "admin_id admin_username admin_upm_id"
//     )
//     .lean();

//   const roleIds = [
//     ...new Set(
//       admins
//         .map((admin) => admin.admin_upm_id)
//         .filter((id) => Number.isInteger(id) && id > 0)
//     ),
//   ];

//   const roles = await Role.find({
//     id: { $in: roleIds },
//   })
//     .select("id upm_name")
//     .lean();

//   const roleMap = new Map(
//     roles.map((role) => [role.id, role.upm_name])
//   );

//   const adminMap = new Map(
//     admins.map((admin) => [
//       admin.admin_id,
//       `${admin.admin_username} (${roleMap.get(admin.admin_upm_id) || "-"})`,
//     ])
//   );

//   return records.map((record) => ({
//     ...record,
//     admin_name: adminMap.get(Number(record.added_by)) || "-",
//     edited_name: adminMap.get(Number(record.edit_by)) || "-",
//   }));
// }

// // --------------------------------------------------
// // List ACL records
// // --------------------------------------------------

// export async function getAllACLs() {
//   const records = await ACL.find({
//     status: 1,
//   })
//     .sort({ priviledge_id: 1 })
//     .lean();

//   if (!records.length) return [];

//   const roleIds = [
//     ...new Set(records.map((record) => record.priviledge_id)),
//   ];

//   const menuIds = [
//     ...new Set(records.map((record) => record.menu_id)),
//   ];

//   const [roles, modules] = await Promise.all([
//     Role.find({
//       id: { $in: roleIds },
//       isdelete: 0,
//     }).select("id upm_name").lean(),

//     AccessList.find({
//       menu_id: { $in: menuIds },
//     }).select("menu_id controller_title").lean(),
//   ]);

//   const roleMap = new Map(
//     roles.map((role) => [role.id, role])
//   );

//   const moduleMap = new Map(
//     modules.map((item) => [item.menu_id, item])
//   );

//   const validRecords = records
//     .filter(
//       (record) =>
//         roleMap.has(record.priviledge_id) &&
//         moduleMap.has(record.menu_id)
//     )
//     .map((record) => ({
//       ...record,
//       role: roleMap.get(record.priviledge_id),
//       module: moduleMap.get(record.menu_id),
//     }));

//   return enrichAuditUsers(validRecords);
// }

// // --------------------------------------------------
// // Get one ACL record
// // --------------------------------------------------

// export async function getACLById(id) {
//   const authId = validatePositiveId(id, "ACL ID");

//   const record = await ACL.findOne({
//     auth_id: authId,
//   }).lean();

//   if (!record) {
//     throw new Error("ACL record not found.");
//   }

//   const [role, moduleRecord] = await Promise.all([
//     Role.findOne({
//       id: record.priviledge_id,
//     }).select("id upm_name").lean(),

//     AccessList.findOne({
//       menu_id: record.menu_id,
//     }).select("menu_id controller_title auth_function_name").lean(),
//   ]);

//   const [enriched] = await enrichAuditUsers([record]);

//   return {
//     ...enriched,
//     role: role ?? null,
//     module: moduleRecord ?? null,
//   };
// }

// // --------------------------------------------------
// // Create ACL
// // --------------------------------------------------

// export async function createACL(
//   payload,
//   currentUserId = 0,
//   ip = null
// ) {
//   const validated = validatePayload(payload);

//   await Promise.all([
//     verifyRoleExists(validated.priviledge_id),
//     verifyModuleExists(validated.menu_id),
//   ]);

//   const duplicate = await ACL.findOne({
//     priviledge_id: validated.priviledge_id,
//     menu_id: validated.menu_id,
//   }).lean();

//   if (duplicate) {
//     throw new Error(
//       "Privilege Name and Controller should be unique."
//     );
//   }

//   const session = await mongoose.startSession();

//   try {
//     let createdRecord;

//     await session.withTransaction(async () => {
//       const duplicateInsideTransaction = await ACL.findOne({
//         priviledge_id: validated.priviledge_id,
//         menu_id: validated.menu_id,
//       }).session(session);

//       if (duplicateInsideTransaction) {
//         throw new Error(
//           "Privilege Name and Controller should be unique."
//         );
//       }

//       const auth_id = await getNextSequence(
//         ACL_COUNTER,
//         session
//       );

//       const record = new ACL({
//         auth_id,
//         ...validated,
//         added_date: new Date(),
//         added_by: Number(currentUserId) || 0,
//         edit_date: null,
//         edit_by: 0,
//         remote_address: ip,
//       });

//       await record.save({ session });

//       createdRecord = record.toObject();
//     });

//     return createdRecord;
//   } finally {
//     await session.endSession();
//   }
// }

// // --------------------------------------------------
// // Update ACL + log previous record
// // --------------------------------------------------

// export async function updateACL(
//   id,
//   payload,
//   currentUserId = 0,
//   ip = null
// ) {
//   const authId = validatePositiveId(id, "ACL ID");
//   const validated = validatePayload(payload);

//   await Promise.all([
//     verifyRoleExists(validated.priviledge_id),
//     verifyModuleExists(validated.menu_id),
//   ]);

//   const session = await mongoose.startSession();

//   try {
//     let updatedRecord;

//     await session.withTransaction(async () => {
//       const existing = await ACL.findOne({
//         auth_id: authId,
//       }).session(session);

//       if (!existing) {
//         throw new Error("ACL record not found.");
//       }

//       const duplicate = await ACL.findOne({
//         priviledge_id: validated.priviledge_id,
//         menu_id: validated.menu_id,
//         auth_id: { $ne: authId },
//       }).session(session);

//       if (duplicate) {
//         throw new Error(
//           "Privilege Name and Controller should be unique."
//         );
//       }

//       const { _id, ...oldRecord } = existing.toObject();

//       existing.priviledge_id = validated.priviledge_id;
//       existing.menu_id = validated.menu_id;
//       existing.auth_function = validated.auth_function;
//       existing.status = validated.status;
//       existing.edit_date = new Date();
//       existing.edit_by = Number(currentUserId) || 0;
//       existing.remote_address = ip;

//       await existing.save({ session });

//       const logId = await getNextSequence(
//         ACL_LOG_COUNTER,
//         session
//       );

//       await ACLLog.create(
//         [
//           {
//             id: logId,
//             ...oldRecord,
//             operation_type: 1,
//             log_created_by: Number(currentUserId) || 0,
//             log_created_date: new Date(),
//           },
//         ],
//         { session }
//       );

//       updatedRecord = existing.toObject();
//     });

//     return updatedRecord;
//   } finally {
//     await session.endSession();
//   }
// }

// // --------------------------------------------------
// // Delete ACL + log previous record
// // --------------------------------------------------

// export async function deleteACL(
//   id,
//   currentUserId = 0
// ) {
//   const authId = validatePositiveId(id, "ACL ID");

//   const session = await mongoose.startSession();

//   try {
//     let deletedRecord;

//     await session.withTransaction(async () => {
//       const existing = await ACL.findOne({
//         auth_id: authId,
//       }).session(session);

//       if (!existing) {
//         throw new Error("ACL record not found.");
//       }

//       const { _id, ...oldRecord } = existing.toObject();

//       const logId = await getNextSequence(
//         ACL_LOG_COUNTER,
//         session
//       );

//       await ACLLog.create(
//         [
//           {
//             id: logId,
//             ...oldRecord,
//             operation_type: 2,
//             log_created_by: Number(currentUserId) || 0,
//             log_created_date: new Date(),
//           },
//         ],
//         { session }
//       );

//       await ACL.deleteOne({
//         auth_id: authId,
//       }).session(session);

//       deletedRecord = oldRecord;
//     });

//     return deletedRecord;
//   } finally {
//     await session.endSession();
//   }
// }




import mongoose from "mongoose";

import ACL from "./acl.model.js";
import ACLLog from "./aclLog.model.js";

import Role from "../role/role.model.js";
import AccessList from "../accessList/accessList.model.js";
import Admin from "../admin/admin.model.js";

import {
  getNextSequence,
  initializeSequenceCounter,
} from "../../utils/counter.util.js";

const ACL_COUNTER = "acl_id";
const ACL_LOG_COUNTER = "acl_log_id";

// --------------------------------------------------
// Validation helpers
// --------------------------------------------------

function validatePositiveId(value, fieldName) {
  const id = Number(value);

  if (!Number.isInteger(id) || id < 1) {
    throw new Error(`Please select a valid ${fieldName}.`);
  }

  return id;
}

function validatePayload(payload = {}) {
  const priviledge_id = validatePositiveId(
    payload.priviledge_id ?? payload.pid,
    "Privilege"
  );

  const menu_id = validatePositiveId(
    payload.menu_id,
    "Module"
  );

  const status = Number(payload.status);

  if (![0, 1].includes(status)) {
    throw new Error("Invalid status.");
  }

  let auth_function = "";

  const functions =
    payload.function_name ?? payload.auth_function;

  if (functions !== undefined && functions !== null) {
    if (!Array.isArray(functions)) {
      throw new Error("Function names must be provided as a list.");
    }

    const cleanedFunctions = functions.map((item) =>
      String(item).trim()
    );

    if (
      cleanedFunctions.some(
        (item) =>
          !item ||
          !/^[a-zA-Z,_\-\s]+$/.test(item)
      )
    ) {
      throw new Error("Please enter valid function names.");
    }

    auth_function = cleanedFunctions.join(",");
  }

  if (auth_function.length > 512) {
    throw new Error(
      "Function names must not exceed 512 characters."
    );
  }

  return {
    priviledge_id,
    menu_id,
    auth_function,
    status,
  };
}

// --------------------------------------------------
// Verify role and module
// --------------------------------------------------

async function verifyRoleExists(roleId, session = null) {
  const query = Role.findOne({
    id: roleId,
    isdelete: 0,
  });

  if (session) query.session(session);

  const role = await query.lean();

  if (!role) {
    throw new Error(
      "Selected Privilege does not exist or is deleted."
    );
  }

  return role;
}

async function verifyModuleExists(menuId, session = null) {
  const query = AccessList.findOne({
    menu_id: menuId,
    status: 1,
  });

  if (session) query.session(session);

  const moduleRecord = await query.lean();

  if (!moduleRecord) {
    throw new Error(
      "Selected Module does not exist or is inactive."
    );
  }

  return moduleRecord;
}

// --------------------------------------------------
// Dropdown data
// --------------------------------------------------

export async function getActiveRoles() {
  return Role.find({
    isdelete: 0,
  })
    .sort({ upm_name: 1 })
    .select("id upm_name")
    .lean();
}

export async function getActiveModules() {
  return AccessList.find({
    status: 1,
  })
    .sort({ controller_title: 1 })
    .select("menu_id controller_title auth_function_name")
    .lean();
}

// --------------------------------------------------
// Audit user enrichment
// --------------------------------------------------

async function enrichAuditUsers(records) {
  if (!records.length) return records;

  const adminIds = [
    ...new Set(
      records
        .flatMap((record) => [
          Number(record.added_by),
          Number(record.edit_by),
        ])
        .filter(
          (id) => Number.isInteger(id) && id > 0
        )
    ),
  ];

  if (!adminIds.length) {
    return records.map((record) => ({
      ...record,
      admin_name: "-",
      edited_name: "-",
    }));
  }

  const admins = await Admin.find({
    admin_id: { $in: adminIds },
  })
    .select(
      "admin_id admin_username admin_upm_id"
    )
    .lean();

  const roleIds = [
    ...new Set(
      admins
        .map((admin) => admin.admin_upm_id)
        .filter(
          (id) => Number.isInteger(id) && id > 0
        )
    ),
  ];

  const roles = await Role.find({
    id: { $in: roleIds },
  })
    .select("id upm_name")
    .lean();

  const roleMap = new Map(
    roles.map((role) => [
      role.id,
      role.upm_name,
    ])
  );

  const adminMap = new Map(
    admins.map((admin) => [
      admin.admin_id,
      `${admin.admin_username} (${
        roleMap.get(admin.admin_upm_id) || "-"
      })`,
    ])
  );

  return records.map((record) => ({
    ...record,
    admin_name:
      adminMap.get(Number(record.added_by)) || "-",
    edited_name:
      adminMap.get(Number(record.edit_by)) || "-",
  }));
}

// --------------------------------------------------
// List ACL records
// --------------------------------------------------

export async function getAllACLs() {
  const records = await ACL.find()
    .sort({ priviledge_id: 1 })
    .lean();

  if (!records.length) return [];

  const roleIds = [
    ...new Set(
      records.map((record) => record.priviledge_id)
    ),
  ];

  const menuIds = [
    ...new Set(
      records.map((record) => record.menu_id)
    ),
  ];

  const [roles, modules] = await Promise.all([
    Role.find({
      id: { $in: roleIds },
      isdelete: 0,
    })
      .select("id upm_name")
      .lean(),

    AccessList.find({
      menu_id: { $in: menuIds },
    })
      .select("menu_id controller_title")
      .lean(),
  ]);

  const roleMap = new Map(
    roles.map((role) => [role.id, role])
  );

  const moduleMap = new Map(
    modules.map((item) => [
      item.menu_id,
      item,
    ])
  );

  const validRecords = records
    .filter(
      (record) =>
        roleMap.has(record.priviledge_id) &&
        moduleMap.has(record.menu_id)
    )
    .map((record) => ({
      ...record,
      role: roleMap.get(record.priviledge_id),
      module: moduleMap.get(record.menu_id),
    }));

  return enrichAuditUsers(validRecords);
}

// --------------------------------------------------
// Get one ACL record
// --------------------------------------------------

export async function getACLById(id) {
  const authId = validatePositiveId(id, "ACL ID");

  const record = await ACL.findOne({
    auth_id: authId,
  }).lean();

  if (!record) {
    throw new Error("ACL record not found.");
  }

  const [role, moduleRecord] = await Promise.all([
    Role.findOne({
      id: record.priviledge_id,
    })
      .select("id upm_name")
      .lean(),

    AccessList.findOne({
      menu_id: record.menu_id,
    })
      .select(
        "menu_id controller_title auth_function_name"
      )
      .lean(),
  ]);

  const [enriched] = await enrichAuditUsers([record]);

  return {
    ...enriched,
    role: role ?? null,
    module: moduleRecord ?? null,
  };
}

// --------------------------------------------------
// Create ACL
// --------------------------------------------------

export async function createACL(
  payload,
  currentUserId = 0,
  ip = null
) {
  const validated = validatePayload(payload);

  await Promise.all([
    verifyRoleExists(validated.priviledge_id),
    verifyModuleExists(validated.menu_id),
  ]);

  const duplicate = await ACL.findOne({
    priviledge_id: validated.priviledge_id,
    menu_id: validated.menu_id,
  }).lean();

  if (duplicate) {
    throw new Error(
      "Privilege Name and Controller should be unique."
    );
  }

  await initializeSequenceCounter(
    ACL_COUNTER,
    ACL,
    "auth_id"
  );

  const session = await mongoose.startSession();

  try {
    let createdRecord;

    await session.withTransaction(async () => {
      const duplicateInsideTransaction = await ACL.findOne({
        priviledge_id: validated.priviledge_id,
        menu_id: validated.menu_id,
      }).session(session);

      if (duplicateInsideTransaction) {
        throw new Error(
          "Privilege Name and Controller should be unique."
        );
      }

      const auth_id = await getNextSequence(
        ACL_COUNTER,
        session
      );

      const record = new ACL({
        auth_id,
        ...validated,
        added_date: new Date(),
        added_by: Number(currentUserId) || 0,
        edit_date: null,
        edit_by: 0,
        remote_address: ip,
      });

      await record.save({ session });

      createdRecord = record.toObject();
    });

    return createdRecord;
  } finally {
    await session.endSession();
  }
}

// --------------------------------------------------
// Update ACL + log previous record
// --------------------------------------------------

export async function updateACL(
  id,
  payload,
  currentUserId = 0,
  ip = null
) {
  const authId = validatePositiveId(id, "ACL ID");
  const validated = validatePayload(payload);

  await Promise.all([
    verifyRoleExists(validated.priviledge_id),
    verifyModuleExists(validated.menu_id),
  ]);

  await initializeSequenceCounter(
    ACL_LOG_COUNTER,
    ACLLog,
    "id"
  );

  const session = await mongoose.startSession();

  try {
    let updatedRecord;

    await session.withTransaction(async () => {
      const existing = await ACL.findOne({
        auth_id: authId,
      }).session(session);

      if (!existing) {
        throw new Error("ACL record not found.");
      }

      const duplicate = await ACL.findOne({
        priviledge_id: validated.priviledge_id,
        menu_id: validated.menu_id,
        auth_id: { $ne: authId },
      }).session(session);

      if (duplicate) {
        throw new Error(
          "Privilege Name and Controller should be unique."
        );
      }

      const { _id, ...oldRecord } = existing.toObject();

      existing.priviledge_id = validated.priviledge_id;
      existing.menu_id = validated.menu_id;
      existing.auth_function = validated.auth_function;
      existing.status = validated.status;
      existing.edit_date = new Date();
      existing.edit_by = Number(currentUserId) || 0;
      existing.remote_address = ip;

      await existing.save({ session });

      const logId = await getNextSequence(
        ACL_LOG_COUNTER,
        session
      );

      await ACLLog.create(
        [
          {
            ...oldRecord,
            id: logId,
            operation_type: 1,
            log_created_by: Number(currentUserId) || 0,
            log_created_date: new Date(),
          },
        ],
        { session }
      );

      updatedRecord = existing.toObject();
    });

    return updatedRecord;
  } finally {
    await session.endSession();
  }
}

// --------------------------------------------------
// Delete ACL + log previous record
// --------------------------------------------------

export async function deleteACL(
  id,
  currentUserId = 0
) {
  const authId = validatePositiveId(id, "ACL ID");

  await initializeSequenceCounter(
    ACL_LOG_COUNTER,
    ACLLog,
    "id"
  );

  const session = await mongoose.startSession();

  try {
    let deletedRecord;

    await session.withTransaction(async () => {
      const existing = await ACL.findOne({
        auth_id: authId,
      }).session(session);

      if (!existing) {
        throw new Error("ACL record not found.");
      }

      const { _id, ...oldRecord } = existing.toObject();

      const logId = await getNextSequence(
        ACL_LOG_COUNTER,
        session
      );

      await ACLLog.create(
        [
          {
            ...oldRecord,
            id: logId,
            operation_type: 2,
            log_created_by: Number(currentUserId) || 0,
            log_created_date: new Date(),
          },
        ],
        { session }
      );

      await ACL.deleteOne({
        auth_id: authId,
      }).session(session);

      deletedRecord = oldRecord;
    });

    return deletedRecord;
  } finally {
    await session.endSession();
  }
}
