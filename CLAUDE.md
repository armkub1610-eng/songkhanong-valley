# Songkhanong Valley | Claude Code handoff

Build a maintainable 3D garden starter in a new starter/ directory. Preserve dist/, readable/ and .openai/hosting.json. Do not publish (exception, approved by the owner on 19 Dec 2026: the test build of starter/ is published automatically to GitHub Pages by .github/workflows/pages.yml when work is merged into main; Claude Code sessions must not deploy anywhere themselves). Use the supplied game as a reference for the rendering techniques. Make an original demo scene. Work locally, install dependencies, build, run and report checks. Keep Thai UI.

## Provenance and local run
https://songkhanong-valley.mascot3.chatgpt.site
Sites v1 commit 1294f797c633400649e21e6ef7d5b847f59ad189. The five tracked files are in dist/ and .openai/. No authored TypeScript, lockfile or source map was committed. The hosting config identifies the original site. Exclude it from new projects.
Run python3 -m http.server 8000 --bind 127.0.0.1 from this folder. Open http://127.0.0.1:8000/dist/ or http://127.0.0.1:8000/readable/ in a WebGL2 browser. Both share IndexedDB on that origin. Use separate ports to isolate saves. No npm install needed for either reference.
readable/ splits the HTML, CSS, JS and two JPEG data URLs. Prettier formatted the JS and CSS. Minified identifiers remain. The physics WASM is embedded. Never read the entire bundle into context. Use line ranges. Skip the giant base64 line at 34010. See dist/CREDITS.md and both licenses.

## Navigation in readable/game.mjs
35 audio | 23758 grass | 23777 leaf geometry | 23854 contact shadow | 23869 mergeGeometries
24052 renderer, camera, fog, lights, sky | 24088 sky tick | 24097 mesh factory | 24136 river shader
34225 state | 34360 IndexedDB | 34463 plot refresh | 36054 journal | 36146 interaction | 36335 physics init | 36347 frame loop.
mA scene, Ug camera, Ng renderer, Zg sun, Zt hemisphere, QE river, h game state.

## Suggested starter
Vite vanilla-ts, three@0.180.0, @types/three@0.180, @dimforge/rapier3d-compat. Pin resolved versions in a lockfile. Use fresh imports instead of editing bundled libraries. Await Rapier init before starting the loop.
Separate engine, materials, sky, water, camera, input, physics, plant, HUD and demo. Implement movement, orbit/zoom/reset, camera occlusion, a selectable wet/dry plot and a tree, animated river, time slider and quality selector. Exclude quest/economy systems for this milestone.
Run typecheck and production build. Smoke test movement, collision, camera, resize, Thai labels, plot updates, day/night and quality in a browser. Deliver README with commands, controls, verification results and limitations. See Handoff.pdf for numbers.
