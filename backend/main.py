"""WildfireGuard AI backend (FastAPI).

Prototype storage is in memory (seeded sample data). schema.sql defines the PostgreSQL tables to move to.
Run:  uvicorn main:app --reload --port 8000
"""
import json
import math
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

import joblib
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import agent
from seed import ZONES, make_alerts

load_dotenv()
MODELS = Path(__file__).parent / 'models'
RISK_ORDER = ['low', 'moderate', 'high', 'very_high']
# Prototype probability bands. Not validated operational thresholds.
THRESHOLDS = [(0.25, 'low'), (0.50, 'moderate'), (0.75, 'high')]
LABELS = {'temp': 'Temperature', 'RH': 'Relative humidity', 'wind': 'Wind speed', 'rain': 'Rainfall',
          'FFMC': 'FFMC', 'DMC': 'DMC', 'DC': 'DC', 'ISI': 'ISI'}
DISCLAIMER = 'Decision-support prototype. Not an official warning and not validated for operational use.'

app = FastAPI(title='WildfireGuard AI API', version='1.0.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv('ALLOWED_ORIGINS', 'http://localhost:5173').split(','),
    allow_methods=['*'], allow_headers=['*'],
)

ALERTS = make_alerts()
PREDICTIONS = []
_bundles = {}


def bundle(name):
    if name not in _bundles:
        path = MODELS / f'{name}.joblib'
        if not path.exists():
            raise HTTPException(503, 'Model not trained. Run: python train_models.py')
        _bundles[name] = joblib.load(path)
    return _bundles[name]


def zone_or_404(zone_id):
    z = next((z for z in ZONES if z['id'] == zone_id), None)
    if not z:
        raise HTTPException(404, f'Unknown zone: {zone_id}')
    return z


def category(p):
    for limit, name in THRESHOLDS:
        if p < limit:
            return name
    return 'very_high'


def require_officer(role):
    # Demo gate only. Real deployments need authentication (e.g. OAuth2/JWT) and per-user roles.
    if role != 'officer':
        raise HTTPException(403, 'Duty-officer role required (demo).')


def now():
    return datetime.now(timezone.utc).isoformat()


class Conditions(BaseModel):
    zone_id: str
    temp: float = Field(ge=-50, le=60)
    rh: float = Field(ge=0, le=100)
    wind: float = Field(ge=0, le=150)
    rain: float = Field(ge=0, le=500)
    ffmc: float = Field(ge=0, le=101)
    dmc: float = Field(ge=0, le=1000)
    dc: float = Field(ge=0, le=2000)
    isi: float = Field(ge=0, le=100)
    month: int = Field(default_factory=lambda: datetime.now().month, ge=1, le=12)


def to_row(c: Conditions, zone, overrides=None):
    row = {'X': zone['x'], 'Y': zone['y'], 'month': c.month, 'FFMC': c.ffmc, 'DMC': c.dmc, 'DC': c.dc,
           'ISI': c.isi, 'temp': c.temp, 'RH': c.rh, 'wind': c.wind, 'rain': c.rain}
    row.update(overrides or {})
    return row


def proba(b, row):
    return float(b['model'].predict_proba(pd.DataFrame([row])[b['features']])[0, 1])


@app.get('/api/health')
def health():
    return {'status': 'ok'}


