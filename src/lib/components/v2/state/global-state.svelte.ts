// Global State Management for V2 Form Builder
// Manages schema selection and mode across all components

import { defaultExportMode, type ModeType } from '../utils/export-modes';
import type { SchemaType } from '../utils/schema-options';

/**
 * Global state class for managing form configuration
 * Uses Svelte 5 class-based approach with $state runes
 */
class GlobalFormState {
  // Schema type selection (zod, valibot, arktype)
  schema: SchemaType = $state('valibot');

  mode: ModeType = $state(defaultExportMode);

  // Set schema type
  setSchema(newSchema: SchemaType) {
    this.schema = newSchema;
  }

  // Set mode type
  setMode(newMode: ModeType) {
    this.mode = newMode;
  }

  // Reset to defaults
  reset() {
    this.schema = 'zod';
    this.mode = defaultExportMode;
  }
}

// Export singleton instance for global access
export const globalFormState = new GlobalFormState();
