import React from 'react';
import type { LabCase } from '../../features/labCatalog/cases';

interface TrialResult {
  value: number | null;
  status: 'within' | 'outside' | 'incomplete' | 'invalid';
}

interface TrialChartProps {
  labCase: LabCase;
  results: TrialResult[];
}

export const TrialChart: React.FC<TrialChartProps> = ({ labCase, results }) => {
  // Extract target and numerical values
  const target = Number(labCase.target);
  const tolVal =
    labCase.toleranceKind === 'percent'
      ? Math.abs(target * (Number(labCase.tolerance) / 100))
      : Number(labCase.tolerance);

  const upperLimit = target + tolVal;
  const lowerLimit = target - tolVal;

  // Filter valid numeric trial values to calculate Y domain
  const numericValues = results
    .map((r) => r.value)
    .filter((v): v is number => v !== null && !isNaN(v) && isFinite(v));

  // If no numbers exist at all
  const allY = [target, upperLimit, lowerLimit, ...numericValues];
  let minY = Math.min(...allY);
  let maxY = Math.max(...allY);

  if (minY === maxY) {
    minY -= 1;
    maxY += 1;
  }

  // Add 15% padding above and below
  const span = maxY - minY || 1;
  const paddedMin = minY - span * 0.15;
  const paddedMax = maxY + span * 0.15;

  // SVG dimensions
  const width = 560;
  const height = 220;
  const padLeft = 65;
  const padRight = 30;
  const padTop = 25;
  const padBottom = 35;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const scaleY = (val: number) => {
    return padTop + plotH - ((val - paddedMin) / (paddedMax - paddedMin)) * plotH;
  };

  const scaleX = (trialIndex: number) => {
    // 3 trials at 25%, 50%, 75% across the width
    return padLeft + (trialIndex + 1) * (plotW / (results.length + 1));
  };

  const targetY = scaleY(target);
  const upperY = scaleY(upperLimit);
  const lowerY = scaleY(lowerLimit);

  return (
    <div className="scientific-chart-card">
      <div className="scientific-chart-head">
        <div className="scientific-chart-title">
          Trial Measurements vs Target Reference ({labCase.unit === 'dimensionless' ? 'unitless' : labCase.unit})
        </div>
        <div className="scientific-chart-legend">
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: '#345b45' }} />
            <span>Target ({labCase.target})</span>
          </div>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(52, 91, 69, 0.15)', border: '1px dashed #345b45' }} />
            <span>Tolerance band (±{labCase.tolerance}{labCase.toleranceKind === 'percent' ? '%' : ''})</span>
          </div>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: '#23382d', borderRadius: '50%' }} />
            <span>Within ref</span>
          </div>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: '#a33d37', borderRadius: '2px' }} />
            <span>Discrepancy</span>
          </div>
          <div className="legend-item">
            <span className="legend-swatch" style={{ background: '#925b22', border: '1px dashed #925b22' }} />
            <span>Missing / Incomplete</span>
          </div>
        </div>
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', maxWidth: '640px', height: 'auto', display: 'block' }}
          aria-label="Trial measurements scatter chart"
        >
          {/* Background grid */}
          <rect x={padLeft} y={padTop} width={plotW} height={plotH} fill="var(--paper)" rx={4} />

          {/* Tolerance band */}
          {upperY < lowerY && (
            <rect
              x={padLeft}
              y={upperY}
              width={plotW}
              height={lowerY - upperY}
              fill="rgba(52, 91, 69, 0.12)"
              stroke="rgba(52, 91, 69, 0.3)"
              strokeDasharray="3 3"
            />
          )}

          {/* Target Reference Line */}
          <line
            x1={padLeft}
            y1={targetY}
            x2={padLeft + plotW}
            y2={targetY}
            stroke="var(--green)"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />

          {/* Y Axis ticks & labels */}
          <line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotH} stroke="var(--line)" />
          <text
            x={padLeft - 8}
            y={upperY + 3}
            textAnchor="end"
            fontSize="10"
            fill="var(--muted)"
            fontFamily="var(--mono)"
          >
            +{labCase.tolerance}
          </text>
          <text
            x={padLeft - 8}
            y={targetY + 4}
            textAnchor="end"
            fontSize="11"
            fontWeight="bold"
            fill="var(--ink)"
            fontFamily="var(--mono)"
          >
            {target.toFixed(1)}
          </text>
          <text
            x={padLeft - 8}
            y={lowerY + 3}
            textAnchor="end"
            fontSize="10"
            fill="var(--muted)"
            fontFamily="var(--mono)"
          >
            -{labCase.tolerance}
          </text>

          {/* Connect valid points with subtle line */}
          {results.length > 1 && (
            <path
              d={results
                .map((r, i) => {
                  if (r.value === null) return null;
                  return `${i === 0 ? 'M' : 'L'} ${scaleX(i)} ${scaleY(r.value)}`;
                })
                .filter(Boolean)
                .join(' ')}
              fill="none"
              stroke="var(--line)"
              strokeWidth="1"
            />
          )}

          {/* Data Points */}
          {results.map((r, i) => {
            const cx = scaleX(i);
            const val = r.value;
            const isMissing = val === null;
            const cy = isMissing ? padTop + plotH - 15 : scaleY(val);

            return (
              <g key={i}>
                {/* Vertical guideline */}
                <line
                  x1={cx}
                  y1={padTop}
                  x2={cx}
                  y2={padTop + plotH}
                  stroke="var(--line)"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />

                {/* Point */}
                {isMissing ? (
                  // Missing measurement: clearly marked as missing (dashed circle)
                  <g>
                    <circle cx={cx} cy={cy} r="6" fill="var(--paper)" stroke="#925b22" strokeWidth="1.5" strokeDasharray="2 2" />
                    <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="#925b22" fontWeight="600">
                      Missing
                    </text>
                  </g>
                ) : r.status === 'within' ? (
                  // Within tolerance
                  <g>
                    <circle cx={cx} cy={cy} r="6" fill="#345b45" stroke="#fff" strokeWidth="1.5" />
                    <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="#23382d" fontWeight="600" fontFamily="var(--mono)">
                      {Number(val.toPrecision(5))}
                    </text>
                  </g>
                ) : (
                  // Discrepancy (outside tolerance)
                  <g>
                    <rect x={cx - 6} y={cy - 6} width="12" height="12" fill="#a33d37" stroke="#fff" strokeWidth="1.5" rx="2" />
                    <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fill="#a33d37" fontWeight="600" fontFamily="var(--mono)">
                      {Number(val.toPrecision(5))}
                    </text>
                  </g>
                )}

                {/* X Axis Label */}
                <text
                  x={cx}
                  y={padTop + plotH + 20}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--ink)"
                  fontWeight="500"
                >
                  Trial {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
