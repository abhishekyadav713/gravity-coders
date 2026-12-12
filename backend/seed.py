"""Sample zones and alerts used until PostgreSQL is populated. Responses are labelled data_source='seed'."""
from datetime import datetime, timedelta, timezone


def _ago(minutes):
    return (datetime.now(timezone.utc) - timedelta(minutes=minutes)).isoformat()


def _z(id, name, x, y, lat, lng, risk, alert, t, rh, w, rain, mins):
    return {'id': id, 'name': name, 'x': x, 'y': y, 'lat': lat, 'lng': lng, 'risk': risk, 'alert_status': alert,
            'weather': {'temp': t, 'rh': rh, 'wind': w, 'rain': rain}, 'updated_at': _ago(mins)}


ZONES = [
    _z('Z01', 'Northern Ridge', 3, 8, 41.94, -6.82, 'high', 'warning', 29.4, 28, 5.8, 0, 12),
    _z('Z02', 'Rio Sabor Valley', 6, 5, 41.88, -6.70, 'low', 'none', 17.2, 71, 2.1, 0.8, 9),
    _z('Z03', 'Village Edge', 4, 9, 41.97, -6.75, 'moderate', 'none', 23.1, 44, 3.4, 0, 15),
    _z('Z04', 'Eastern Pine Plantation', 8, 6, 41.90, -6.62, 'very_high', 'warning', 32.6, 19, 7.9, 0, 6),
    _z('Z05', 'Central Plateau', 5, 5, 41.83, -6.76, 'moderate', 'advisory', 25.8, 38, 4.2, 0, 11),
    _z('Z06', 'Southern Scrubland', 4, 3, 41.74, -6.78, 'very_high', 'warning', 31.9, 21, 6.7, 0, 8),
    _z('Z07', 'Western Oak Woodland', 2, 5, 41.84, -6.90, 'low', 'none', 16.5, 78, 1.6, 1.2, 20),
    _z('Z08', 'Reservoir Margin', 6, 3, 41.78, -6.66, 'low', 'none', 18.9, 66, 2.8, 0, 17),
    _z('Z09', 'Grazing Uplands', 3, 2, 41.70, -6.88, 'high', 'warning', 28.7, 27, 5.1, 0, 14),
    _z('Z10', 'Border Highlands', 7, 9, 41.98, -6.64, 'moderate', 'none', 22.4, 47, 3.9, 0, 25),
]


def _a(n, zone_id, name, risk, mins, status, by=None):
    ack = status != 'open'
    return {'id': f'ALR-{n}', 'zone_id': zone_id, 'zone_name': name, 'risk_category': risk, 'created_at': _ago(mins),
            'status': status, 'acknowledged': ack, 'acknowledged_by': by, 'acknowledged_at': _ago(mins - 15) if ack else None,
            'message': 'Seeded sample alert.'}


def make_alerts():
    return [
        _a(1006, 'Z04', 'Eastern Pine Plantation', 'very_high', 32, 'open'),
        _a(1005, 'Z06', 'Southern Scrubland', 'very_high', 58, 'open'),
        _a(1004, 'Z01', 'Northern Ridge', 'high', 140, 'acknowledged', 'demo.officer'),
        _a(1003, 'Z09', 'Grazing Uplands', 'high', 210, 'open'),
        _a(1002, 'Z05', 'Central Plateau', 'moderate', 400, 'open'),
        _a(1001, 'Z02', 'Rio Sabor Valley', 'low', 1300, 'resolved', 'demo.officer'),
    ]