@app.get('/api/dashboard')
def dashboard():
    counts = {k: sum(1 for z in ZONES if z['risk'] == k) for k in RISK_ORDER}
    status = []
    for key, label in (('fire_risk', 'Fire-risk classifier'), ('burned_area', 'Burned-area regressor')):
        p = MODELS / f'{key}.joblib'
        if p.exists():
            b = bundle(key)
            status.append({'name': label, 'status': 'ready', 'detail': f"{b['name']}, trained {b['trained_at'][:10]}"})
        else:
            status.append({'name': label, 'status': 'not_trained', 'detail': 'Run train_models.py'})
    status.append({'name': 'AI agent (Groq)', 'status': 'ready' if os.getenv('GROQ_API_KEY') else 'unavailable',
                   'detail': 'LLM configured' if os.getenv('GROQ_API_KEY') else 'No GROQ_API_KEY: using templates'})
    status.append({'name': 'PostgreSQL database', 'status': 'unavailable', 'detail': 'Not connected: in-memory sample data'})
    return {
        'data_source': 'seed',
        'summary': {'total_zones': len(ZONES), **counts, 'active_alerts': sum(1 for a in ALERTS if a['status'] != 'resolved')},
        'recent_alerts': sorted(ALERTS, key=lambda a: a['created_at'], reverse=True)[:5],
        'recent_predictions': PREDICTIONS[:5],
        'model_status': status,
    }


@app.get('/api/weather')
def weather():
    return {'data_source': 'seed', 'observations': [
        {'zone_id': z['id'], 'zone_name': z['name'], **z['weather'], 'observed_at': z['updated_at']} for z in ZONES]}


@app.get('/api/zones')
def zones():
    return {'data_source': 'seed', 'zones': ZONES}


@app.post('/api/predict/fire-risk')
def predict_fire_risk(c: Conditions):
    zone = zone_or_404(c.zone_id)
    b = bundle('fire_risk')
    row = to_row(c, zone)
    p = proba(b, row)
    cat = category(p)

    # Factor effects: how the probability changes if one input is replaced by its dataset median.
    effects = []
    for feat, field in (('temp', 'temp'), ('RH', 'rh'), ('wind', 'wind'), ('rain', 'rain'),
                        ('FFMC', 'ffmc'), ('DMC', 'dmc'), ('DC', 'dc'), ('ISI', 'isi')):
        delta = p - proba(b, to_row(c, zone, {feat: b['medians'][feat]}))
        effects.append((feat, getattr(c, field), delta))
    top = max((abs(d) for _, _, d in effects), default=0) or 1
    factors = [{'feature': f, 'label': LABELS[f], 'value': v, 'contribution': round(abs(d) / top, 3),
                'direction': 'increases' if d >= 0 else 'decreases'}
               for f, v, d in sorted(effects, key=lambda e: -abs(e[2]))[:5]]
    lead = ', '.join(f"{f['label']} ({'raises' if f['direction'] == 'increases' else 'lowers'})" for f in factors[:3])
    explanation = (
        f"The classifier estimates a {p:.0%} probability that a fire under these conditions burns a non-zero area, "
        f"which falls in the {cat.replace('_', ' ')} band. Compared with typical dataset values, the largest effects come from: {lead}. "
        "This describes patterns in 517 historical fires in one park, not the chance that a fire ignites."
    )

    # Deterministic rule: create an alert for high / very high unless an open one exists for this zone and category.
    alert_id = None
    if RISK_ORDER.index(cat) >= 2 and not any(a['zone_id'] == zone['id'] and a['risk_category'] == cat and a['status'] != 'resolved' for a in ALERTS):
        alert_id = f'ALR-{uuid.uuid4().hex[:6].upper()}'
        ALERTS.insert(0, {'id': alert_id, 'zone_id': zone['id'], 'zone_name': zone['name'], 'risk_category': cat, 'created_at': now(),
                          'status': 'open', 'acknowledged': False, 'acknowledged_by': None, 'acknowledged_at': None,
                          'message': f'Created by threshold rule from a {p:.0%} model estimate.'})
    zone.update(risk=cat, updated_at=now(), alert_status={'low': 'none', 'moderate': 'advisory'}.get(cat, 'warning'),
                weather={'temp': c.temp, 'rh': c.rh, 'wind': c.wind, 'rain': c.rain})
    PREDICTIONS.insert(0, {'id': f'P-{uuid.uuid4().hex[:6].upper()}', 'zone_name': zone['name'], 'risk_category': cat,
                           'probability': round(p, 4), 'created_at': now()})
    del PREDICTIONS[50:]
    return {'probability': round(p, 4), 'risk_category': cat, 'factors': factors, 'explanation': explanation,
            'alert_id': alert_id, 'model': {'name': b['name'], 'version': b['version'], 'trained_at': b['trained_at']},
            'disclaimer': DISCLAIMER}


