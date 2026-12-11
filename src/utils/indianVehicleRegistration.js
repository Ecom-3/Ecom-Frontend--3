export const INDIAN_VEHICLE_REGISTRATION_FORMAT_HINT = 'Format: TS 09 AB 1234 (2-letter state, 2-digit RTO, 2-letter series, 4-digit number). Spaces or hyphens between parts are allowed.';

export const validateIndianVehicleRegistration = (value) => {
  const normalized = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{2}[\s-]?\d{4}$/.test(normalized)
    ? ''
    : `Enter a valid Indian vehicle registration number. ${INDIAN_VEHICLE_REGISTRATION_FORMAT_HINT}`;
};
