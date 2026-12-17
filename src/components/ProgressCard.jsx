export default function ProgressCard({ label, value, subtitle, icon: Icon, tone = 'blue' }) {
  return (
    <div className="progress-card">
      <div className="progress-card-top">
        <span className="progress-card-label">{label}</span>
        {Icon && (
          <div className={`progress-card-icon ${tone}`} aria-hidden="true">
            <Icon size={17} />
          </div>
        )}
      </div>
      <div className="progress-card-value">{value}</div>
      {subtitle && <div className="progress-card-sub">{subtitle}</div>}
    </div>
  );
}
