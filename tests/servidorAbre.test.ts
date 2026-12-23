import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { transformSync } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Abre cada função como a Vercel: Node puro, um arquivo por módulo, sem Vite.
 * O Vitest aceita bibliotecas que o Node da Vercel recusa, e isso já derrubou o chat e os oráculos.
 */
const root = process.cwd();
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'funcoes-'));
const apis = fs.readdirSync(path.join(root, 'api')).filter((f) => f.endsWith('.ts'));
const strict = ['--no-experimental-detect-module', '--no-experimental-require-module'].filter((f) =>
  process.allowedNodeEnvironmentFlags.has(f.replace('--no-', '--'))
);

function build(dir: string) {
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) { build(rel); continue; }
    if (rel.endsWith('.d.ts') || !/\.(ts|js)$/.test(rel)) continue;
    const code = fs.readFileSync(path.join(root, rel), 'utf8');
    const target = path.join(out, rel.replace(/\.ts$/, '.js'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, rel.endsWith('.ts') ? transformSync(code, { loader: 'ts', format: 'esm' }).code : code);
  }
}

beforeAll(() => {
  ['api', 'serverlib', 'src'].forEach(build);
  fs.copyFileSync(path.join(root, 'package.json'), path.join(out, 'package.json'));
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(out, 'node_modules'), 'junction');
});
afterAll(() => fs.rmSync(out, { recursive: true, force: true }));

describe('O servidor abre como na Vercel', () => {
  it.each(apis)('%s', (file) => {
    const script = `import('./api/${file.replace(/\.ts$/, '.js')}').then((m) => { process.stdout.write('tipo:' + typeof m.default); process.exit(0); }, (e) => { process.stdout.write(String(e)); process.exit(0); })`;
    const result = execFileSync(process.execPath, [...strict, '-e', script], { cwd: out, encoding: 'utf8', timeout: 50_000 });
    expect(result).toContain('tipo:function');
  }, 60_000);
});
