import { ReferenceLine } from 'recharts'

export default function GapLines({ data, metric, color = 'currentColor' }) {
  const lines = []
  let previousIndex = -1

  // Connect only recorded endpoints. Leave the missing dates empty for tooltips.
  for (const [index, day] of data.entries()) {
    if (!Number.isFinite(day[metric])) continue

    if (previousIndex >= 0 && index > previousIndex + 1) {
      const previous = data[previousIndex]
      lines.push(
        <ReferenceLine
          key={day.date}
          segment={[{ x: previous.date, y: previous[metric] }, { x: day.date, y: day[metric] }]}
          stroke={color}
          strokeWidth={2}
          strokeDasharray="4 4"
          strokeOpacity={0.8}
        />
      )
    }
    previousIndex = index
  }

  return lines
}
