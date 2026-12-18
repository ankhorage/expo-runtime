/*** Render complete import statements in the canonical group, spacing, and specifier order enforced for generated applications. */
export function renderGeneratedSourceImports(statements: readonly string[]): string {
  const entries = statements.map((statement, index) => ({
    group: resolveImportGroup(readImportSpecifier(statement)),
    index,
    specifier: readImportSpecifier(statement),
    statement,
  }));
  return IMPORT_GROUPS.map((group) =>
    entries
      .filter((entry) => entry.group === group)
      .sort(
        (left, right) =>
          SPECIFIER_COLLATOR.compare(left.specifier, right.specifier) || left.index - right.index,
      )
      .map(({ statement }) => statement)
      .join('\n'),
  )
    .filter((block) => block.length > 0)
    .join('\n\n');
}

const IMPORT_GROUPS = ['external', 'ankhorage', 'internal', 'parent', 'sibling'] as const;

type ImportGroup = (typeof IMPORT_GROUPS)[number];

const SPECIFIER_COLLATOR = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/*** Read the quoted module specifier that terminates one generated import statement. */
function readImportSpecifier(statement: string): string {
  const specifier = /from '((?:[^'\\]|\\.)*)';$/u.exec(statement.trimEnd())?.[1];
  if (specifier === undefined) {
    throw new Error('Generated import statements must end with a single-quoted module specifier.');
  }
  return specifier;
}

/*** Classify one module specifier into the import group order owned by the Devtools ESLint policy. */
function resolveImportGroup(specifier: string): ImportGroup {
  if (specifier === '@ankhorage' || specifier.startsWith('@ankhorage/')) return 'ankhorage';
  if (specifier.startsWith('@/')) return 'internal';
  if (specifier.startsWith('../')) return 'parent';
  if (specifier.startsWith('./')) return 'sibling';
  return 'external';
}
