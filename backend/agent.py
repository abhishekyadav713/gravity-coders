"""AI early-warning agent.

Pipeline (each step is a plain function, so it can be wrapped as LangGraph nodes later):
  1. rules   : deterministic alert outcome from the risk category (never from the LLM)
  2. prompt  : build a constrained prompt from verified zone data
  3. llm     : Groq chat completion (only if GROQ_API_KEY is set)
  4. fallback: fixed template text if the LLM is unavailable or fails
The LLM explains and drafts text. It never decides alert levels or dispatch.
"""
import os

RULES = {
    'low': 'No alert required. Continue routine monitoring.',
    'moderate': 'Advisory: increase monitoring frequency for this zone.',
    'high': 'Warning: duty-officer review required.',
    'very_high': 'Warning: immediate duty-officer review required. Escalation decisions rest with authorized personnel.',
}

CHECKLISTS = {
    'low': ['Continue routine monitoring', 'Keep contact lists up to date', 'Confirm equipment inspection dates'],
    'moderate': ['Increase monitoring frequency', 'Confirm patrol schedules', 'Check radios and spare batteries', 'Review access-road status'],
    'high': ['Ask the duty officer to review conditions', 'Confirm response-team availability', 'Check vehicles, water and pumps', 'Test communication equipment', 'Review access roads and evacuation arrangements'],
    'very_high': ['Alert the duty officer immediately through the official channel', 'Verify any fire observations before escalating', 'Confirm crew, engine and tanker availability', 'Check medical-support readiness', 'Review evacuation arrangements with the responsible authority', 'Test primary and backup communication channels'],
}

TASK_INSTRUCTIONS = {
    'explain_risk': 'Explain in plain language why this zone has this risk category, using only the weather values given.',
    'early_warning': 'Draft a short early-warning message for the duty officer. State that it needs authorized review before use.',
    'factors': 'List the environmental factors in the data that are associated with higher fire risk.',
    'checklist': 'Write a preparedness checklist as "- " bullet lines suited to this risk category.',
    'summary': 'Summarize the risk conditions across all zones in one short paragraph.',
    'resource_readiness': 'List resource-readiness checks (crews, vehicles, water, radios, medical) as "- " bullet lines.',
    'custom': 'Answer the officer\'s question using only the data provided. If the data does not answer it, say so.',
}

SYSTEM_PROMPT = (
    'You support wildfire preparedness for a college prototype. You explain and draft text only. '
    'You do not decide alert levels, do not recommend dispatching teams, and do not invent incidents, '
    'numbers or facts that are not in the data. Alert outcomes come from fixed rules supplied to you. '
    'Keep answers under 180 words, plain text, using "- " for bullets, no markdown headers.'
)


def _flags(w):
    f = []
    if w['temp'] >= 28: f.append(f"High temperature ({w['temp']} °C)")
    if w['rh'] <= 30: f.append(f"Low relative humidity ({w['rh']}%)")
    if w['wind'] >= 5: f.append(f"Stronger wind ({w['wind']} km/h)")
    if w['rain'] == 0: f.append('No recent rainfall recorded')
    return f


def template(task, zone, zones):
    label = zone['risk'].replace('_', ' ')
    flags = _flags(zone['weather'])
    flag_lines = '\n'.join(f'- {x}' for x in flags) or '- No single weather factor stands out.'
    checklist = CHECKLISTS[zone['risk']]
    if task == 'explain_risk':
        return {'content': f"{zone['name']} is in the {label} category.\n\nWeather factors associated with higher fire risk:\n{flag_lines}", 'checklist': []}
    if task == 'early_warning':
        return {'content': f"EARLY-WARNING DRAFT\nZone: {zone['name']}\nCategory: {label}\nRule outcome: {RULES[zone['risk']]}\n\nRequires review by an authorized officer before use.", 'checklist': []}
    if task == 'factors':
        return {'content': f"Environmental factors for {zone['name']}:\n{flag_lines}", 'checklist': []}
    if task == 'checklist':
        return {'content': f"Preparedness checklist for {zone['name']} ({label}):\n" + '\n'.join(f'- {c}' for c in checklist), 'checklist': checklist}
    if task == 'summary':
        counts = {}
        for z in zones:
            counts[z['risk']] = counts.get(z['risk'], 0) + 1
        line = ', '.join(f"{counts.get(k, 0)} {k.replace('_', ' ')}" for k in RULES)
        return {'content': f'Summary of {len(zones)} zones: {line}.', 'checklist': []}
    if task == 'resource_readiness':
        return {'content': 'Resource-readiness checks:\n- Confirm crews and engines assigned to the zone\n- Check water supply points and tanker availability\n- Verify radio coverage and spare batteries\n- Confirm ambulance and hospital contacts', 'checklist': []}
    return {'content': 'A free-text answer needs the LLM, which is not configured.', 'checklist': []}


def _llm(task, zone, zones, question):
    key = os.getenv('GROQ_API_KEY')
    if not key:
        return None
    try:
        from groq import Groq
        model = os.getenv('GROQ_MODEL', 'llama-3.3-70b-versatile')
        all_zones = '; '.join(f"{z['name']}: {z['risk']}" for z in zones)
        user = (
            f"Task: {TASK_INSTRUCTIONS[task]}\n"
            f"Zone: {zone['name']}\nRisk category (from model + fixed thresholds): {zone['risk']}\n"
            f"Alert rule outcome (fixed rule): {RULES[zone['risk']]}\n"
            f"Weather: {zone['weather']}\nAll zones: {all_zones}\n"
            + (f"Officer question: {question}\n" if question else '')
        )
        client = Groq(api_key=key)
        out = client.chat.completions.create(
            model=model, temperature=0.2, max_tokens=500,
            messages=[{'role': 'system', 'content': SYSTEM_PROMPT}, {'role': 'user', 'content': user}],
        )
        text = out.choices[0].message.content.strip()
        checklist = [l[2:].strip() for l in text.splitlines() if l.startswith('- ')] if task in ('checklist', 'resource_readiness') else []
        return {'content': text, 'checklist': checklist, 'model': model}
    except Exception:  # network, auth, quota, SDK missing: fall back to template
        return None


def generate(task, zone, zones, question=None):
    result = _llm(task, zone, zones, question)
    if result:
        return {**result, 'generated_by': 'groq', 'alert_rule': RULES[zone['risk']]}
    return {**template(task, zone, zones), 'generated_by': 'template', 'alert_rule': RULES[zone['risk']]}
