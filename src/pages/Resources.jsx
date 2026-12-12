import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import { DEMO_RESOURCES } from '../data/demoData.js';

function status(r) {
  const pct = r.available / r.total;
  if (pct >= 0.6) return { label: 'Good availability', color: '#4caf74' };
  if (pct >= 0.4) return { label: 'Limited', color: '#e2c340' };
  return { label: 'Low availability', color: '#e5484d' };
}

// No resource endpoint is defined yet, so this page always shows sample data (and says so).
export default function Resources() {
  const [q, setQ] = useState('');
  const rows = DEMO_RESOURCES.filter((r) => r.category.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Resource management" subtitle="Availability and zone assignment of response resources." />
      <DemoBanner isDemo what="Resource counts and assignments" />
      <div className="grid-cards">
        {rows.map((r) => {
          const s = status(r);
          return (
            <Panel key={r.id} title={r.category} subtitle={`${r.total} ${r.unit} in total`}>
              <div className="split"><strong className="big">{r.available}</strong><span className="muted small">available</span></div>
              <div className="meter" aria-hidden="true"><i style={{ width: `${(r.available / r.total) * 100}%`, background: s.color }} /></div>
              <p className="small muted">{r.deployed} deployed · {r.maintenance} in maintenance</p>
              <span className="badge" style={{ '--tone': s.color }}><i className="dot" />{s.label}</span>
              <p className="small">Assigned zones: {r.zones.join(', ')}</p>
            </Panel>
          );
        })}
      </div>
      <Panel title="Resource table" action={<input className="search" placeholder="Filter by category" aria-label="Filter resources" value={q} onChange={(e) => setQ(e.target.value)} />}>
        <div className="table-wrap"><table>
          <thead><tr><th>Resource</th><th>Total</th><th>Available</th><th>Deployed</th><th>Maintenance</th><th>Assigned zones</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td>{r.category}</td><td>{r.total}</td><td>{r.available}</td><td>{r.deployed}</td><td>{r.maintenance}</td><td>{r.zones.join(', ')}</td></tr>)}</tbody>
        </table></div>
        {rows.length === 0 && <p className="muted small">No resources match.</p>}
      </Panel>
    </>
  );
}