@app.post('/api/predict/burned-area')
def predict_burned_area(c: Conditions):
    zone = zone_or_404(c.zone_id)
    b = bundle('burned_area')
    log_pred = float(b['model'].predict(pd.DataFrame([to_row(c, zone)])[b['features']])[0])
    area = max(0.0, math.expm1(log_pred))
    return {'estimated_area_ha': round(area, 2),
            'model': {'name': b['name'], 'version': b['version'], 'trained_at': b['trained_at']},
            'note': 'Historical regression estimate on log(1 + area). Uncertainty is high; see the evaluation metrics. Not a validated forecast of fire severity.'}


@app.get('/api/models/burned-area/evaluation')
def burned_area_evaluation():
    path = MODELS / 'metrics.json'
    if not path.exists():
        return {'data_source': 'none', 'metrics': None, 'points': [], 'history': []}
    m = json.loads(path.read_text())
    return {'data_source': 'cross-validation', 'metrics': m['regressor'], 'classifier_metrics': m['classifier'],
            'points': m['points'], 'history': []}


class AlertIn(BaseModel):
    zone_id: str
    risk_category: Literal['low', 'moderate', 'high', 'very_high']
    message: str = Field(default='', max_length=300)


class AckIn(BaseModel):
    status: Literal['open', 'acknowledged', 'in_progress', 'resolved'] = 'acknowledged'
    acknowledged_by: str = Field(default='demo.officer', max_length=60)


@app.get('/api/alerts')
def get_alerts():
    return {'data_source': 'seed', 'alerts': sorted(ALERTS, key=lambda a: a['created_at'], reverse=True)}


@app.post('/api/alerts', status_code=201)
def create_alert(a: AlertIn, x_demo_role: Optional[str] = Header(default=None)):
    require_officer(x_demo_role)
    zone = zone_or_404(a.zone_id)
    alert = {'id': f'ALR-{uuid.uuid4().hex[:6].upper()}', 'zone_id': zone['id'], 'zone_name': zone['name'],
             'risk_category': a.risk_category, 'created_at': now(), 'status': 'open', 'acknowledged': False,
             'acknowledged_by': None, 'acknowledged_at': None, 'message': a.message or 'Manually created alert.'}
    ALERTS.insert(0, alert)
    return alert


@app.patch('/api/alerts/{alert_id}/acknowledge')
def acknowledge(alert_id: str, body: AckIn, x_demo_role: Optional[str] = Header(default=None)):
    require_officer(x_demo_role)
    alert = next((a for a in ALERTS if a['id'] == alert_id), None)
    if not alert:
        raise HTTPException(404, 'Alert not found')
    ack = body.status != 'open'
    alert.update(status=body.status, acknowledged=ack,
                 acknowledged_by=body.acknowledged_by if ack else None, acknowledged_at=now() if ack else None)
    return alert


class AgentIn(BaseModel):
    task: Literal['explain_risk', 'early_warning', 'factors', 'checklist', 'summary', 'resource_readiness', 'custom']
    zone_id: str
    question: Optional[str] = Field(default=None, max_length=500)
    risk_category: Optional[str] = None  # accepted for compatibility; the server uses its own zone record
    conditions: Optional[dict] = None


@app.post('/api/agent/generate-checklist')
def generate_checklist(req: AgentIn):
    zone = zone_or_404(req.zone_id)
    if req.task == 'custom' and not req.question:
        raise HTTPException(422, 'A question is required for custom tasks.')
    return agent.generate(req.task, zone, ZONES, req.question)
