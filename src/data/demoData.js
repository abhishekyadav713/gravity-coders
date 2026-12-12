// SIMULATED DEMONSTRATION DATA.
// Locations are placed inside the general area of Montesinho Natural Park (NE Portugal) purely for display.
// Risk categories, weather values, alerts and resources below are invented for UI demonstration.
// They are NOT measurements, NOT model output and NOT real fire incidents.

import { RISK_ORDER } from './constants.js';

const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString();

export const DEMO_ZONES = [
  { id: 'Z01', name: 'Northern Ridge', x: 3, y: 8, lat: 41.94, lng: -6.82, risk: 'high', alert_status: 'warning', weather: { temp: 29.4, rh: 28, wind: 5.8, rain: 0 }, updated_at: minsAgo(12) },
  { id: 'Z02', name: 'Rio Sabor Valley', x: 6, y: 5, lat: 41.88, lng: -6.7, risk: 'low', alert_status: 'none', weather: { temp: 17.2, rh: 71, wind: 2.1, rain: 0.8 }, updated_at: minsAgo(9) },
  { id: 'Z03', name: 'Village Edge', x: 4, y: 9, lat: 41.97, lng: -6.75, risk: 'moderate', alert_status: 'none', weather: { temp: 23.1, rh: 44, wind: 3.4, rain: 0 }, updated_at: minsAgo(15) },
  { id: 'Z04', name: 'Eastern Pine Plantation', x: 8, y: 6, lat: 41.9, lng: -6.62, risk: 'very_high', alert_status: 'warning', weather: { temp: 32.6, rh: 19, wind: 7.9, rain: 0 }, updated_at: minsAgo(6) },
  { id: 'Z05', name: 'Central Plateau', x: 5, y: 5, lat: 41.83, lng: -6.76, risk: 'moderate', alert_status: 'advisory', weather: { temp: 25.8, rh: 38, wind: 4.2, rain: 0 }, updated_at: minsAgo(11) },
  { id: 'Z06', name: 'Southern Scrubland', x: 4, y: 3, lat: 41.74, lng: -6.78, risk: 'very_high', alert_status: 'warning', weather: { temp: 31.9, rh: 21, wind: 6.7, rain: 0 }, updated_at: minsAgo(8) },
  { id: 'Z07', name: 'Western Oak Woodland', x: 2, y: 5, lat: 41.84, lng: -6.9, risk: 'low', alert_status: 'none', weather: { temp: 16.5, rh: 78, wind: 1.6, rain: 1.2 }, updated_at: minsAgo(20) },
  { id: 'Z08', name: 'Reservoir Margin', x: 6, y: 3, lat: 41.78, lng: -6.66, risk: 'low', alert_status: 'none', weather: { temp: 18.9, rh: 66, wind: 2.8, rain: 0 }, updated_at: minsAgo(17) },
  { id: 'Z09', name: 'Grazing Uplands', x: 3, y: 2, lat: 41.7, lng: -6.88, risk: 'high', alert_status: 'warning', weather: { temp: 28.7, rh: 27, wind: 5.1, rain: 0 }, updated_at: minsAgo(14) },
  { id: 'Z10', name: 'Border Highlands', x: 7, y: 9, lat: 41.98, lng: -6.64, risk: 'moderate', alert_status: 'none', weather: { temp: 22.4, rh: 47, wind: 3.9, rain: 0 }, updated_at: minsAgo(25) },
];

export const DEMO_ALERTS = [
  { id: 'DEMO-ALR-1006', zone_id: 'Z04', zone_name: 'Eastern Pine Plantation', risk_category: 'very_high', created_at: minsAgo(32), status: 'open', acknowledged: false, acknowledged_by: null, acknowledged_at: null, message: 'Simulated: very high risk category assigned by demo data.' },
  { id: 'DEMO-ALR-1005', zone_id: 'Z06', zone_name: 'Southern Scrubland', risk_category: 'very_high', created_at: minsAgo(58), status: 'open', acknowledged: false, acknowledged_by: null, acknowledged_at: null, message: 'Simulated: very high risk category assigned by demo data.' },
  { id: 'DEMO-ALR-1004', zone_id: 'Z01', zone_name: 'Northern Ridge', risk_category: 'high', created_at: minsAgo(140), status: 'acknowledged', acknowledged: true, acknowledged_by: 'demo.officer', acknowledged_at: minsAgo(120), message: 'Simulated: high risk category assigned by demo data.' },
  { id: 'DEMO-ALR-1003', zone_id: 'Z09', zone_name: 'Grazing Uplands', risk_category: 'high', created_at: minsAgo(210), status: 'open', acknowledged: false, acknowledged_by: null, acknowledged_at: null, message: 'Simulated: high risk category assigned by demo data.' },
  { id: 'DEMO-ALR-1002', zone_id: 'Z05', zone_name: 'Central Plateau', risk_category: 'moderate', created_at: minsAgo(400), status: 'open', acknowledged: false, acknowledged_by: null, acknowledged_at: null, message: 'Simulated: moderate risk advisory.' },
  { id: 'DEMO-ALR-1001', zone_id: 'Z02', zone_name: 'Rio Sabor Valley', risk_category: 'low', created_at: minsAgo(1300), status: 'resolved', acknowledged: true, acknowledged_by: 'demo.officer', acknowledged_at: minsAgo(1280), message: 'Simulated: informational notice, resolved.' },
];

