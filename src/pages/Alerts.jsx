import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { RiskBadge, StatusBadge } from '../components/Badges.jsx';
import { EmptyState, ErrorNote, Loading } from '../components/States.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import { useApi } from '../hooks/useApi.js';
import { api, ApiError } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import { DEMO_ZONES_RESPONSE } from '../data/demoData.js';
import { ALERT_STATUS, RISK, RISK_ORDER } from '../data/constants.js';
import { fmtDate } from '../utils/format.js';

const DEMO_USER = 'demo.officer';

export default function Alerts() {
  const { role, canManage, demoAlerts, updateDemoAlert, addDemoAlert } = useApp();
  const alertsApi = useApi(api.getAlerts, { data_source: 'demo', alerts: demoAlerts });
  const zonesApi = useApi(api.getZones, DEMO_ZONES_RESPONSE);
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState(null); // { type, text }
  const [form, setForm] = useState({ zone_id: '', risk_category: 'moderate', message: '' });
  const [busy, setBusy] = useState(false);

  if (alertsApi.loading || zonesApi.loading) return <Loading label="Loading alerts…" />;
  const { isDemo } = alertsApi;
  const alerts = alertsApi.data.alerts;
  const zones = zonesApi.data.zones;
  const rows = filter === 'all' ? alerts : alerts.filter((a) => a.risk_category === filter);

  async function setStatus(alert, status) {
    setMessage(null);
    const acknowledged = status !== 'open';
    if (isDemo) {
      updateDemoAlert(alert.id, {
        status, acknowledged,
        acknowledged_by: acknowledged ? DEMO_USER : null,
        acknowledged_at: acknowledged ? new Date().toISOString() : null,
      });
      setMessage({ type: 'info', text: `Demo mode: ${alert.id} updated locally. Nothing was saved to a server.` });
      return;
    }
    try {
      await api.acknowledgeAlert(alert.id, { status, acknowledged_by: DEMO_USER }, role);
      alertsApi.reload();
      setMessage({ type: 'info', text: `${alert.id} updated.` });
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Update failed.' });
    }
  }

  async function create(e) {
    e.preventDefault();
    setMessage(null);
    const zone = zones.find((z) => z.id === form.zone_id);
    if (!zone) { setMessage({ type: 'error', text: 'Select a zone for the alert.' }); return; }
    setBusy(true);
    try {
      if (isDemo) {
        addDemoAlert({
          id: `DEMO-ALR-${Date.now().toString().slice(-6)}`, zone_id: zone.id, zone_name: zone.name, risk_category: form.risk_category,
          created_at: new Date().toISOString(), status: 'open', acknowledged: false, acknowledged_by: null, acknowledged_at: null,
          message: form.message || 'Manually created demo alert.',
        });
        setMessage({ type: 'info', text: 'Demo mode: alert created locally only.' });
      } else {
        await api.createAlert({ zone_id: zone.id, risk_category: form.risk_category, message: form.message }, role);
        alertsApi.reload();
        setMessage({ type: 'info', text: 'Alert created.' });
      }
      setForm((f) => ({ ...f, message: '' }));
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Could not create alert.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Alert management" subtitle="Review, acknowledge and update alerts." />
      <DemoBanner isDemo={isDemo} seeded={alertsApi.seeded} error={alertsApi.error} what="Alerts" />
      {!canManage && <p className="small muted">You are viewing as a demo viewer. Switch to “Duty officer (demo)” in the top bar to acknowledge or update alerts. This switch only gates the demo interface; real deployments need server-side authentication.</p>}
      {message && (message.type === 'error' ? <ErrorNote message={message.text} /> : <div className="note note-info" role="status"><Check size={18} /><p className="small">{message.text}</p></div>)}

      <div className="chips" role="group" aria-label="Filter alerts by risk category">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All ({alerts.length})</button>
        {RISK_ORDER.map((k) => (
          <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
            <i className="dot" style={{ background: RISK[k].color }} /> {RISK[k].label} ({alerts.filter((a) => a.risk_category === k).length})
          </button>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <EmptyState title="No alerts match this filter" text="Try another category." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Alert ID</th><th>Zone</th><th>Category</th><th>Created</th><th>Status</th><th>Acknowledgment</th><th>Update</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td className="nowrap">{a.id}</td>
                    <td>{a.zone_name}</td>
                    <td><RiskBadge level={a.risk_category} /></td>
                    <td className="nowrap">{fmtDate(a.created_at)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="small">{a.acknowledged ? `By ${a.acknowledged_by} · ${fmtDate(a.acknowledged_at)}` : 'Not acknowledged'}</td>
                    <td>
                      <div className="row-end">
                        {!a.acknowledged && (
                          <button className="btn small-btn" disabled={!canManage} onClick={() => setStatus(a, 'acknowledged')}>Acknowledge</button>
                        )}
                        <select aria-label={`Status for ${a.id}`} value={a.status} disabled={!canManage} onChange={(e) => setStatus(a, e.target.value)}>
                          {Object.entries(ALERT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {canManage && (
        <Panel title="Create alert" subtitle="Manual alert. Automatic alerts follow the fixed backend rules.">
          <form className="inline-form" onSubmit={create}>
            <div className="field"><label htmlFor="a-zone">Zone</label>
              <select id="a-zone" value={form.zone_id} onChange={(e) => setForm({ ...form, zone_id: e.target.value })}>
                <option value="">Select…</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="a-cat">Category</label>
              <select id="a-cat" value={form.risk_category} onChange={(e) => setForm({ ...form, risk_category: e.target.value })}>
                {RISK_ORDER.map((k) => <option key={k} value={k}>{RISK[k].label}</option>)}
              </select></div>
            <div className="field grow"><label htmlFor="a-msg">Note</label>
              <input id="a-msg" maxLength={300} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Optional note" /></div>
            <button className="btn primary" disabled={busy} type="submit"><Plus size={16} /> Create</button>
          </form>
        </Panel>
      )}
    </>
  );
}
