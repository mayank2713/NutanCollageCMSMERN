
import fs from "fs";

const sourceFile = "C:\\Users\\SGI\\Downloads\\nutanclg_db.sql";
const outputFile = "../tbl_admin_user_detail_migration.json";

const sql = fs.readFileSync(sourceFile, "utf8");

const insertMatch = sql.match(
  /INSERT INTO `tbl_admin_user_detail`[\s\S]*?;/
);

if (!insertMatch) {
  throw new Error("tbl_admin_user_detail INSERT not found.");
}

const insertStatement = insertMatch[0];

const columnsMatch = insertStatement.match(
  /INSERT INTO `tbl_admin_user_detail` \((.*?)\) VALUES/
);

if (!columnsMatch) {
  throw new Error("Could not extract table columns.");
}

const columns = columnsMatch[1]
  .split(",")
  .map((column) => column.trim().replace(/`/g, ""));

const valuesSection = insertStatement.split("VALUES")[1];

function extractTuples(text) {
  const tuples = [];
  let i = 0;

  while (i < text.length) {
    if (text[i] !== "(") {
      i++;
      continue;
    }

    const start = i;
    let depth = 0;
    let inString = false;
    let escaped = false;

    while (i < text.length) {
      const char = text[i];

      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (char === "\\") {
          escaped = true;
        } else if (char === "'") {
          if (text[i + 1] === "'") {
            i++;
          } else {
            inString = false;
          }
        }
      } else {
        if (char === "'") {
          inString = true;
        } else if (char === "(") {
          depth++;
        } else if (char === ")") {
          depth--;

          if (depth === 0) {
            tuples.push(text.slice(start, i + 1));
            break;
          }
        }
      }

      i++;
    }

    i++;
  }

  return tuples;
}

function parseTuple(tuple) {
  const content = tuple.slice(1, -1);
  const values = [];

  let current = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];

    if (inString) {
      current += char;

      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "'") {
        if (content[i + 1] === "'") {
          current += content[++i];
        } else {
          inString = false;
        }
      }
    } else {
      if (char === "'") {
        inString = true;
        current += char;
      } else if (char === ",") {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
  }

  values.push(current.trim());

  return values.map((value) => {
    if (value === "NULL") return null;

    if (value.startsWith("'") && value.endsWith("'")) {
      return value
        .slice(1, -1)
        .replace(/\\'/g, "'")
        .replace(/\\\\/g, "\\")
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r");
    }

    return Number(value);
  });
}

const tuples = extractTuples(valuesSection);

const records = tuples.map((tuple) => {
  const values = parseTuple(tuple);

  if (values.length !== columns.length) {
    throw new Error(
      `Column mismatch: expected ${columns.length}, received ${values.length}`
    );
  }

  return Object.fromEntries(
    columns.map((column, index) => [column, values[index]])
  );
});

if (records.length !== 72) {
  throw new Error(`Expected 72 records, found ${records.length}`);
}

fs.writeFileSync(
  outputFile,
  JSON.stringify(records, null, 2),
  "utf8"
);

console.log("Extraction successful.");
console.log("Records:", records.length);
console.log("Columns:", columns.length);
console.log("Output:", outputFile);
console.log("First original ID:", records[0].admin_user_detail_id);
console.log("Last original ID:", records[records.length - 1].admin_user_detail_id);
