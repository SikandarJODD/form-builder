export const schemaOptions = [
  { value: 'valibot', label: 'Valibot', dependency: 'valibot' },
  { value: 'zod', label: 'Zod 4', dependency: 'zod@^4' },
  { value: 'zod3', label: 'Zod 3', dependency: 'zod@^3.25.0' },
  { value: 'arktype', label: 'ArkType 3', dependency: 'arktype@^3' }
] as const;

export type SchemaType = (typeof schemaOptions)[number]['value'];
