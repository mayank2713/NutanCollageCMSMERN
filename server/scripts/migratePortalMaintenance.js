import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  PORTAL_MAINTENANCE_COLLECTION,
} from "../src/modules/masterManagement/portalMaintenance.model.js";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const SQL_COLUMNS = [
  "id",
  "maintenance_status",
  "remarks",
  "created_date",
  "created_by",
  "updated_date",
  "updated_by",
];
const RECORD_FIELDS = SQL_COLUMNS;
const NUMERIC_FIELDS = new Set([
  "id",
  "maintenance_status",
  "created_by",
  "updated_by",
]);
const EXPECTED_SQL_TYPES = {
  id: /^int\(11\)\s+not\s+null/i,
  maintenance_status: /^tinyint\(4\)\s+not\s+null\s+default\s+0/i,
  remarks: /^varchar\(255\)\s+default\s+null/i,
  created_date: /^datetime\s+default\s+null/i,
  created_by: /^int\(11\)\s+not\s+null\s+default\s+0/i,
  updated_date: /^datetime\s+default\s+null/i,
  updated_by: /^int\(11\)\s+default\s+0/i,
};

function parseSqlValue(text, index) {
  if (text[index] === "'") {
    let value = "";
    index += 1;
    while (index < text.length) {
      const character = text[index];
      if (character === "\\") {
        const escaped = text[index + 1];
        const escapes = {
          0: "\0",
          b: "\b",
          n: "\n",
          r: "\r",
          t: "\t",
          Z: "\x1a",
          "\\": "\\",
          "'": "'",
          '"': '"',
        };
        value += escapes[escaped] ?? escaped;
        index += 2;
      } else if (character === "'" && text[index + 1] === "'") {
        value += "'";
        index += 2;
      } else if (character === "'") {
        return { value, index: index + 1 };
      } else {
        value += character;
        index += 1;
      }
    }
    throw new Error("Unterminated quoted value in SQL dump.");
  }

  const start = index;
  while (index < text.length && text[index] !== "," && text[index] !== ")") {
    index += 1;
  }
  const token = text.slice(start, index).trim();
  if (!token) throw new Error("Empty value in SQL dump.");
  if (/^null$/i.test(token)) return { value: null, index };
  if (/^-?\d+$/.test(token)) return { value: Number(token), index };
  return { value: token, index };
}

function parseSqlTuples(text) {
  const rows = [];
  let index = 0;

  while (index < text.length) {
    while (/\s|,/.test(text[index] || "")) index += 1;
    if (index >= text.length) break;
    if (text[index] !== "(") throw new Error("Expected a row tuple in SQL dump.");
    index += 1;

    const row = [];
    while (index < text.length) {
      while (/\s/.test(text[index] || "")) index += 1;
      const parsed = parseSqlValue(text, index);
      row.push(parsed.value);
      index = parsed.index;
      while (/\s/.test(text[index] || "")) index += 1;

      if (text[index] === ",") {
        index += 1;
        continue;
      }
      if (text[index] === ")") {
        index += 1;
        break;
      }
      throw new Error("Expected a comma or closing tuple in SQL dump.");
    }
    rows.push(row);
  }
  return rows;
}

