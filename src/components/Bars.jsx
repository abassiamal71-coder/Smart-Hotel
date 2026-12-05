import {fmt,toNum} from '../utils/chartData';

export default function Bars({ data = [], unit = '', onPick, style, barMaxHeight = 150 }) {
  const rows = Array.isArray(data) ? data.filter((item) => Array.isArray(item)) : [];

  if (!rows.length) {
    return <div style={{ opacity: 0.7, padding: '12px 0' }}>No data to display.</div>;
  }

  const numbers = rows.map(([, value]) => toNum(value));
  const max = Math.max(0, ...numbers.map((n) => (n === null ? 0 : n))) || 1;

  return (
    <div className="bars lab" style={style}>
      {rows.map(([label, value], index) => {
        const number = numbers[index];
        const height = number === null || number < 0 ? 0 : (number / max) * barMaxHeight;

        return (
          <div
            key={`${label}-${index}`}
            className="bc"
            title={number === null ? `${label}: no reading` : `${label}: ${fmt(number)}${unit}`}
            onClick={() => onPick?.(label, index)}
          >
            <small
              style={{
                fontSize: '11px',
                lineHeight: 1,
                marginBottom: '4px',
                opacity: 0.85,
                whiteSpace: 'nowrap'
              }}
            >
              {number === null ? '–' : fmt(number)}
            </small>
            <i
              style={{
                height: `${height}px`,
                minHeight: number !== null && number > 0 ? '3px' : '0'
              }}
            />
            <span>{label}</span>
          </div>
        );
      })}
    </div>
  );
}