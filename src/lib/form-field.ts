export type InputType = {
  id?: string;
  name: string;
  named_id?: string;
  type: string;
  min?: number;
  max?: number;
  label?: string;
  category: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  isNew?: boolean;
};

export const availableFields = [
  { name: 'Input', type: 'text', category: 'text', label: 'Username', description: 'Enter text', placeholder: 'Enter value' },
  { name: 'Email', type: 'email', category: 'email', label: 'Email', description: 'Enter email', placeholder: 'Enter email' },
  { name: 'Password', type: 'password', category: 'password', label: 'Password', description: 'Enter password', placeholder: 'Password' },
  { name: 'Number', type: 'number', category: 'number', label: 'Number', description: 'Enter number', placeholder: 'Enter number' },
  { name: 'Textarea', type: 'textarea', category: 'textarea', label: 'Bio', description: 'Enter text', placeholder: 'Enter text' },
  { name: 'Switch', type: 'boolean', category: 'switch', label: 'Toggle', description: 'Toggle option', placeholder: '' },
  { name: 'Checkbox', type: 'boolean', category: 'checkbox', label: 'Agree', description: 'Check option', placeholder: '' },
  { name: 'Select', type: 'select', category: 'select', label: 'Select', description: 'Select option', placeholder: 'Select...' },
  { name: 'Radio Group', type: 'radio', category: 'radio', label: 'Choice', description: 'Select one', placeholder: '' },
  { name: 'Date Picker', type: 'date-picker', category: 'date-picker', label: 'Date', description: 'Pick date', placeholder: 'Select date' },
  { name: 'Slider', type: 'slider', category: 'slider', label: 'Range', description: 'Slide value', placeholder: '', min: 0, max: 100 },
  { name: 'Input OTP', type: 'input-otp', category: 'input-otp', label: 'OTP', description: 'Enter OTP', placeholder: '' },
  { name: 'Phone', type: 'phone', category: 'phone', label: 'Phone', description: 'Phone number', placeholder: 'Enter phone' },
  { name: 'ComboBox', type: 'combobox', category: 'combobox', label: 'Framework', description: 'Select framework', placeholder: 'Search...' },
  { name: 'Tags Input', type: 'tags-input', category: 'tags-input', label: 'Tags', description: 'Add tags', placeholder: 'Add tag' },
  { name: 'File Input', type: 'file', category: 'file', label: 'File', description: 'Upload file', placeholder: '' },
  { name: 'Location Input', type: 'location-input', category: 'location-input', label: 'Location', description: 'Select location', placeholder: 'Select country' },
] satisfies InputType[];

export const displayElements = [
  { name: 'Heading 1', type: 'h1', category: 'display', label: 'Heading', description: '', placeholder: '' },
  { name: 'Heading 2', type: 'h2', category: 'display', label: 'Subheading', description: '', placeholder: '' },
  { name: 'Heading 3', type: 'h3', category: 'display', label: 'Section', description: '', placeholder: '' },
  { name: 'Description', type: 'desc', category: 'display', label: 'Description text', description: '', placeholder: '' },
  { name: 'Separator', type: 'separator', category: 'display', label: '', description: '', placeholder: '' },
] satisfies InputType[];
