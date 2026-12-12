import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="state" role="status">
      <Loader2 className="spin" size={22} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, text, icon: Icon = Inbox }) {
  return (
    <div className="state">
      <Icon size={26} aria-hidden="true" />
      <strong>{title}</strong>
      {text && <p className="muted small">{text}</p>}
    </div>
  );
}

export function ErrorNote({ message, children }) {
  return (
    <div className="note note-error" role="alert">
      <AlertTriangle size={18} aria-hidden="true" />
      <div>
        <strong>{message}</strong>
        {children && <p className="small">{children}</p>}
      </div>
    </div>
  );
}
