import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { RiskBadge } from '../components/Badges.jsx';
import { Loading } from '../components/States.jsx';
import DemoBanner from '../components/DemoBanner.jsx';
import { useApi } from '../hooks/useApi.js';
import { api } from '../services/api.js';
import { DEMO_ZONES_RESPONSE } from '../data/demoData.js';
import { RISK, RISK_ORDER } from '../data/constants.js';
import { fmtDate } from '../utils/format.js';

const ALERT_LABEL = { none: 'No active alert', advisory: 'Advisory', warning: 'Warning' };
const CENTER = [41.84, -6.75];

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 11, { duration: 0.8 });
  }, [target, map]);
  return null;
}

function ZoneDetails({ z }) {
  return (
    <dl className="kv">
      <dt>Zone</dt><dd>{z.name} ({z.id})</dd>
      <dt>Predicted risk</dt><dd><RiskBadge level={z.risk} /></dd>
      <dt>Temperature</dt><dd>{z.weather.temp} °C</dd>
      <dt>Humidity</dt><dd>{z.weather.rh}%</dd>
      <dt>Wind</dt><dd>{z.weather.wind} km/h</dd>
      <dt>Rain</dt><dd>{z.weather.rain} mm</dd>
      <dt>Last updated</dt><dd>{fmtDate(z.updated_at)}</dd>
      <dt>Alert status</dt><dd>{ALERT_LABEL[z.alert_status]}</dd>
    </dl>
  );
}

export default function RiskMap() {
  const { data, loading, isDemo, seeded, error } = useApi(api.getZones, DEMO_ZONES_RESPONSE);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  if (loading) return <Loading label="Loading zones…" />;
  const zones = data.zones;
  const visible = filter === 'all' ? zones : zones.filter((z) => z.risk === filter);
  const sel = zones.find((z) => z.id === selected) || null;

  return (
    <>
      <PageHeader title="Geographic risk map" subtitle="Click a zone marker or a list entry to see conditions and alert status." />
      <DemoBanner isDemo={isDemo} seeded={seeded} error={error} what="Zone locations, weather and risk categories" />
      {isDemo && <p className="small muted">Marker positions are demonstration locations placed near Montesinho Natural Park. No live fire incidents are shown or implied.</p>}

      <div className="chips" role="group" aria-label="Filter by risk">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>All ({zones.length})</button>
        {RISK_ORDER.map((k) => (
          <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
            <i className="dot" style={{ background: RISK[k].color }} /> {RISK[k].label} ({zones.filter((z) => z.risk === k).length})
          </button>
        ))}
      </div>

      <div className="map-layout">
        <div className="map-wrap">
          <MapContainer center={CENTER} zoom={9} scrollWheelZoom className="map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FlyTo target={sel} />
            {visible.map((z) => (
              <CircleMarker
                key={z.id}
                center={[z.lat, z.lng]}
                radius={sel?.id === z.id ? 16 : 12}
                pathOptions={{ color: '#0d120f', weight: 2, fillColor: RISK[z.risk].color, fillOpacity: 0.92 }}
                eventHandlers={{ click: () => setSelected(z.id) }}
              >
                <Popup>
                  <strong>{z.name}</strong><br />
                  {RISK[z.risk].label} risk · {ALERT_LABEL[z.alert_status]}<br />
                  {z.weather.temp} °C · {z.weather.rh}% RH · {z.weather.wind} km/h<br />
                  Updated {fmtDate(z.updated_at)}
                  {isDemo && <><br /><em>Demonstration location, simulated values</em></>}
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
          <ul className="map-legend">
            {RISK_ORDER.map((k) => <li key={k}><i className="dot" style={{ background: RISK[k].color }} />{RISK[k].label}</li>)}
          </ul>
        </div>

        <div className="stack">
          <Panel title="Zone details">
            {sel ? <ZoneDetails z={sel} /> : <p className="muted small">Select a zone to see its details.</p>}
          </Panel>
          <Panel title={`Zones (${visible.length})`}>
            <ul className="rows compact">
              {visible.map((z) => (
                <li key={z.id}>
                  <button className={`row-btn ${selected === z.id ? 'on' : ''}`} onClick={() => setSelected(z.id)}>
                    <span>{z.name}</span><RiskBadge level={z.risk} />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
