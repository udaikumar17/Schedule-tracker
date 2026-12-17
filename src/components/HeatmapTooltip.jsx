export default function HeatmapTooltip({ cell, position }) {
  if (!cell || !position) return null;

  const style = {
    left: `${Math.min(Math.max(position.x, 120), window.innerWidth - 130)}px`,
    top: `${Math.max(position.y - 12, 16)}px`,
    transform: position.y < 170 ? 'translate(-50%, 16px)' : 'translate(-50%, -100%)',
  };

  return (
    <div className="heatmap-tooltip" style={style} role="tooltip">
      <div className="heatmap-tooltip-date">{cell.formattedDate}</div>
      {!cell.hasSchedule ? (
        <div style={{ color: 'var(--text-muted)' }}>No schedule created</div>
      ) : (
        <div className="heatmap-tooltip-rows">
          <span>Total tasks</span>
          <span className="heatmap-tooltip-val">{cell.total}</span>
          <span>Completed</span>
          <span className="heatmap-tooltip-val" style={{ color: 'var(--status-green)' }}>
            {cell.completed}
          </span>
          <span>Missed</span>
          <span className="heatmap-tooltip-val" style={{ color: 'var(--status-red)' }}>
            {cell.missed}
          </span>
          <span>Pending</span>
          <span className="heatmap-tooltip-val">{cell.pending}</span>
          <span>Completion</span>
          <span className="heatmap-tooltip-val">{cell.completionPercentage}%</span>
        </div>
      )}
    </div>
  );
}
