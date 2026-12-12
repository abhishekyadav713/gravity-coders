import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { Panel } from '../components/Panel.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { CHECKLIST_ITEMS } from '../data/demoData.js';

export default function Checklist() {
  const [done, setDone] = useLocalStorage('wfg.checklist.v1', {});
  const total = CHECKLIST_ITEMS.length;
  const count = CHECKLIST_ITEMS.filter((i) => done[i.id]).length;
  const groups = [...new Set(CHECKLIST_ITEMS.map((i) => i.group))];
  const toggle = (id) => setDone((d) => ({ ...d, [id]: !d[id] }));

  return (
    <>
      <PageHeader title="Emergency response checklist" subtitle="Readiness tasks to review when risk is elevated.">
        <button className="btn ghost" onClick={() => setDone({})}><RotateCcw size={16} /> Reset</button>
      </PageHeader>
      <div className="note note-info" role="status">
        <p className="small">Progress is saved in this browser only. Connect it to the response_checklists table to share it between users. For a checklist tailored to a zone, use the <Link to="/agent">AI agent</Link>.</p>
      </div>

      <Panel>
        <div className="progress-head"><strong>{count} of {total} completed</strong><span className="muted small">{Math.round((count / total) * 100)}%</span></div>
        <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} aria-label="Checklist progress"><i style={{ width: `${(count / total) * 100}%` }} /></div>
      </Panel>

      {groups.map((g) => (
        <Panel key={g} title={g}>
          <ul className="tasks">
            {CHECKLIST_ITEMS.filter((i) => i.group === g).map((i) => (
              <li key={i.id}>
                <label className={done[i.id] ? 'done' : ''}>
                  <input type="checkbox" checked={!!done[i.id]} onChange={() => toggle(i.id)} />
                  <span><strong>{i.title}</strong><span className="muted small">{i.detail}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </>
  );
}
