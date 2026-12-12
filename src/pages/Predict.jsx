import { useMemo, useState } from 'react';
import { Flame, Loader2, RotateCcw } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { RiskBadge } from '../components/Badges.jsx';
import { ErrorNote, Loading } from '../components/States.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import ConditionsForm from '../components/ConditionsForm.jsx';
import { useApi } from '../hooks/useApi.js';
import { api, ApiError } from '../services/api.js';
import { DEMO_ZONES_RESPONSE } from '../data/demoData.js';
import { ALERT_RULES, EXAMPLE_INPUT, FIELDS } from '../data/constants.js';
import { validateConditions } from '../utils/format.js';

const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, '']));

export default function Predict() {
  const zonesApi = useApi(api.getZones, DEMO_ZONES_RESPONSE);
  const [values, setValues] = useState(EMPTY);
  const [zoneId, setZoneId] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState(null);

  const check = useMemo(() => validateConditions(values, zoneId), [values, zoneId]);
  const shownErrors = touched ? check.errors : {};

  if (zonesApi.loading) return <Loading />;
  const zones = zonesApi.data.zones;

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    setFailure(null);
    if (Object.keys(check.errors).length) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await api.predictFireRisk({ zone_id: zoneId, ...check.values, month: new Date().getMonth() + 1 });
      setResult(res);
    } catch (err) {
      setFailure(err instanceof ApiError ? err : new ApiError('Unexpected error'));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setValues(EMPTY);
    setZoneId('');
    setTouched(false);
    setResult(null);
    setFailure(null);
  }

  return (
    <>
      <PageHeader title="Wildfire risk prediction" subtitle="Enter weather and fire-weather index values for a zone to request a model prediction." />
      <DemoBanner isDemo={zonesApi.isDemo} seeded={zonesApi.seeded} error={zonesApi.error} what="Zone names" />

      <div className="grid-2 wide-left">
        <Panel title="Input conditions" action={
          <button type="button" className="btn ghost" onClick={() => { setValues(EXAMPLE_INPUT); setZoneId(zoneId || zones[0]?.id || ''); }}>
            Fill example values
          </button>
        }>
          <form onSubmit={submit} noValidate>
            <ConditionsForm values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} zones={zones} zoneId={zoneId} onZoneChange={setZoneId} errors={shownErrors} warnings={check.warnings} disabled={busy} />
            <div className="actions">
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? <Loader2 className="spin" size={16} /> : <Flame size={16} />} Predict fire risk
              </button>
              <button className="btn ghost" type="button" onClick={reset} disabled={busy}><RotateCcw size={16} /> Reset</button>
            </div>
            <p className="small muted">Example values are illustrative and do not describe a recorded fire.</p>
          </form>
        </Panel>

        <div className="stack">
          {busy && <Loading label="Requesting prediction…" />}

          {failure && (
            <ErrorNote message={failure.kind === 'http' ? 'The prediction service rejected the request.' : 'No prediction was generated.'}>
              {failure.kind === 'http' ? failure.message : `${failure.message} Start the FastAPI backend and train the models (see README). No estimate is shown while the service is unavailable.`}
            </ErrorNote>
          )}

          {result && (
            <Panel title="Prediction result" subtitle={`Model: ${result.model?.name ?? 'unknown'}${result.model?.trained_at ? ` · trained ${new Date(result.model.trained_at).toLocaleDateString()}` : ''}`}>
              <div className="result-head">
                <div>
                  <span className="muted small">Estimated probability</span>
                  <strong className="big">{(result.probability * 100).toFixed(1)}%</strong>
                </div>
                <RiskBadge level={result.risk_category} />
              </div>
              <div className="meter" aria-hidden="true"><i style={{ width: `${result.probability * 100}%` }} /></div>
              <p className="small"><strong>Alert rule:</strong> {ALERT_RULES[result.risk_category]}{result.alert_id ? ` Alert ${result.alert_id} was created by the backend threshold rule.` : ''}</p>

              <h3>Main factors</h3>
              <ul className="factors">
                {(result.factors || []).map((f) => (
                  <li key={f.feature}>
                    <span>{f.label || f.feature} <span className="muted small">({f.value})</span></span>
                    <div className="bar"><i className={f.direction === 'increases' ? 'up' : 'down'} style={{ width: `${Math.min(100, Math.abs(f.contribution) * 100)}%` }} /></div>
                    <span className="small muted">{f.direction === 'increases' ? 'raises' : 'lowers'} estimate</span>
                  </li>
                ))}
              </ul>
              <h3>Explanation</h3>
              <p>{result.explanation}</p>
              {result.disclaimer && <p className="small muted">{result.disclaimer}</p>}
            </Panel>
          )}

          {!result && !failure && !busy && (
            <Panel title="How to read the result">
              <p className="small">The classifier estimates the probability that a recorded fire in this park burned a non-zero area, given the conditions. It is not an ignition forecast. Probability bands map to risk categories using fixed backend thresholds.</p>
              <p className="small muted">The backend must be running with trained models. If it is not, no estimate is produced.</p>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
