import { FIELDS } from '../data/constants.js';

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function fmtNum(v, digits = 1) {
  return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : '—';
}

// Returns { errors: {field: message}, warnings: {field: message}, values: numeric payload }.
export function validateConditions(raw, zoneId) {
  const errors = {};
  const warnings = {};
  const values = {};
  if (!zoneId) errors.zone = 'Select a geographical zone.';
  for (const f of FIELDS) {
    const text = String(raw[f.key] ?? '').trim();
    if (text === '') {
      errors[f.key] = 'Required';
      continue;
    }
    const n = Number(text);
    if (!Number.isFinite(n)) {
      errors[f.key] = 'Enter a number';
      continue;
    }
    if (n < f.hard[0] || n > f.hard[1]) {
      errors[f.key] = `Must be between ${f.hard[0]} and ${f.hard[1]}`;
      continue;
    }
    values[f.key] = n;
    if (n < f.min || n > f.max) {
      warnings[f.key] = `Outside the dataset range (${f.min}–${f.max}); the model would be extrapolating.`;
    }
  }
  return { errors, warnings, values };
}
