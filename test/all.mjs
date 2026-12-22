// Runs every test file in this folder, a few at a time, and fails if any of them does.
import { readdirSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), queue = readdirSync(dir).filter(f => f.endsWith('.mjs') && f !== 'all.mjs'), failed = [];
const run = f => new Promise(done => { let out = ''; const p = spawn(process.execPath, [dir + f]); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { if (code !== 0) failed.push(f); console.log(`--- ${f}${code !== 0 ? ' FAILED' : ''}\n${out.trimEnd()}`); done(); }); });
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { while (queue.length) await run(queue.shift()); }));
console.log(failed.length ? `FAILED: ${failed.join(', ')}` : 'All tests passed'); process.exit(failed.length ? 1 : 0);
