import { readFileSync, existsSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
export const rows = readFileSync(
  new URL("../docs/ASSETS.md", import.meta.url),
  "utf8",
)
  .split("\n")
  .filter((x) => x.startsWith("| "))
  .slice(1)
  .map((x) =>
    x
      .split("|")
      .slice(1, -1)
      .map((x) => x.trim()),
  );
export function audit() {
  const seen = new Set();
  for (const r of rows) {
    const [category, id, name, opt, file, state] = r;
    assert.equal(r.length, 6);
    assert(/^[a-z][a-z0-9-]*$/.test(id) && name && opt && category, id);
    assert(!seen.has(file + ":" + id), id);
    seen.add(file + ":" + id);
    assert(["เสร็จ", "ยังไม่ทำ"].includes(state));
    if (state === "เสร็จ")
      assert(existsSync(new URL("../" + file, import.meta.url)), file);
  }
}
export function report() {
  writeFileSync(
    "inventory.html",
    '<!doctype html><meta charset="utf-8"><style>body{font:18px sans-serif;margin:4%;background:#fcf6e8;color:#194331}td{padding:6px 12px;border-bottom:1px solid #cecaba}strong{color:teal}</style><h1>ทรงคนอง Valley • บัญชีชิ้นงาน</h1><p>' +
      rows.length +
      ' รายการ</p><input placeholder="ค้นหาชิ้นงาน" oninput="for(let r of document.querySelectorAll(\'tr\'))r.hidden=!r.innerText.includes(this.value)"><table>' +
      rows
        .map(
          (row) =>
            "<tr>" +
            row
              .map(
                (x) =>
                  "<td>" +
                  (x === "เสร็จ" ? "<strong>" + x + "</strong>" : x) +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>",
  );
}
