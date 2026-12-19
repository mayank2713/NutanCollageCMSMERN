import fs from "node:fs";
import mongoose from "mongoose";
import "dotenv/config";

const sqlPath = "C:\\Users\\SGI\\Downloads\\nutanclg_db.sql";
const dbName = "nutancollege_cms_test";
const applyChanges = process.argv.includes("--apply");
const FRONT_USER_ADMIN_FIELDS = [
  "user_id",
  "user_full_name",
  "user_email",
  "user_type",
  "username",
  "user_mobile",
  "user_phone_no",
  "image",
  "designation",
  "add_date",
  "added_by",
  "edit_date",
  "edit_by",
  "user_last_login",
  "user_email_verification_status",
  "user_email_verification_date",
  "user_mobile_verification_status",
  "user_mobile_verification_date",
  "is_new_user",
  "status",
  "device_type",
  "user_source",
  "modify_datetime_by_admin",
  "modify_by_admin",
  "login_otp_enable_disable_status",
  "login_otp_enable_disable_datetime",
];

function parseSqlString(input, start) {
  const quote = input[start];
  let value = "";
  for (let i = start + 1; i < input.length; i += 1) {
    const char = input[i];
    if (char === "\\" && i + 1 < input.length) {
      const next = input[i + 1];
      if (next === quote || next === "\\") {
        value += next;
        i += 1;
      } else if (next === "r") {
        value += "\r";
        i += 1;
      } else if (next === "n") {
        value += "\n";
        i += 1;
      } else {
        value += char;
      }
    } else if (char === quote) {
      if (input[i + 1] === quote) {
        value += quote;
        i += 1;
      } else {
        return { value, end: i };
      }
    } else {
      value += char;
    }
  }
  throw new Error(`Unterminated SQL string near ${JSON.stringify(input.slice(start, start + 120))}`);
}

function parseSqlValue(input, start) {
  while (/\s/.test(input[start] || "")) start += 1;
  if (input[start] === "'" || input[start] === '"') {
    const parsed = parseSqlString(input, start);
    return { value: parsed.value, end: parsed.end };
  }
  let end = start;
  while (end < input.length && !/[,)]/.test(input[end])) end += 1;
  const raw = input.slice(start, end).trim();
  if (/^NULL$/i.test(raw)) return { value: null, end: end - 1 };
  if (/^[+-]?\d+$/.test(raw)) return { value: Number(raw), end: end - 1 };
  if (/^[+-]?(?:\d+\.\d*|\.\d+|\d+)$/i.test(raw)) return { value: Number(raw), end: end - 1 };
  return { value: raw, end: end - 1 };
}

function parseTuple(input, start) {
  let index = start;
  while (input[index] !== "(" && index < input.length) index += 1;
  if (input[index] !== "(") return null;
  const values = [];
  index += 1;
  while (index < input.length) {
    const parsed = parseSqlValue(input, index);
    values.push(parsed.value);
    index = parsed.end + 1;
    while (/\s/.test(input[index] || "")) index += 1;
    if (input[index] === ",") {
      index += 1;
      continue;
    }
    if (input[index] === ")") {
      index += 1;
      break;
    }
  }
  return { values, end: index };
}

function parseInsertTable(sql, tableName) {
  const escaped = tableName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const expression = new RegExp(
    `INSERT\\s+INTO\\s+\`${escaped}\`\\s*\\(([^)]*)\\)\\s*VALUES\\s*`,
    "ig"
  );
  const columns = [];
  const rows = [];

  for (const match of sql.matchAll(expression)) {
    if (!columns.length) {
      columns.push(
        ...match[1]
          .split(",")
          .map((item) => item.trim().replace(/^`|`$/g, ""))
      );
    }

    let quote = null;
    let end = match.index + match[0].length;
    for (let i = end; i < sql.length; i += 1) {
      const char = sql[i];
      if (char === "\\" && quote && i + 1 < sql.length) {
        i += 1;
        continue;
      }
      if (quote) {
        if (char === quote) {
          if (sql[i + 1] === quote) i += 1;
          else quote = null;
        }
        continue;
      }
      if (char === "'" || char === '"') {
        quote = char;
        continue;
      }
      if (char === ";") {
        end = i;
        break;
      }
    }

    const valuesText = sql.slice(match.index + match[0].length, end);
    let index = 0;
    while (index < valuesText.length) {
      const tuple = parseTuple(valuesText, index);
      if (!tuple) break;
      rows.push(tuple.values);
      index = tuple.end;
    }
  }

  return { columns, rows };
}

