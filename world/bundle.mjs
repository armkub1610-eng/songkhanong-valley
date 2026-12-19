import { build } from "esbuild";
await build({
  entryPoints: ["viewer.mjs"],
  bundle: true,
  minify: true,
  outfile: "gallery.js",
});
