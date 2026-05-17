import * as XLSX from "xlsx";

const path = process.argv[2];
if (!path) {
  console.error("usage: tsx scripts/inspect-dcas.ts <path-to-xls>");
  process.exit(1);
}

const wb = XLSX.readFile(path);
console.log("Sheets:", wb.SheetNames);

for (const name of wb.SheetNames) {
  const sheet = wb.Sheets[name];
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  console.log(`\n=== Sheet: ${name} ===`);
  console.log(
    `Range: ${sheet["!ref"]}  rows=${range.e.r - range.s.r + 1}  cols=${range.e.c - range.s.c + 1}`,
  );

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
  });
  const sample = rows[0] ?? {};
  const headers = Object.keys(sample);
  console.log(`Headers (${headers.length}):`, headers);

  console.log("\nFirst 3 rows:");
  for (const row of rows.slice(0, 3)) {
    console.log(JSON.stringify(row, null, 2));
  }
}
