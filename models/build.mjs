import { build } from "esbuild";
import { readdirSync } from "node:fs";
const files = readdirSync(".").filter((x) =>
  /^(flowers|animals|buildings|props|nature|characters)\.mjs$/.test(x),
);
files.push("../crops/harvest.mjs");
if (!files.length) throw Error("Missing categories");
await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      files
        .map((x, i) => "import * as m" + i + ' from "./' + x + '"')
        .join("\n") +
      '\nimport {show} from "./viewer.mjs";show({' +
      files.map((x, i) => x.split("/").pop().split(".")[0] + ":m" + i).join(",") +
      "})",
  },
  bundle: true,
  minify: true,
  outfile: "gallery.js",
});
import {report} from "./inventory.mjs"; report()
