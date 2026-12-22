`three.mjs` is three.js 0.188.0 (MIT, https://threejs.org), cut down with esbuild to the parts `pitch3d.js` uses.
It loads only when someone watches a highlight in 3D. To rebuild it, export the names that `pitch3d.js` takes from
`T` in an entry file and run `npx esbuild entry.js --bundle --minify --format=esm --outfile=three.mjs`.
It ends in `.mjs` so `tools/stamp.py` leaves it alone and browsers keep it cached between updates.
