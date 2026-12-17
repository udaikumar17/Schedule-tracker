import { useState } from 'react';
import { formatShortDate, getTodayIST } from '../utils/dateHelpers.js';
import { buildHeatmapCells } from '../utils/heatmapHelpers.js';
import HeatmapTooltip from './HeatmapTooltip.jsx';

const LEGEND_LEVELS = [
  { level: 'level-none', label: 'No schedule' },
  { level: 'level-0', label: '0%' },
  { level: 'level-1', label: '1-25%' },
  { level: 'level-2', label: '26-50%' },
  { level: 'level-3', label: '51-75%' },
  { level: 'level-4', label: '76-99%' },
  { level: 'level-5', label: '100%' },
];

export default function ContributionHeatmap({ schedules = [], tasks = [], days = 30 }) {
  const todayStr = getTodayIST();
  const cells = buildHeatmapCells(schedules, tasks, days, todayStr);
  const [hovered, setHovered] = useState({ cell: null, position: null });

  const startLabel = cells.length ? formatShortDate(cells[0].date) : '';
  const endLabel = cells.length ? formatShortDate(cells[cells.length - 1].date) : '';

  const scheduledDays = cells.filter((c) => c.hasSchedule && c.total > 0).length;
  const perfectDays = cells.filter((c) => c.hasSchedule && c.total > 0 && c.completionPercentage === 100).length;

  function showTooltip(cell, event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setHovered({
      cell,
      position: {
        x: rect.left + rect.width / 2,
        y: rect.top,
      },
    });
  }

  function hideTooltip() {
    setHovered({ cell: null, position: null });
  }

  return (
    <section className="heatmap-card" aria-label="30-Day Contribution Heatmap">
      <div className="section-header">
        <div>
          <h2 className="section-title">30-Day Consistency Heatmap</h2>
          <p className="section-subtitle">
            {scheduledDays} scheduled {scheduledDays === 1 ? 'day' : 'days'} · {perfectDays} at 100% completion
          </p>
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {startLabel} – {endLabel}
        </span>
      </div>

      <div className="heatmap-wrapper">
        <div className="heatmap-grid" role="grid" aria-label="Last 30 calendar days completion grid">
          {cells.map((cell) => {
            const isToday = cell.date === todayStr;
            return (
              <button
                key={cell.date}
                type="button"
                className={`heatmap-cell ${
                  cell.level === 'none' ? 'level-none' : cell.level
                } ${isToday ? 'is-today' : ''}`}
                onMouseEnter={(e) => showTooltip(cell, e)}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltip(cell, e)}
                onBlur={hideTooltip}
                aria-label={`${cell.formattedDate}: ${
                  cell.hasSchedule
                    ? `${cell.completed} of ${cell.total} completed (${cell.completionPercentage}%)`
                    : 'No schedule'
                }`}
              />
            );
          })}
        </div>

        <div className="heatmap-footer">
          <span>Each cell represents one calendar day in Asia/Kolkata (IST)</span>
          <div className="heatmap-legend" aria-label="Heatmap intensity legend">
            <span>Less</span>
            {LEGEND_LEVELS.map((item) => (
              <span
                key={item.level}
                className={`legend-swatch ${item.level}`}
                title={item.label}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      <HeatmapTooltip cell={hovered.cell} position={hovered.position} />
    </section>
  );
}
