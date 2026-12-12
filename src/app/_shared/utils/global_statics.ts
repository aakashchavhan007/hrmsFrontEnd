export const STATUS_LIST = [
  { name: 'Active', value: 'ACTIVE', color: 'success' },
  { name: 'Inactive', value: 'INACTIVE', color: 'danger' },
  { name: 'Hold', value: 'HOLD', color: 'warning' }
];

export type DropdownType =
  | 'plan'
  | 'organization'
  | 'branch'
  | 'referedBy'
  | 'reminder'
  | 'status';
