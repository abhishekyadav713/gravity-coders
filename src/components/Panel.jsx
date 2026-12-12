export function Panel({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <header className="panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function StatCard({ label, value, color, icon: Icon, hint }) {
  return (
    <div className="stat" style={color ? { '--rail': color } : undefined}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {Icon && <Icon size={16} aria-hidden="true" />}
      </div>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}
