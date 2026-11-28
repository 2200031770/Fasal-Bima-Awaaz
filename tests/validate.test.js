import { describe, it, expect } from 'vitest';
import { validatePhone, validateLast4, validateNonEmpty } from '../src/lib/validate.js';

describe('validate helpers', () => {
  it('validates Indian 10-digit mobile numbers starting with 6-9', () => {
    expect(validatePhone('9876543210').valid).toBe(true);
    expect(validatePhone('6000000000').valid).toBe(true);
    expect(validatePhone('5876543210').valid).toBe(false);
    expect(validatePhone('987654321').valid).toBe(false);
  });

  it('validates 4-digit bank account suffix', () => {
    expect(validateLast4('1234').valid).toBe(true);
    expect(validateLast4('123').valid).toBe(false);
    expect(validateLast4('12ab').valid).toBe(false);
  });

  it('validates non-empty strings', () => {
    expect(validateNonEmpty('SBI', 'Bank').valid).toBe(true);
    expect(validateNonEmpty('   ', 'Bank').valid).toBe(false);
  });
});
