const exportModes = ['shadcn-remote', 'superforms', 'remote', 'shadcn-spa'] as const;

export type ModeType = (typeof exportModes)[number];
export const defaultExportMode = exportModes[0];

export function isExportMode(value: unknown): value is ModeType {
  return exportModes.some((mode) => mode === value);
}
