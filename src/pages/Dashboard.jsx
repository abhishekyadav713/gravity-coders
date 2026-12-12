import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { BellRing, Droplets, MapPin, Thermometer, Wind } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel, StatCard } from '../components/Panel.jsx';
import { ModelBadge, RiskBadge, StatusBadge } from '../components/Badges.jsx';
import { EmptyState, Loading } from '../components/States.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import { useApi } from '../hooks/useApi.js';
import { api } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import { buildDemoDashboard, DEMO_WEATHER } from '../data/demoData.js';
import { RISK, RISK_ORDER } from '../data/constants.js';
import { fmtDate, fmtNum } from '../utils/format.js';

const avg = (list, k) => list.reduce((s, o) => s + o[k], 0) / list.length;

export default function Dashboard() {
  const { demoAlerts } = useApp();
  const dash = useApi(api.getDashboard, buildDemoDashboard(demoAlerts));
  const wx = useApi(api.getWeather, DEMO_WEATHER);

  if (dash.loading || wx.loading) return <Loading label="Loading dashboard…" />;
  const d = dash.data;
  const s = d.summary;
  const obs = wx.data.observations;
  const pie = RISK_ORDER.map((k) => ({ key: k, name: RISK[k].label, value: s[k], color: RISK[k].color }));
  const hottest = obs.length ? obs.reduce((a, b) => (b.temp > a.temp ? b : a)) : null;
  const driest = obs.length ? obs.reduce((a, b) => (b.rh < a.rh ? b : a)) : null;

  return (
    <>
      <PageHeader title="Dashboard overview" subtitle="Current risk categories, alerts and weather across monitored zones." />
      <DemoBanner isDemo={dash.isDemo} seeded={dash.seeded} error={dash.error} />

      <div className="grid-stats">
        <StatCard label="Monitored zones" value={s.total_zones} icon={MapPin} />
        {RISK_ORDER.map((k) => (
          <StatCard key={k} label={`${RISK[k].label} risk`} value={s[k]} color={RISK[k].color} />
        ))}
        <StatCard label="Active alerts" value={s.active_alerts} icon={BellRing} color="#6aa7d8" />
      </div>

      <div className="grid-2">
        <Panel title="Risk distribution" subtitle="Zones per risk category">
          <div className="chart-box" style={{ height: 240 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
                  {pie.map((p) => <Cell key={p.key} fill={p.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#171e1a', border: '1px solid #2b3830', borderRadius: 8 }} itemStyle={{ color: '#e6ece8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="legend">
            {pie.map((p) => (
              <li key={p.key}><i className="dot" style={{ background: p.color }} />{p.name}: <strong>{p.value}</strong></li>
            ))}
          </ul>
        </Panel>

        <Panel title="Weather overview" subtitle={wx.isDemo ? 'Simulated observations' : 'Latest observations'}>
          {obs.length === 0 ? (
            <EmptyState title="No weather observations" text="Weather records will appear once data is loaded." />
          ) : (
            <>
              <div className="wx-grid">
                <div><Thermometer size={18} /><strong>{fmtNum(avg(obs, 'temp'))} °C</strong><span className="muted small">Mean temperature</span></div>
                <div><Droplets size={18} /><strong>{fmtNum(avg(obs, 'rh'), 0)}%</strong><span className="muted small">Mean humidity</span></div>
                <div><Wind size={18} /><strong>{fmtNum(avg(obs, 'wind'))} km/h</strong><span className="muted small">Mean wind</span></div>
              </div>
              <p className="small muted">Hottest zone: <strong className="text">{hottest.zone_name}</strong> ({hottest.temp} °C). Driest air: <strong className="text">{driest.zone_name}</strong> ({driest.rh}% RH).</p>
            </>
          )}
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Recent alerts">
          {d.recent_alerts.length === 0 ? (
            <EmptyState title="No alerts" text="Nothing to show yet." />
          ) : (
            <ul className="rows">
              {d.recent_alerts.map((a) => (
                <li key={a.id}>
                  <div><strong>{a.zone_name}</strong><span className="muted small">{a.id} · {fmtDate(a.created_at)}</span></div>
                  <div className="row-end"><RiskBadge level={a.risk_category} /><StatusBadge status={a.status} /></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent prediction history" subtitle={dash.isDemo ? 'Simulated entries: probabilities are not shown because no model ran.' : undefined}>
          {d.recent_predictions.length === 0 ? (
            <EmptyState title="No predictions yet" text="Run a prediction from the Risk prediction page." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Zone</th><th>Category</th><th>Probability</th><th>Time</th></tr></thead>
                <tbody>
                  {d.recent_predictions.map((p) => (
                    <tr key={p.id}>
                      <td>{p.zone_name}</td>
                      <td><RiskBadge level={p.risk_category} /></td>
                      <td>{typeof p.probability === 'number' ? `${(p.probability * 100).toFixed(0)}%` : '—'}</td>
                      <td>{fmtDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Model and service status">
        <ul className="rows">
          {d.model_status.map((m) => (
            <li key={m.name}>
              <div><strong>{m.name}</strong><span className="muted small">{m.detail}</span></div>
              <ModelBadge status={m.status} />
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
