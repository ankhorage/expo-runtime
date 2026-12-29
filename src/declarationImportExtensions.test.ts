import { afterEach, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { addDeclarationImportExtensions } from '../scripts/addDeclarationImportExtensions';

const directory = mkdtempSync(path.join(tmpdir(), 'declaration-extensions-'));

const write = (file: string, content: string) => writeFileSync(path.join(directory, file), content);
const read = (file: string) => readFileSync(path.join(directory, file), 'utf8');

afterEach(() => rmSync(directory, { recursive: true, force: true }));

describe('addDeclarationImportExtensions', () => {
  test('rewrites only the relative specifiers reachable from the entry declaration', () => {
    mkdirSync(path.join(directory, 'types'), { recursive: true });
    write(
      'entry.d.ts',
      [
        "export { a } from './a';",
        "export type { B } from './types';",
        "import type { C } from '@scope/external';",
        "export type D = import('./a').D;",
      ].join('\n'),
    );
    write('a.d.ts', "export type { B } from './types/index.js';");
    write('types/index.d.ts', 'export type B = string;');
    write('unreachable.d.ts', "export * from './a';");

    addDeclarationImportExtensions(path.join(directory, 'entry.d.ts'));

    expect(read('entry.d.ts')).toBe(
      [
        "export { a } from './a.js';",
        "export type { B } from './types/index.js';",
        "import type { C } from '@scope/external';",
        "export type D = import('./a.js').D;",
      ].join('\n'),
    );
    expect(read('a.d.ts')).toBe("export type { B } from './types/index.js';");
    expect(read('unreachable.d.ts')).toBe("export * from './a';");
  });
});
