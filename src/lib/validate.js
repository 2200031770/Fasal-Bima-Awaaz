/**
 * Validation helpers returning { valid, message }.
 */

export function validatePhone(value) {
  const str = String(value ?? '').trim();
  if (/^[6-9]\d{9}$/.test(str)) {
    return { valid: true, message: '' };
  }
  return {
    valid: false,
    message: 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
  };
}

export function validateLast4(value) {
  const str = String(value ?? '').trim();
  if (/^\d{4}$/.test(str)) {
    return { valid: true, message: '' };
  }
  return {
    valid: false,
    message: 'Enter the last 4 digits of your bank account number.',
  };
}

export function validateNonEmpty(value, fieldLabel = 'This field') {
  const str = String(value ?? '').trim();
  if (str.length > 0) {
    return { valid: true, message: '' };
  }
  return {
    valid: false,
    message: `${fieldLabel} cannot be empty.`,
  };
}
