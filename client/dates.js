const zone = 'Asia/Kolkata'
export const dayKey = (value = Date.now()) => new Date(value).toLocaleDateString('sv-SE', { timeZone: zone })
export const format = (value, options) => new Intl.DateTimeFormat('en-US', {
  timeZone: zone, ...options
}).format(new Date(value))

export const clock = value => format(value, { hour: 'numeric', minute: '2-digit', hour12: true })
export const shortDate = value => format(value, { month: 'short', day: 'numeric' })
export const longDate = value => format(value, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
export const addDays = (day, n) => dayKey(Date.parse(day) + n * 86400000)

export function relativeDay(value) {
  if (dayKey(value) === dayKey()) return 'Today'
  if (dayKey(value) === addDays(dayKey(), 1)) return 'Tomorrow'
  return shortDate(value)
}
