import { ALERT_STATUS, RISK } from '../data/constants.js';

export function RiskBadge({ level }) {
  const r = RISK[level];
  if (!r) return <span className="badge">Unknown</span>;
  return (
    <span className="badge" style={{ '--tone': r.color }}>
      <i className="dot" aria-hidden="true" />
      {r.label}
    </span>
  );
}

const STATUS_TONE = { open: '#ea8a2d', acknowledged: '#6aa7d8', in_progress: '#b79ae0', resolved: '#4caf74' };

export function StatusBadge({ status }) {
  return (
    <span className="badge" style={{ '--tone': STATUS_TONE[status] || '#93a39a' }}>
      <i className="dot" aria-hidden="true" />
      {ALERT_STATUS[status] || status}
    </span>
  );
}

const MODEL_TONE = { ready: '#4caf74', not_trained: '#e2c340', unavailable: '#93a39a', error: '#e5484d' };
const MODEL_LABEL = { ready: 'Ready', not_trained: 'Not trained', unavailable: 'Unavailable', error: 'Error' };

export function ModelBadge({ status }) {
  return (
    <span className="badge" style={{ '--tone': MODEL_TONE[status] || '#93a39a' }}>
      <i className="dot" aria-hidden="true" />
      {MODEL_LABEL[status] || status}
    </span>
  );
}
