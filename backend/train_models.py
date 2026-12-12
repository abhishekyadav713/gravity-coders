"""Train the WildfireGuard models from data/forestfires.csv and save them with Joblib.

Usage:  python train_models.py [path/to/forestfires.csv]

Outputs (backend/models/):
  fire_risk.joblib       classifier for  P(area > 0 | a fire was recorded)
  burned_area.joblib     regressor for   log(1 + area_ha)
  metrics.json           5-fold cross-validated metrics + out-of-fold predictions
All reported metrics are cross-validated on this dataset only. Nothing is hard-coded.
"""
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, mean_squared_error, r2_score, roc_auc_score
from sklearn.model_selection import KFold, StratifiedKFold, cross_val_predict

ROOT = Path(__file__).parent
MODELS = ROOT / 'models'
MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
FEATURES = ['X', 'Y', 'month', 'FFMC', 'DMC', 'DC', 'ISI', 'temp', 'RH', 'wind', 'rain']
SEED = 42


def load(path):
    df = pd.read_csv(path)
    df['month'] = df['month'].str.lower().map({m: i + 1 for i, m in enumerate(MONTHS)})
    if df['month'].isna().any():
        raise ValueError('Unrecognised month value in dataset')
    return df


def main():
    csv = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'data' / 'forestfires.csv'
    df = load(csv)
    X = df[FEATURES]
    area = df['area'].to_numpy()
    y_cls = (area > 0).astype(int)
    y_log = np.log1p(area)

    clf = RandomForestClassifier(n_estimators=300, min_samples_leaf=5, class_weight='balanced', random_state=SEED, n_jobs=-1)
    reg = RandomForestRegressor(n_estimators=300, min_samples_leaf=5, random_state=SEED, n_jobs=-1)

    proba = cross_val_predict(clf, X, y_cls, cv=StratifiedKFold(5, shuffle=True, random_state=SEED), method='predict_proba')[:, 1]
    pred_cls = (proba >= 0.5).astype(int)
    log_pred = cross_val_predict(reg, X, y_log, cv=KFold(5, shuffle=True, random_state=SEED))
    ha_pred = np.clip(np.expm1(log_pred), 0, None)

    metrics = {
        'trained_at': datetime.now(timezone.utc).isoformat(),
        'dataset': {'rows': int(len(df)), 'share_area_gt_0': float(y_cls.mean())},
        'classifier': {
            'method': '5-fold stratified cross-validation (out-of-fold)',
            'n': int(len(df)),
            'accuracy': float(accuracy_score(y_cls, pred_cls)),
            'f1': float(f1_score(y_cls, pred_cls)),
            'roc_auc': float(roc_auc_score(y_cls, proba)),
            'majority_class_accuracy': float(max(y_cls.mean(), 1 - y_cls.mean())),
        },
        'regressor': {
            'method': '5-fold cross-validation (out-of-fold)',
            'n': int(len(df)),
            'rmse_log': float(np.sqrt(mean_squared_error(y_log, log_pred))),
            'mae_log': float(mean_absolute_error(y_log, log_pred)),
            'r2_log': float(r2_score(y_log, log_pred)),
            'rmse_ha': float(np.sqrt(mean_squared_error(area, ha_pred))),
            'mae_ha': float(mean_absolute_error(area, ha_pred)),
            'baseline_rmse_log_mean_predictor': float(np.sqrt(np.mean((y_log - y_log.mean()) ** 2))),
        },
        'points': [{'actual_ha': float(a), 'predicted_ha': float(p)} for a, p in zip(area, ha_pred)],
    }

    clf.fit(X, y_cls)
    reg.fit(X, y_log)
    meta = {
        'features': FEATURES,
        'medians': {k: float(v) for k, v in X.median().items()},
        'trained_at': metrics['trained_at'],
        'version': '1.0',
    }
    MODELS.mkdir(exist_ok=True)
    joblib.dump({**meta, 'name': 'RandomForestClassifier (area > 0)', 'model': clf}, MODELS / 'fire_risk.joblib')
    joblib.dump({**meta, 'name': 'RandomForestRegressor (log1p area)', 'model': reg}, MODELS / 'burned_area.joblib')
    (MODELS / 'metrics.json').write_text(json.dumps(metrics))

    print('Saved models to', MODELS)
    print(json.dumps({k: metrics[k] for k in ('dataset', 'classifier', 'regressor')}, indent=2))


if __name__ == '__main__':
    main()
