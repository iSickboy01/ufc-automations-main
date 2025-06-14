export const VARIABLE_TYPES = [
    'TEXT',
    'DATE',
    'NUMBER',
    'EMAIL',
    'URL',
    'BOOLEAN'
  ] as const;
  
  export const EMAIL_STATUSES = [
    'DRAFT',
    'SENT',
    'FAILED',
    'DELIVERED',
    'OPENED'
  ] as const;
  
  export type VariableType = (typeof VARIABLE_TYPES)[number];
  export type EmailStatus = (typeof EMAIL_STATUSES)[number];
  