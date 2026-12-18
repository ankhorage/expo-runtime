import type { UiComponentMetaRegistry, UiComponentPropSchema } from '@ankhorage/contracts';
import type {
  ZoraComponentMeta,
  ZoraComponentMetaRegistry,
  ZoraComponentPropSchema,
} from '@ankhorage/zora/metadata';

/*** Project the published ZORA component metadata onto the portable Runtime component metadata contract. ZORA additionally authors serializable `object` props, which the Contracts prop-type vocabulary does not declare, so those props are omitted from the projection. */
export function createExpoRuntimeComponentMeta(
  metadata: ZoraComponentMetaRegistry,
): UiComponentMetaRegistry {
  return Object.fromEntries(
    Object.entries(metadata).map(([name, meta]) => [name, projectComponentMeta(meta)]),
  );
}

/*** Keep every portable component field and replace the props with their portable projection. */
function projectComponentMeta(meta: ZoraComponentMeta) {
  return {
    ...meta,
    props: Object.fromEntries(
      Object.entries(meta.props).flatMap(([name, schema]) => {
        const projected = projectPropSchema(schema);
        return projected === undefined ? [] : [[name, projected] as const];
      }),
    ),
  };
}

/*** Return the portable prop schema, or undefined for a prop type that Contracts cannot express. */
function projectPropSchema(schema: ZoraComponentPropSchema): UiComponentPropSchema | undefined {
  const { itemSchema, type, ...portable } = schema;
  if (type === 'object') return undefined;
  return {
    ...portable,
    type,
    ...(itemSchema === undefined
      ? {}
      : {
          itemSchema: itemSchema.flatMap((item) => {
            const projected = projectPropSchema(item.schema);
            return projected === undefined ? [] : [{ key: item.key, schema: projected }];
          }),
        }),
  };
}
