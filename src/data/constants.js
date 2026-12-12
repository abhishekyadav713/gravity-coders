export const RISK = {
  low: { label: 'Low', color: '#4caf74', rank: 0 },
  moderate: { label: 'Moderate', color: '#e2c340', rank: 1 },
  high: { label: 'High', color: '#ea8a2d', rank: 2 },
  very_high: { label: 'Very high', color: '#e5484d', rank: 3 },
};
export const RISK_ORDER = ['low', 'moderate', 'high', 'very_high'];

export const ALERT_STATUS = {
  open: 'Open',
  acknowledged: 'Acknowledged',
  in_progress: 'In progress',
  resolved: 'Resolved',
};

// Input fields. min/max = range observed in the Montesinho dataset (description.txt).
// hard = physically plausible bounds; the backend enforces the same limits.
export const FIELDS = [
  { key: 'temp', label: 'Temperature', unit: '°C', min: 2.2, max: 33.3, step: 0.1, hard: [-50, 60] },
  { key: 'rh', label: 'Relative humidity', unit: '%', min: 15, max: 100, step: 1, hard: [0, 100] },
  { key: 'wind', label: 'Wind speed', unit: 'km/h', min: 0.4, max: 9.4, step: 0.1, hard: [0, 150] },
  { key: 'rain', label: 'Rainfall', unit: 'mm/m²', min: 0, max: 6.4, step: 0.1, hard: [0, 500] },
  { key: 'ffmc', label: 'FFMC', unit: 'index', min: 18.7, max: 96.2, step: 0.1, hard: [0, 101] },
  { key: 'dmc', label: 'DMC', unit: 'index', min: 1.1, max: 291.3, step: 0.1, hard: [0, 1000] },
  { key: 'dc', label: 'DC', unit: 'index', min: 7.9, max: 860.6, step: 0.1, hard: [0, 2000] },
  { key: 'isi', label: 'ISI', unit: 'index', min: 0, max: 56.1, step: 0.1, hard: [0, 100] },
];

// Illustrative input only. This is not a recorded fire.
export const EXAMPLE_INPUT = { temp: '27', rh: '35', wind: '4', rain: '0', ffmc: '91', dmc: '120', dc: '600', isi: '9' };

// Deterministic alert rules (mirrored in backend/main.py). The LLM never changes these.
export const ALERT_RULES = {
  low: 'No alert required. Continue routine monitoring.',
  moderate: 'Advisory: increase monitoring frequency for this zone.',
  high: 'Warning: duty-officer review required.',
  very_high: 'Warning: immediate duty-officer review required. Escalation decisions rest with authorized personnel.',
};

export const DISCLAIMER =
  'Decision-support prototype built for a college Machine Learning project. It is not an official warning system and does not replace authorized emergency services.';
