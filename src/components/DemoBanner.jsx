import { Database, FlaskConical } from 'lucide-react';

// Shown on every data page so simulated values are never mistaken for live data.
export default function DemoBanner({ isDemo, seeded, error, what = 'Values on this page' }) {
  if (isDemo) {
    return (
      <div className="note note-demo" role="status">
        <FlaskConical size={18} aria-hidden="true" />
        <div>
          <strong>Demo-data mode: backend not connected.</strong>
          <p className="small">{what} are simulated for demonstration and are not real measurements, predictions or incidents.{error ? ` (${error})` : ''}</p>
        </div>
      </div>
    );
  }
  if (seeded) {
    return (
      <div className="note note-info" role="status">
        <Database size={18} aria-hidden="true" />
        <div>
          <strong>API connected, sample records.</strong>
          <p className="small">Zones, weather and alerts are seeded sample data until the PostgreSQL tables are populated with real records.</p>
        </div>
      </div>
    );
  }
  return null;
}
