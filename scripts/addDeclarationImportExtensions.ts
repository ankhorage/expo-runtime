/***
 * `tsc` copies the extensionless specifiers of the bundler-resolved sources into declarations, which
 * NodeNext cannot resolve. The sources stay extensionless because Metro does not map `.js` to `.ts`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import ts from 'typescript';

/*** Add runtime extensions to every relative specifier reachable from an emitted declaration. */
export function addDeclarationImportExtensions(
  entryFile: string,
  visited = new Set<string>(),
): void {
  if (visited.has(entryFile)) return;
  visited.add(entryFile);

  const source = readFileSync(entryFile, 'utf8');
  const relativeImports = ts
    .preProcessFile(source, true, true)
    .importedFiles.filter(({ fileName }) => fileName.startsWith('.'))
    .map(({ fileName, pos }) => ({
      // `pos` is the opening quote of the specifier.
      end: pos + 1 + fileName.length,
      ...resolveDeclarationImport(entryFile, fileName),
    }));
  const rewritten = [...relativeImports]
    .sort((left, right) => right.end - left.end)
    .reduce((text, { end, suffix }) => text.slice(0, end) + suffix + text.slice(end), source);

  writeFileSync(entryFile, rewritten);
  relativeImports.forEach(({ target }) => addDeclarationImportExtensions(target, visited));
}

/*** Locate the declaration behind a relative specifier and the suffix NodeNext needs to find it. */
function resolveDeclarationImport(importer: string, specifier: string) {
  const base = resolve(dirname(importer), specifier.replace(/\.js$/, ''));
  if (existsSync(`${base}.d.ts`)) {
    return { target: `${base}.d.ts`, suffix: specifier.endsWith('.js') ? '' : '.js' };
  }
  if (existsSync(resolve(base, 'index.d.ts'))) {
    return { target: resolve(base, 'index.d.ts'), suffix: '/index.js' };
  }
  throw new Error(`Unresolvable declaration import "${specifier}" in ${importer}.`);
}

if (import.meta.main) {
  addDeclarationImportExtensions(resolve(import.meta.dir, '../dist/generatedApp.d.ts'));
}
