import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { DISCLAIMER } from '../data/constants.js';

const WORKFLOW = [
  'Load the Forest Fires dataset (517 records, 12 input attributes plus burned area).',
  'Explore distributions. Burned area is heavily skewed toward zero, so the regression target is log(1 + area).',
  'Prepare features: spatial X and Y, month, FFMC, DMC, DC, ISI, temperature, humidity, wind and rain.',
  'Train a classifier for “burned area greater than zero” and a regressor for log(1 + area).',
  'Evaluate with cross-validation and keep out-of-fold predictions for the actual-versus-predicted chart.',
  'Save models with Joblib and serve them through FastAPI.',
  'Map predicted probabilities to risk categories with fixed thresholds and turn those into alert rules.',
  'Use an LLM only to explain results and draft checklist language.',
];

export default function About() {
  return (
    <>
      <PageHeader title="About the project" subtitle="WildfireGuard AI: AI-powered wildfire risk prediction and early-warning system." />
      <div className="grid-2">
        <Panel title="Introduction">
          <p>WildfireGuard AI is a college Machine Learning project that brings data analysis, model predictions, geographic monitoring, an AI explanation assistant and emergency-preparedness tools into one dashboard.</p>
          <p className="small muted">{DISCLAIMER}</p>
        </Panel>
        <Panel title="Problem statement">
          <p>Fire managers must judge from weather and fuel-moisture indices which areas need attention. Spreading that information across tables makes quick comparison hard. The project explores whether a simple model and a clear interface can support that judgment.</p>
        </Panel>
        <Panel title="Objectives">
          <ul>
            <li>Present environmental and fire-weather conditions clearly.</li>
            <li>Estimate fire-risk categories with a trained classifier.</li>
            <li>Estimate burned area from historical records.</li>
            <li>Raise alerts from deterministic, auditable rules.</li>
            <li>Generate readable explanations and preparedness checklists.</li>
          </ul>
        </Panel>
        <Panel title="Machine learning workflow">
          <ol>{WORKFLOW.map((w) => <li key={w}>{w}</li>)}</ol>
        </Panel>
        <Panel title="Technologies used">
          <ul>
            <li>Frontend: React, React Router, Recharts, React Leaflet, Lucide icons, plain CSS.</li>
            <li>Backend: Python, FastAPI, scikit-learn, Joblib.</li>
            <li>Database design: PostgreSQL (schema in backend/schema.sql).</li>
            <li>AI assistant: Groq API called from the backend only.</li>
          </ul>
        </Panel>
        <Panel title="Dataset source">
          <p>Forest Fires dataset from the UCI Machine Learning Repository: 517 fires recorded in Montesinho Natural Park, north-east Portugal, with weather, FWI-system indices and burned area. Original study: Cortez and Morais (2007), “A Data Mining Approach to Predict Forest Fires using Meteorological Data”.</p>
        </Panel>
        <Panel title="Limitations">
          <ul>
            <li>The dataset contains only fires that occurred. The classifier therefore estimates whether a recorded fire burned any area, not whether a fire will ignite.</li>
            <li>It covers one park and a short period, so results may not transfer elsewhere.</li>
            <li>Published work on this dataset shows weak predictive power for burned area. Report the metrics your own run produces, whatever they are.</li>
            <li>Weather and FWI inputs are entered manually. Zone, alert and resource data are sample data until a database is populated.</li>
            <li>Risk-category thresholds are prototype settings, not validated operational thresholds.</li>
          </ul>
        </Panel>
        <Panel title="Future scope">
          <ul>
            <li>Live weather and satellite feeds, and automatic FWI computation.</li>
            <li>Training on data that includes non-fire days for true ignition-risk modelling.</li>
            <li>Model calibration and validation with forestry experts.</li>
            <li>Real authentication, audit logs and notification integrations.</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
