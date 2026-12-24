`three-2.mjs` is three.js 0.188.0 (MIT, https://threejs.org), cut down with esbuild to the parts `pitch3d.js` and `body3d.js` use.
It loads only when someone watches a highlight in 3D. To rebuild it, export the names that `pitch3d.js` and `body3d.js` take from
`T` in an entry file and run `npx esbuild entry.js --bundle --minify --format=esm --outfile=three-2.mjs`.
When you change what it contains, give it a new name, so nobody keeps an old copy. It ends in `.mjs` so `tools/stamp.py` leaves it alone and browsers keep it cached between updates.
