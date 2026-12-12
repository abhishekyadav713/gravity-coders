// Local fallback used ONLY when the backend/LLM is not connected.
// These are fixed text templates, not LLM output, and the UI labels them as such.
import { ALERT_RULES, RISK } from '../data/constants.js';

function flags(w) {
  const f = [];
  if (w.temp >= 28) f.push(`High temperature (${w.temp} °C)`);
  if (w.rh <= 30) f.push(`Low relative humidity (${w.rh}%)`);
  if (w.wind >= 5) f.push(`Stronger wind (${w.wind} km/h), which can speed up fire spread`);
  if (w.rain === 0) f.push('No recent rainfall recorded');
  return f;
}

const CHECKLISTS = {
  low: ['Continue routine monitoring', 'Keep contact lists up to date', 'Confirm equipment inspection dates'],
  moderate: ['Increase monitoring frequency', 'Confirm patrol schedules', 'Check radios and spare batteries', 'Review access-road status'],
  high: ['Ask the duty officer to review conditions', 'Confirm response-team availability', 'Check vehicles, water and pumps', 'Test communication equipment', 'Review access roads and evacuation arrangements'],
  very_high: ['Alert the duty officer immediately through the official channel', 'Verify any fire observations before escalating', 'Confirm crew, engine and tanker availability', 'Check medical-support readiness', 'Review evacuation arrangements with the responsible authority', 'Test primary and backup communication channels'],
};

export function buildTemplate(task, zone, zones) {
  const risk = RISK[zone.risk].label;
  const f = flags(zone.weather);
  const factorLines = f.length ? f.map((x) => `- ${x}`).join('\n') : '- No single weather factor stands out in the simulated values.';
  const checklist = CHECKLISTS[zone.risk];
  switch (task) {
    case 'explain_risk':
      return { content: `${zone.name} is shown with a ${risk.toLowerCase()} risk category in the simulated demo data.\n\nGeneral fire-weather considerations for this zone:\n${factorLines}\n\nThese are rule-based observations on simulated values, not a model explanation.`, checklist: [] };
    case 'early_warning':
      return { content: `EARLY-WARNING DRAFT (template, simulated data)\nZone: ${zone.name}\nCategory: ${risk}\nRule outcome: ${ALERT_RULES[zone.risk]}\n\nThis draft requires review by an authorized officer before any use.`, checklist: [] };
    case 'factors':
      return { content: `Environmental factors worth noting for ${zone.name}:\n${factorLines}`, checklist: [] };
    case 'checklist':
      return { content: `Preparedness checklist for ${zone.name} (${risk.toLowerCase()} category):\n${checklist.map((c) => `- ${c}`).join('\n')}`, checklist };
    case 'summary': {
      const counts = zones.reduce((a, z) => ({ ...a, [z.risk]: (a[z.risk] || 0) + 1 }), {});
      const line = Object.keys(RISK).map((k) => `${counts[k] || 0} ${RISK[k].label.toLowerCase()}`).join(', ');
      return { content: `Summary of ${zones.length} demonstration zones: ${line}.\n\nThe categories are simulated. Connect the backend to see model-based categories.`, checklist: [] };
    }
    case 'resource_readiness':
      return { content: `Resource-readiness checks for ${zone.name}:\n- Confirm crews and engines assigned to the zone\n- Check water supply points and tanker availability\n- Verify radio coverage and spare batteries\n- Confirm ambulance and hospital contacts`, checklist: [] };
    default:
      return { content: 'This request needs the backend AI agent, which is not connected.', checklist: [] };
  }
}
