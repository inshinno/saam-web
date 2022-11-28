const secondsToTime = (seconds: number): string => {
  if (Number.isNaN(seconds)) return 'N/A'

  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return [
    h,
    m > 9 ? m : ((h !== 0) ? `0${m}` : m.toString()),
    s > 9 ? s : `0${s}`
  ].filter(Boolean).join(':')
}

type UnitName = Exclude<Intl.NumberFormatOptions['unit'], undefined>
export type ValueFormatter = (value: number, unitName?: UnitName) => string

const sizeFormatterWithUnits = (
  unitNames: UnitName[], unitSymbols: string[]
) => (
  size: number, format?: ValueFormatter
): string => {
  if (Number.isNaN(size)) return 'N/A'

  const i = (
    size === 0
      ? 0
      : Math.max(0, Math.min(unitNames.length - 1,
        Math.floor(Math.log(size) / Math.log(1000))
      ))
  )

  if (format == null) {
    return `${(size / Math.pow(1000, i)).toFixed(2)} ${unitSymbols[i]}`
  } else {
    return format((size / Math.pow(1000, i)), unitNames[i])
  }
}

const humanFileSize = sizeFormatterWithUnits(
  ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'],
  ['B', 'kB', 'MB', 'GB', 'TB']
)

const humanBitrate = sizeFormatterWithUnits(
  [
    'bit-per-second',
    'kilobit-per-second',
    'megabit-per-second',
    'gigabit-per-second',
    'terabit-per-second'
  ],
  ['bps', 'kbps', 'Mbps', 'Gbps', 'Tbps']
)

const hashCode = (s: string): number => {
  let h = 0; const l = s.length; let i = 0
  if (l > 0) {
    while (i < l) { h = (h << 5) - h + s.charCodeAt(i++) | 0 }
  }
  return h
}

export { secondsToTime, humanFileSize, humanBitrate, hashCode }