// Simulated history entries. Probabilities are deliberately absent: these are not model outputs.
export const DEMO_PREDICTION_HISTORY = [
  { id: 'DEMO-P-0004', zone_name: 'Eastern Pine Plantation', risk_category: 'very_high', probability: null, created_at: minsAgo(35) },
  { id: 'DEMO-P-0003', zone_name: 'Southern Scrubland', risk_category: 'very_high', probability: null, created_at: minsAgo(62) },
  { id: 'DEMO-P-0002', zone_name: 'Northern Ridge', risk_category: 'high', probability: null, created_at: minsAgo(145) },
  { id: 'DEMO-P-0001', zone_name: 'Rio Sabor Valley', risk_category: 'low', probability: null, created_at: minsAgo(300) },
];

export const DEMO_RESOURCES = [
  { id: 'R01', category: 'Firefighters', unit: 'personnel', total: 48, available: 31, deployed: 12, maintenance: 5, zones: ['Z01', 'Z04', 'Z06'] },
  { id: 'R02', category: 'Fire engines', unit: 'vehicles', total: 9, available: 6, deployed: 2, maintenance: 1, zones: ['Z04', 'Z06'] },
  { id: 'R03', category: 'Water tankers', unit: 'vehicles', total: 6, available: 3, deployed: 2, maintenance: 1, zones: ['Z01', 'Z09'] },
  { id: 'R04', category: 'Ambulances', unit: 'vehicles', total: 4, available: 3, deployed: 0, maintenance: 1, zones: ['Z03', 'Z05'] },
  { id: 'R05', category: 'Safety equipment', unit: 'kits', total: 70, available: 52, deployed: 14, maintenance: 4, zones: ['Z01', 'Z04', 'Z06', 'Z09'] },
  { id: 'R06', category: 'Communication equipment', unit: 'radios', total: 40, available: 22, deployed: 15, maintenance: 3, zones: ['Z04', 'Z06', 'Z10'] },
];

export function summarizeZones(zones, alerts) {
  const counts = Object.fromEntries(RISK_ORDER.map((k) => [k, 0]));
  zones.forEach((z) => { counts[z.risk] += 1; });
  return {
    total_zones: zones.length,
    low: counts.low,
    moderate: counts.moderate,
    high: counts.high,
    very_high: counts.very_high,
    active_alerts: alerts.filter((a) => a.status !== 'resolved').length,
  };
}

export function buildDemoDashboard(alerts) {
  return {
    data_source: 'demo',
    summary: summarizeZones(DEMO_ZONES, alerts),
    recent_alerts: alerts.slice(0, 5),
    recent_predictions: DEMO_PREDICTION_HISTORY,
    model_status: [
      { name: 'Fire-risk classifier', status: 'unavailable', detail: 'Backend not connected' },
      { name: 'Burned-area regressor', status: 'unavailable', detail: 'Backend not connected' },
      { name: 'AI agent (Groq)', status: 'unavailable', detail: 'Backend not connected' },
      { name: 'PostgreSQL database', status: 'unavailable', detail: 'Backend not connected' },
    ],
  };
}

export const DEMO_WEATHER = {
  data_source: 'demo',
  observations: DEMO_ZONES.map((z) => ({ zone_id: z.id, zone_name: z.name, ...z.weather, observed_at: z.updated_at })),
};

export const DEMO_ZONES_RESPONSE = { data_source: 'demo', zones: DEMO_ZONES };

export const DEMO_EVALUATION = { data_source: 'demo', metrics: null, points: [], history: [] };

export const CHECKLIST_ITEMS = [
  { id: 'verify', group: 'Detection', title: 'Verify fire observations', detail: 'Confirm reports through towers, patrols or camera feeds before escalating.' },
  { id: 'notify', group: 'Detection', title: 'Notify authorized forest officers', detail: 'Inform the duty officer through the official channel.' },
  { id: 'team', group: 'Readiness', title: 'Check response-team availability', detail: 'Confirm crew rosters and standby status for the affected zones.' },
  { id: 'vehicles', group: 'Readiness', title: 'Check vehicles and equipment', detail: 'Fuel, water levels, pumps, hoses and personal protective equipment.' },
  { id: 'roads', group: 'Access', title: 'Review access roads', detail: 'Confirm routes are open and note any closures or weight limits.' },
  { id: 'comms', group: 'Access', title: 'Check communication equipment', detail: 'Test radios, spare batteries and backup channels.' },
  { id: 'evac', group: 'People', title: 'Review evacuation arrangements', detail: 'Confirm routes, assembly points and local contacts with the responsible authority.' },
  { id: 'medical', group: 'People', title: 'Confirm medical support readiness', detail: 'Check ambulance availability and hospital contact details.' },
];
