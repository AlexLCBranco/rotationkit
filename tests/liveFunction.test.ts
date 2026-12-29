// RK-68: Vercel turns api/live.ts into plain files, one by one, with this repo's tsconfig. Without
// "rewriteRelativeImportExtensions" the result still asks for ".ts" files that are not there, and the function dies.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('the server function still runs once turned into plain files', () => {
  const dir = mkdtempSync(resolve('node_modules', '.live-'));
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    const config = join(dir, 'tsconfig.json');
    writeFileSync(config, JSON.stringify({ extends: resolve('tsconfig.json'), compilerOptions: { noEmit: false, noCheck: true, outDir: join(dir, 'out'), rootDir: resolve('.') }, files: [resolve('api/live.ts')], include: [] }));
    execFileSync(process.execPath, [resolve('node_modules/typescript/lib/tsc.js'), '-p', config]);
    writeFileSync(join(dir, 'run.js'), "const { GET } = await import('./out/api/live.js');\nconst r = await GET(new Request('https://x/api/live?game=nonsense'));\nconsole.log(r.status);\n");
    const ask = (site: string) => execFileSync(process.execPath, [join(dir, 'run.js')], { env: { ...process.env, VITE_SITE: site } }).toString().trim();
    expect(ask('private')).toBe('400'); // it runs, and turns the bad id down before asking anyone
    expect(ask('')).toBe('404'); // the public site has no such thing
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);
