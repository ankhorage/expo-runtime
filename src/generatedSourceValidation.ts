const JAVASCRIPT_RESERVED_IDENTIFIERS = new Set([
  'arguments',
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'eval',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'from',
  'function',
  'get',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'null',
  'of',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'set',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
]);

/*** Keep generated static imports safe without imposing a filesystem layout on the caller. */
export function isStaticModuleSpecifier(value: string): boolean {
  return (
    value.trim().length > 0 &&
    Array.from(value).every(
      (character) => character.charCodeAt(0) >= 32 && !['"', "'", '\\', '`'].includes(character),
    )
  );
}

/*** Accept binding names that remain valid in every generated TypeScript module. */
export function isGeneratedSourceIdentifier(value: string): boolean {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(value) && !JAVASCRIPT_RESERVED_IDENTIFIERS.has(value);
}