function assertSqlTableDefinition(sql) {
  const tableMatch = sql.match(
    /CREATE\s+TABLE\s+`m_portal_maintenance`\s*\(([\s\S]*?)\)\s*ENGINE=/i
  );
  if (!tableMatch) throw new Error("The SQL dump has no m_portal_maintenance definition.");

  const definitions = new Map(
    [...tableMatch[1].matchAll(/^\s*`([^`]+)`\s+([^\n,]+(?:\([^)]+\)[^\n,]*)?)/gm)]
      .map(([, name, definition]) => [name, definition.trim().replace(/,$/, "")])
  );
  const columns = [...definitions.keys()];
  if (columns.length !== SQL_COLUMNS.length ||
      SQL_COLUMNS.some((column, index) => columns[index] !== column)) {
    throw new Error("The maintenance SQL columns do not match the expected legacy schema.");
  }
  for (const [column, pattern] of Object.entries(EXPECTED_SQL_TYPES)) {
    if (!pattern.test(definitions.get(column) || "")) {
      throw new Error(`Unexpected SQL type or nullability for ${column}.`);
    }
  }
  if (!/ALTER\s+TABLE\s+`m_portal_maintenance`\s+ADD\s+PRIMARY\s+KEY\s*\(`id`\)/i.test(sql) ||
      !/ALTER\s+TABLE\s+`m_portal_maintenance`\s+MODIFY\s+`id`\s+int\(11\)\s+NOT\s+NULL\s+AUTO_INCREMENT,\s*AUTO_INCREMENT\s*=\s*5/i.test(sql)) {
    throw new Error("The maintenance SQL primary key or auto-increment definition is unexpected.");
  }
}

export function parseMaintenanceSql(sql) {
  assertSqlTableDefinition(sql);
  const statements = [
    ...sql.matchAll(
      /INSERT\s+INTO\s+`m_portal_maintenance`\s*\(([^)]*)\)\s*VALUES\s*([\s\S]*?);/gi
    ),
  ];
  if (statements.length !== 1) {
    throw new Error("Expected one INSERT statement for m_portal_maintenance.");
  }

  const columns = statements[0][1]
    .split(",")
    .map((column) => column.trim().replace(/^`|`$/g, ""));
  if (columns.length !== SQL_COLUMNS.length ||
      SQL_COLUMNS.some((column, index) => columns[index] !== column)) {
    throw new Error("The maintenance INSERT columns do not match the legacy schema.");
  }

  const tuples = parseSqlTuples(statements[0][2]);
  const records = tuples.map((tuple) => {
    if (tuple.length !== columns.length) {
      throw new Error("A maintenance record has a different number of values than columns.");
    }
    const record = Object.fromEntries(columns.map((column, index) => [
      column,
      NUMERIC_FIELDS.has(column) && tuple[index] !== null
        ? Number(tuple[index])
        : tuple[index],
    ]));
    if (!Number.isSafeInteger(record.id) || record.id < 1) {
      throw new Error("Maintenance IDs must be positive integers.");
    }
    if (![0, 1].includes(record.maintenance_status)) {
      throw new Error(`Maintenance record ${record.id} has an invalid status.`);
    }
    for (const field of ["created_by", "updated_by"]) {
      if (!Number.isSafeInteger(record[field]) || record[field] < 0) {
        throw new Error(`Maintenance record ${record.id} has an invalid ${field}.`);
      }
    }
    if (record.remarks !== null &&
        (typeof record.remarks !== "string" || record.remarks.length > 255)) {
      throw new Error(`Maintenance record ${record.id} has invalid remarks.`);
    }
    for (const field of ["created_date", "updated_date"]) {
      if (record[field] !== null &&
          (typeof record[field] !== "string" ||
            !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(record[field]))) {
        throw new Error(`Maintenance record ${record.id} has an invalid ${field}.`);
      }
    }
    return record;
  });

  const ids = records.map((record) => record.id);
  if (records.length !== 4 ||
      new Set(ids).size !== ids.length ||
      ids.slice().sort((left, right) => left - right).join(",") !== "1,2,3,4") {
    throw new Error("Expected the four original maintenance records with IDs 1 through 4.");
  }
  return records;
}

function normalizeId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Existing maintenance data has a missing or invalid ID.");
  }
  return id;
}

function maintenanceRecordsMatch(existing, expected) {
  return RECORD_FIELDS.every((field) => {
    if (NUMERIC_FIELDS.has(field)) {
      return Number(existing[field]) === expected[field];
    }
    return existing[field] === expected[field];
  });
}

export function planMaintenanceMigration(records, existingDocuments) {
  const existingById = new Map();
  for (const document of existingDocuments) {
    const id = normalizeId(document.id);
    if (existingById.has(id)) {
      throw new Error(`Existing maintenance data has duplicate ID ${id}.`);
    }
    existingById.set(id, document);
  }

  const identicalIds = [];
  const insertRecords = [];
  for (const record of records) {
    const existing = existingById.get(record.id);
    if (!existing) {
      insertRecords.push(record);
    } else if (maintenanceRecordsMatch(existing, record)) {
      identicalIds.push(record.id);
    } else {
      throw new Error(
        `Maintenance ID ${record.id} already exists with different data; no writes are safe.`
      );
    }
  }

  const existingLatest = [...existingDocuments].sort(
    (left, right) => normalizeId(right.id) - normalizeId(left.id)
  )[0];
  const sourceLatest = records.reduce(
    (latest, record) => record.id > latest.id ? record : latest,
    records[0]
  );
  const beforeStatus = existingLatest
    ? Number(existingLatest.maintenance_status)
    : 0;
  const projectedLatest = existingLatest &&
      normalizeId(existingLatest.id) > sourceLatest.id
    ? existingLatest
    : sourceLatest;
  const afterStatus = Number(projectedLatest.maintenance_status);
  if (![0, 1].includes(beforeStatus) || ![0, 1].includes(afterStatus)) {
    throw new Error("Unable to determine the current or migrated portal status.");
  }

  return {
    identicalIds,
    insertRecords,
    beforeStatus,
    afterStatus,
    statusWouldChange: beforeStatus !== afterStatus,
    projectedLatestId: normalizeId(projectedLatest.id),
  };
}

async function ensureUniqueIdIndex(collection) {
  let indexes = [];
  try {
    indexes = await collection.listIndexes().toArray();
  } catch (error) {
    if (error.code !== 26 && error.codeName !== "NamespaceNotFound") throw error;
  }

  const idIndex = indexes.find(
    (index) => Object.keys(index.key || {}).length === 1 && index.key.id === 1
  );
  if (idIndex?.unique) return;
  if (idIndex) {
    throw new Error(
      "A non-unique maintenance ID index exists; it was not changed. Resolve it before applying."
    );
  }
  await collection.createIndex(
    { id: 1 },
    { unique: true, name: "portal_maintenance_id_unique" }
  );
}

function statusName(status) {
  return status === 1 ? "under maintenance" : "portal online";
}

export async function runMigration({ sourcePath, apply = false, allowStatusChange = false }) {
  const sql = await readFile(sourcePath, "utf8");
  const records = parseMaintenanceSql(sql);
  const collection = mongoose.connection.db.collection(
    PORTAL_MAINTENANCE_COLLECTION
  );
  const existingDocuments = await collection.find({}).toArray();
  const plan = planMaintenanceMigration(records, existingDocuments);

  if (apply && plan.statusWouldChange && !allowStatusChange) {
    throw new Error(
      `The migration would change the portal from ${statusName(plan.beforeStatus)} to ` +
      `${statusName(plan.afterStatus)}. Re-run only with --allow-status-change if intended.`
    );
  }

  const report = {
    mode: apply ? "apply" : "dry-run",
    database: mongoose.connection.name,
    collection: PORTAL_MAINTENANCE_COLLECTION,
    sourcePath,
    sourceRecordCount: records.length,
    sourceRecords: records,
    existingDocumentCount: existingDocuments.length,
    identicalRecordIds: plan.identicalIds,
    wouldInsertRecordIds: plan.insertRecords.map((record) => record.id),
    currentPortalStatus: statusName(plan.beforeStatus),
    projectedPortalStatus: statusName(plan.afterStatus),
    projectedLatestRecordId: plan.projectedLatestId,
    statusWouldChange: plan.statusWouldChange,
  };

  if (!apply) return report;

  await ensureUniqueIdIndex(collection);
  if (plan.insertRecords.length) {
    await collection.bulkWrite(
      plan.insertRecords.map((record) => ({
        updateOne: {
          filter: { id: record.id },
          update: { $setOnInsert: record },
          upsert: true,
        },
      })),
      { ordered: true }
    );
  }

  const importedDocuments = await collection
    .find({ id: { $in: records.map((record) => record.id) } })
    .toArray();
  const importedVerification = planMaintenanceMigration(records, importedDocuments);
  if (importedVerification.insertRecords.length > 0) {
    throw new Error("Post-migration verification found missing maintenance records.");
  }
  const finalDocuments = await collection.find({}).toArray();
  const finalVerification = planMaintenanceMigration(records, finalDocuments);
  if (finalVerification.afterStatus !== plan.afterStatus ||
      finalVerification.projectedLatestId !== plan.projectedLatestId) {
    throw new Error("Post-migration verification found an unexpected portal status.");
  }

  return {
    ...report,
    insertedCount: plan.insertRecords.length,
    verifiedRecordCount: importedDocuments.length,
    verifiedMatchesSource: true,
    finalPortalStatus: statusName(finalVerification.afterStatus),
    finalLatestRecordId: finalVerification.projectedLatestId,
  };
}

function parseArguments(argv) {
  let sourcePath = "";
  let apply = false;
  let modeSpecified = false;
  let allowStatusChange = false;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--source") {
      sourcePath = argv[index + 1] || "";
      index += 1;
    } else if (argument === "--apply") {
      if (modeSpecified) throw new Error("Choose only one of --apply or --dry-run.");
      apply = true;
      modeSpecified = true;
    } else if (argument === "--dry-run") {
      if (modeSpecified) throw new Error("Choose only one of --apply or --dry-run.");
      apply = false;
      modeSpecified = true;
    } else if (argument === "--allow-status-change") {
      allowStatusChange = true;
    } else {
      throw new Error(`Unknown migration option: ${argument}`);
    }
  }

  if (!sourcePath) throw new Error("Provide the original SQL dump with --source <path>.");
  if (allowStatusChange && !apply) {
    throw new Error("--allow-status-change is only valid together with --apply.");
  }
  return {
    sourcePath: path.resolve(sourcePath),
    apply,
    allowStatusChange,
  };
}

async function main(argv) {
  dotenv.config({ path: path.resolve(SCRIPT_DIRECTORY, "../.env") });
  const options = parseArguments(argv);
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured in server/.env.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const report = await runMigration(options);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`Portal maintenance migration failed: ${error.message}`);
    process.exitCode = 1;
  });
}
