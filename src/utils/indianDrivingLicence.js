export const INDIAN_DRIVING_LICENCE_FORMAT_HINT = 'Format: TS09 20120012345 (2-letter state, 2-digit RTO, 4-digit year, 7-digit number). Spaces or hyphens between parts are allowed.';

export const validateIndianDrivingLicence = (value, currentYear = new Date().getFullYear()) => {
  const normalized = String(value || '').trim().toUpperCase();
  const match = normalized.match(/^([A-Z]{2})[\s-]?(\d{2})[\s-]?(\d{4})[\s-]?(\d{7})$/);
  if (!match) return `Enter a valid Indian driving licence number. ${INDIAN_DRIVING_LICENCE_FORMAT_HINT}`;
  const issueYear = Number(match[3]);
  if (issueYear < 1900 || issueYear > currentYear) return `The licence issue year must be between 1900 and ${currentYear}.`;
  return '';
};
