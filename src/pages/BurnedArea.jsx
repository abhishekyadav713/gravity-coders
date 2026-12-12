import { Fragment, useMemo, useState } from 'react';
import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { Loader2, Ruler } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { EmptyState, ErrorNote, Loading } from '../components/States.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import ConditionsForm from '../components/ConditionsForm.jsx';
import { useApi } from '../hooks/useApi.js';
import { api, ApiError } from '../services/api.js';
import { DEMO_EVALUATION, DEMO_ZONES_RESPONSE } from '../data/demoData.js';
import { FIELDS } from '../data/constants.js';
import { fmtDate, fmtNum, validateConditions } from '../utils/format.js';

const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, '']));

const METRIC_LABELS = [
  ['rmse_ha', 'RMSE (ha)'], ['mae_ha', 'MAE (ha)'], ['rmse_log', 'RMSE (log scale)'], ['mae_log', 'MAE (log scale)'], ['r2_log', 'R² (log scale)'],
];

export default function BurnedArea() {
  const zonesApi = useApi(api.getZones, DEMO_ZONES_RESPONSE);
  const evalApi = useApi(api.getBurnedAreaEvaluation, DEMO_EVALUATION);
  const [values, setValues] = useState(EMPTY);
  const [zoneId, setZoneId] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState(null);
  const [session, setSession] = useState([]);

  const check = useMemo(() => validateConditions(values, zoneId), [values, zoneId]);
  const points = useMemo(
    () => (evalApi.data.points || []).map((p) => ({ actual: Math.log1p(p.actual_ha), predicted: Math.log1p(p.predicted_ha) })),
    [evalApi.data.points]
  );

  if (zonesApi.loading || evalApi.loading) return <Loading />;
  const zones = zonesApi.data.zones;
  const metrics = evalApi.data.metrics;
  const maxAxis = points.length ? Math.ceil(Math.max(...points.map((p) => Math.max(p.actual, p.predicted)))) : 1;

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    setFailure(null);
    if (Object.keys(check.errors).length) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await api.predictBurnedArea({ zone_id: zoneId, ...check.values, month: new Date().getMonth() + 1 });
      setResult(res);
      const zone = zones.find((z) => z.id === zoneId);
      setSession((s) => [{ at: new Date().toISOString(), zone: zone?.name ?? zoneId, area: res.estimated_area_ha }, ...s].slice(0, 10));
    } catch (err) {
      setFailure(err instanceof ApiError ? err : new ApiError('Unexpected error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Burned-area estimation" subtitle="Regression estimate of burned area (hectares) for a fire that has occurred." />
      <DemoBanner isDemo={zonesApi.isDemo} seeded={zonesApi.seeded} error={zonesApi.error} what="Zone names" />
      <div className="note note-info">
        <Ruler size={18} aria-hidden="true" />
        <div>
          <strong>Historical estimation, not severity forecasting.</strong>
          <p className="small">The regressor learns from past recorded fires (2000–2003, Montesinho Natural Park). It estimates burned area given conditions for a fire that is assumed to have occurred. It has not been validated as a forecast of future fire severity.</p>
        </div>
      </div>

      <div className="grid-2 wide-left">
        <Panel title="Estimate burned area">
          <form onSubmit={submit} noValidate>
            <ConditionsForm values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} zones={zones} zoneId={zoneId} onZoneChange={setZoneId} errors={touched ? check.errors : {}} warnings={check.warnings} disabled={busy} />
            <div className="actions">
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? <Loader2 className="spin" size={16} /> : <Ruler size={16} />} Estimate burned area
              </button>
            </div>
          </form>
        </Panel>

        <div className="stack">
          {failure && (
            <ErrorNote message="No estimate was generated.">
              {failure.kind === 'http' ? failure.message : `${failure.message} Start the backend and train the models (see README).`}
            </ErrorNote>
          )}
          {result ? (
            <Panel title="Estimated burned area" subtitle={`Model: ${result.model?.name ?? 'unknown'}`}>
              <strong className="big">{fmtNum(result.estimated_area_ha, 2)} ha</strong>
              <p className="small muted">{result.note}</p>
            </Panel>
          ) : (
            !failure && <Panel title="Estimated burned area"><EmptyState title="No estimate yet" text="Submit the form to request an estimate from the backend model." /></Panel>
          )}
          <Panel title="Prediction history (this session)">
            {session.length === 0 ? (
              <EmptyState title="Nothing yet" text="Estimates you request appear here. They are not stored unless the backend saves them." />
            ) : (
              <div className="table-wrap"><table>
                <thead><tr><th>Time</th><th>Zone</th><th>Estimate (ha)</th></tr></thead>
                <tbody>{session.map((s, i) => <tr key={i}><td>{fmtDate(s.at)}</td><td>{s.zone}</td><td>{fmtNum(s.area, 2)}</td></tr>)}</tbody>
              </table></div>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid-2">
        <Panel title="Model evaluation metrics" subtitle={metrics?.method}>
          {metrics ? (
            <dl className="kv">
              {METRIC_LABELS.map(([k, label]) => metrics[k] != null && (<Fragment key={k}><dt>{label}</dt><dd>{fmtNum(metrics[k], 3)}</dd></Fragment>))}
              <dt>Records evaluated</dt><dd>{metrics.n}</dd>
            </dl>
          ) : (
            <EmptyState title="No evaluation data" text={evalApi.isDemo ? 'Metrics are produced by backend/train_models.py and served by the backend. None are shown until then.' : 'The backend returned no metrics. Train the models first.'} />
          )}
        </Panel>
        <Panel title="Actual vs predicted" subtitle="Out-of-fold predictions, log(1 + area in ha)">
          {points.length === 0 ? (
            <EmptyState title="No evaluation data" text="This chart needs the historical evaluation points from the backend." />
          ) : (
            <div className="chart-box" style={{ height: 280 }}>
              <ResponsiveContainer>
                <ScatterChart margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                  <CartesianGrid stroke="#26312b" />
                  <XAxis type="number" dataKey="actual" name="Actual" domain={[0, maxAxis]} stroke="#93a39a" label={{ value: 'Actual', position: 'insideBottom', offset: -10, fill: '#93a39a' }} />
                  <YAxis type="number" dataKey="predicted" name="Predicted" domain={[0, maxAxis]} stroke="#93a39a" />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: '#171e1a', border: '1px solid #2b3830', borderRadius: 8 }} formatter={(v) => v.toFixed(2)} />
                  <ReferenceLine segment={[{ x: 0, y: 0 }, { x: maxAxis, y: maxAxis }]} stroke="#7fb08a" strokeDasharray="4 4" />
                  <Scatter data={points} fill="#ea8a2d" fillOpacity={0.6} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
