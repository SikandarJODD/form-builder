import type { InputTypeV2 } from '../state/form-v2.svelte';

export function escapeMarkup(value = ''): string {
  return value.replace(/[&<>"'{}]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '{': '&#123;', '}': '&#125;'
  })[char] ?? char);
}

export function getOptions(field: InputTypeV2) {
  return field.options?.length ? field.options : [
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
    { value: 'option3', label: 'Option 3' }
  ];
}

export function getLocationKeys(field: InputTypeV2) {
  const name = field.named_id || 'location';
  if (name === 'locationinput') return ['country', 'state'];
  return [`${name}Country`, `${name}State`];
}