function normalizeDateValue(value) {
  if (typeof value !== "string") return value;
  if (/^0000-00-00/.test(value)) return null;
  if (/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2})?$/.test(value)) {
    const isoValue = value.includes(" ")
      ? `${value.replace(" ", "T")}+05:30`
      : `${value}T00:00:00+05:30`;
    const date = new Date(isoValue);
    return Number.isNaN(date.getTime()) ? value : date;
  }
  return value;
}

function valuesMatch(left, right) {
  const normalizedLeft = normalizeDateValue(left);
  const normalizedRight = normalizeDateValue(right);

  if (normalizedLeft instanceof Date && normalizedRight instanceof Date) {
    return normalizedLeft.getTime() === normalizedRight.getTime();
  }

  return Object.is(normalizedLeft, normalizedRight);
}

async function importTable(db, sql, tableName, primaryKey, allowedColumns = null) {
  const { columns: sourceColumns, rows } = parseInsertTable(sql, tableName);
  const selectedColumns = allowedColumns
    ? sourceColumns.filter((column) => allowedColumns.includes(column))
    : sourceColumns;
  const columnIndexes = selectedColumns.map((column) => sourceColumns.indexOf(column));
  const collection = db.collection(tableName);
  const existingBefore = await collection.countDocuments();
  if (!sourceColumns.length) {
    return {
      sqlTable: tableName,
      mongoCollection: tableName,
      originalCount: 0,
      existingCountBefore: existingBefore,
      existingCountAfter: existingBefore,
      missingCount: 0,
      importedCount: 0,
      duplicateSourceRows: 0,
      duplicateIds: [],
      missingIds: [],
      mongoOnlyIds: [],
      conflicts: [],
      primaryKey,
    };
  }

  let missing = 0;
  let imported = 0;
  let duplicateSourceRows = 0;
  const missingIds = [];
  const conflicts = [];
  const seenPrimaryKeys = new Set();
  const duplicateIds = [];
  const existingRows = await collection.find(
    {},
    { projection: { [primaryKey]: 1, _id: 0 } }
  ).toArray();
  const existingCounts = new Map();
  existingRows.forEach((row) => {
    const key = `${typeof row[primaryKey]}:${row[primaryKey]}`;
    existingCounts.set(key, (existingCounts.get(key) || 0) + 1);
  });
  existingCounts.forEach((count, key) => {
    if (count > 1) duplicateIds.push(key.slice(key.indexOf(":") + 1));
  });

  for (const values of rows) {
    const document = {};
    selectedColumns.forEach((column, index) => {
      document[column] = normalizeDateValue(values[columnIndexes[index]] ?? null);
    });

    const primaryValue = document[primaryKey];
    if (primaryValue === undefined || primaryValue === null) continue;

    const sourceKey = `${typeof primaryValue}:${primaryValue}`;
    if (seenPrimaryKeys.has(sourceKey)) {
      duplicateSourceRows += 1;
      duplicateIds.push(String(primaryValue));
      continue;
    }
    seenPrimaryKeys.add(sourceKey);

    const existing = await collection.findOne({ [primaryKey]: primaryValue });
    if (!existing) {
      missing += 1;
      missingIds.push(primaryValue);
      if (applyChanges) {
        await collection.insertOne(document);
        imported += 1;
      }
    } else {
      const differingFields = selectedColumns.filter(
        (column) => !valuesMatch(existing[column], document[column])
      );
      if (differingFields.length) {
        conflicts.push({
          primaryValue,
          fields: differingFields,
        });
      }
    }
  }

  return {
    sqlTable: tableName,
    mongoCollection: tableName,
    originalCount: rows.length,
    existingCountBefore: existingBefore,
    existingCountAfter: await collection.countDocuments(),
    missingCount: missing,
    missingIds,
    mongoOnlyIds: existingRows
      .map((row) => row[primaryKey])
      .filter((id) => id !== undefined && id !== null)
      .filter((id) => !seenPrimaryKeys.has(`${typeof id}:${id}`)),
    importedCount: imported,
    duplicateSourceRows,
    duplicateIds,
    conflicts,
    primaryKey,
    ...(allowedColumns
      ? {
          sourceFieldCount: sourceColumns.length,
          importedFieldCount: selectedColumns.length,
          excludedCredentialAndVerificationFields: sourceColumns.filter(
            (column) => !allowedColumns.includes(column)
          ),
        }
      : {}),
  };
}

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing.");

