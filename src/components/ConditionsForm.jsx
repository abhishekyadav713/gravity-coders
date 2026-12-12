import { FIELDS } from '../data/constants.js';

// Shared by the fire-risk and burned-area pages.
export default function ConditionsForm({ values, onChange, zones, zoneId, onZoneChange, errors, warnings, disabled }) {
  return (
    <>
      <div className="field">
        <label htmlFor="zone">Geographical zone</label>
        <select id="zone" value={zoneId} onChange={(e) => onZoneChange(e.target.value)} disabled={disabled} aria-invalid={!!errors.zone}>
          <option value="">Select a zone…</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.id} · {z.name}</option>
          ))}
        </select>
        {errors.zone && <span className="field-error">{errors.zone}</span>}
      </div>
      <div className="form-grid">
        {FIELDS.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={f.key}>{f.label}{f.unit ? ` (${f.unit})` : ''}</label>
            <input
              id={f.key}
              type="number"
              inputMode="decimal"
              step={f.step}
              value={values[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
              disabled={disabled}
              aria-invalid={!!errors[f.key]}
            />
            {errors[f.key] ? (
              <span className="field-error">{errors[f.key]}</span>
            ) : warnings[f.key] ? (
              <span className="field-warn">{warnings[f.key]}</span>
            ) : (
              <span className="field-hint">Dataset range {f.min}–{f.max}</span>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
