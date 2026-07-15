const getMaxValue = (data, valueKey) => Math.max(...data.map((item) => Number(item[valueKey] || 0)), 1)

const buildLinePath = ({ data, valueKey, width, height, padding }) => {
  const maxValue = getMaxValue(data, valueKey)
  const step = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0
  const points = data.map((item, index) => {
    const x = padding + index * step
    const y = height - padding - (Number(item[valueKey] || 0) / maxValue) * (height - padding * 2)

    return { x, y, item }
  })
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const area = `${line} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`

  return { points, line, area }
}

export const AreaLineChart = ({ data = [], valueKey = 'value', labelKey = 'label', formatValue }) => {
  const width = 760
  const height = 260
  const padding = 28
  const { points, line, area } = buildLinePath({ data, valueKey, width, height, padding })

  if (data.length === 0) {
    return <div className="flex h-64 items-center justify-center text-sm text-text-secondary">Chưa có dữ liệu biểu đồ.</div>
  }

  return (
    <div className="w-full overflow-hidden">
      <svg className="h-72 w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Biểu đồ đường">
        <defs>
          <linearGradient id="revenue-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#004ac6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#004ac6" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((lineIndex) => {
          const y = padding + lineIndex * ((height - padding * 2) / 3)
          return <line key={lineIndex} stroke="#eef2f7" strokeWidth="1" x1={padding} x2={width - padding} y1={y} y2={y} />
        })}
        <path d={area} fill="url(#revenue-area)" />
        <path d={line} fill="none" stroke="#004ac6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />
        {points.map((point) => (
          <g key={point.item[labelKey]}>
            <circle cx={point.x} cy={point.y} fill="#ffffff" r="7" stroke="#004ac6" strokeWidth="4">
              <title>{`${point.item[labelKey]}: ${formatValue ? formatValue(point.item[valueKey]) : point.item[valueKey]}`}</title>
            </circle>
            <text fill="#94a3b8" fontSize="13" fontWeight="700" textAnchor="middle" x={point.x} y={height - 4}>
              {point.item[labelKey]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export const RoundedBarChart = ({ data = [], valueKey = 'value', labelKey = 'label', formatValue, tone = 'primary' }) => {
  const maxValue = getMaxValue(data, valueKey)
  const colors = tone === 'secondary' ? 'bg-secondary/25 hover:bg-secondary/45' : 'bg-primary/20 hover:bg-primary/40'

  return (
    <div className="flex h-64 items-end justify-between gap-3">
      {data.map((item) => {
        const value = Number(item[valueKey] || 0)
        return (
          <div key={`${item[labelKey]}-${value}`} className="flex h-full flex-1 flex-col items-center justify-end gap-3">
            <div
              className={`w-full rounded-t-2xl transition-colors ${colors}`}
              title={`${item[labelKey]}: ${formatValue ? formatValue(value) : value}`}
              style={{ height: `${Math.max((value / maxValue) * 100, value > 0 ? 10 : 3)}%` }}
            />
            <span className="text-xs font-bold text-text-muted">{item[labelKey]}</span>
          </div>
        )
      })}
    </div>
  )
}

export const DonutChart = ({ data = [], total = 0, label }) => {
  const colors = ['#004ac6', '#006b5f', '#f59e0b', '#ef4444']
  const circumference = 50
  const segments = data.reduce(
    (state, item, index) => {
      const percent = total ? (Number(item.count || 0) / total) * 100 : 0
      const length = (percent / 100) * circumference
      const segment = {
        item,
        color: colors[index % colors.length],
        dash: `${length} ${circumference}`,
        offset: state.offset,
      }

      return {
        offset: state.offset - length,
        segments: [...state.segments, segment],
      }
    },
    { offset: 25, segments: [] },
  ).segments

  return (
    <div className="flex items-center gap-5">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 42 42" role="img" aria-label="Biểu đồ tròn">
        <circle cx="21" cy="21" fill="transparent" r="15.915" stroke="#eef2f7" strokeWidth="6" />
        {segments.map((segment) => (
          <circle
            key={segment.item.status || segment.item.label}
            cx="21"
            cy="21"
            fill="transparent"
            r="15.915"
            stroke={segment.color}
            strokeDasharray={segment.dash}
            strokeDashoffset={segment.offset}
            strokeLinecap="round"
            strokeWidth="6"
          />
        ))}
      </svg>
      <div>
        <p className="text-sm text-text-secondary">{label}</p>
        <p className="text-3xl font-bold text-text-primary">{total}</p>
      </div>
    </div>
  )
}

export const HorizontalMetricList = ({ data = [], valueKey = 'value', labelKey = 'label', formatValue }) => {
  const maxValue = getMaxValue(data, valueKey)

  return (
    <div className="space-y-4">
      {data.map((item) => {
        const value = Number(item[valueKey] || 0)
        return (
          <div key={item[labelKey]}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-bold text-text-primary">{item[labelKey]}</span>
              <span className="font-bold text-primary">{formatValue ? formatValue(value) : value}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-surface-container">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max((value / maxValue) * 100, value > 0 ? 8 : 0)}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