await mongoose.connect(uri, { dbName });
const db = mongoose.connection.db;
const sql = fs.readFileSync(sqlPath, "utf8");

const report = [];
const tables = [
  ["tbl_users", "user_id", FRONT_USER_ADMIN_FIELDS],
  ["tbl_menu", "id"],
  ["tbl_menu_modules", "module_id"],
  ["tbl_menu_type", "menu_type_id"],
  ["tbl_pages", "page_id"],
  ["tbl_pages_log", "log_id"],
  ["comm_academic", "id"],
  ["comm_modelpapers", "id"],
  ["comm_student", "id"],
  ["comm_timetable", "id"],
  ["comm_syllabus", "id"],
  ["comm_results", "id"],
  ["comm_reports_category", "cat_id"],
  ["comm_reports", "id"],
  ["comm_circular_category", "cat_id"],
  ["comm_circular_section", "cat_id"],
  ["comm_circulars", "id"],
  ["comm_forms_download", "id"],
  ["comm_contact", "id"],
  ["comm_contact_category", "cat_id"],
  ["comm_contact_designation", "d_id"],
  ["comm_important_links", "id"],
  ["comm_important_website", "id"],
  ["comm_location", "id"],
  ["comm_rti", "id"],
  ["comm_admitcard", "id"],
  ["tbl_group", "group_id"],
  ["tbl_outcome", "outcome_id"],
  ["tbl_output", "output_id"],
  ["tbl_output_dept", "id"],
  ["tbl_output_budget", "id"],
  ["tbl_activity", "activity_id"],
  ["tbl_activity_dependency", "id"],
  ["tbl_activity_log", "id"],
  ["tbl_activity_progress", "progress_id"],
  ["tbl_activity_progress_history", "progress_history_id"],
  ["comm_rules_acts", "id"],
  ["comm_rules_acts_category", "cat_id"],
  ["comm_splproject", "id"],
  ["comm_splproject_category", "cat_id"],
  ["comm_tender", "id"],
  ["comm_video_gallery", "id"],
  ["comm_video_gallery_category", "cat_id"],
  ["m_department", "department_id"],
  ["tbl_photo_gallery_category", "cat_id"],
  ["comm_settings", "id"],
  ["tbl_sliders", "id"],
  ["comm_services", "id"],
  ["comm_social", "id"],
  ["comm_collegestats", "id"],
  ["home_features", "id"],
  ["comm_statistics", "id"],
  ["comm_news", "id"],
  ["comm_noticeboard", "id"],
  ["comm_events", "id"],
  ["comm_explore_departments", "id"],
  ["tbl_photo_gallery", "id"],
  ["comm_excellence", "id"],
  ["comm_testimonials", "id"],
  ["comm_messages", "id"],
  ["comm_authority", "cat_id"],
];
const selectedTablesArgument = process.argv
  .find((argument) => argument.startsWith("--tables="))
  ?.slice("--tables=".length);
const requestedTables = selectedTablesArgument
  ? selectedTablesArgument.split(",").map((tableName) => tableName.trim()).filter(Boolean)
  : null;
const selectedTable = process.argv
  .find((argument) => argument.startsWith("--table="))
  ?.slice("--table=".length);
const selectedTables = requestedTables
  ? tables.filter(([tableName]) => requestedTables.includes(tableName))
  : selectedTable
    ? tables.filter(([tableName]) => tableName === selectedTable)
  : tables;
if (selectedTable && !selectedTables.length) {
  throw new Error(`Unknown import table: ${selectedTable}`);
}
if (requestedTables && selectedTables.length !== new Set(requestedTables).size) {
  const found = new Set(selectedTables.map(([tableName]) => tableName));
  const unknown = requestedTables.filter((tableName) => !found.has(tableName));
  throw new Error(`Unknown import table(s): ${unknown.join(", ")}`);
}

for (const [tableName, primaryKey, allowedColumns] of selectedTables) {
  report.push(await importTable(db, sql, tableName, primaryKey, allowedColumns));
}

console.log(JSON.stringify({
  mode: applyChanges ? "apply" : "dry-run",
  targetDatabase: dbName,
  sourceSql: sqlPath,
  tables: report,
}, null, 2));

await mongoose.disconnect();
