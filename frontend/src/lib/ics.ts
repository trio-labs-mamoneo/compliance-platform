// Exporta los plazos a un fichero .ics para Google Calendar, Outlook o el calendario del móvil, con avisos
// 15 y 3 días antes. Se genera en el navegador: así no hace falta una URL pública con los datos de la empresa.
import type { Obligation } from '../api/types'
import { authorityLabel, isoDay, ownLabel, parseDay } from './format'

const compact = (iso: string) => iso.replaceAll('-', '')
const nextDay = (iso: string) => {
  const d = parseDay(iso)
  return isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
}

/** Escapa el texto libre: sin esto, una nota con saltos de línea podría inventarse campos del fichero. */
const text = (value: string) => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n')

/** El formato no admite líneas de más de 75 bytes: se parten y la continuación empieza por un espacio. */
function fold(line: string): string {
  const parts: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = new TextEncoder().encode(char).length
    if (bytes + size > 74) {
      parts.push(current)
      current = ''
      bytes = 0
    }
    current += char
    bytes += size
  }
  return [...parts, current].join('\r\n ')
}

const alarm = (days: number, title: string) =>
  ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(title)}`, `TRIGGER:-P${days}D`, 'END:VALARM']

function event(o: Obligation, stamp: string): string[] {
  const who = o.custom ? ownLabel(o) : authorityLabel(o.authority)
  return [
    'BEGIN:VEVENT',
    // Identificador fijo: al volver a importar, el calendario actualiza el plazo en vez de duplicarlo.
    `UID:${o.companyId}-${o.ruleCode}-${o.periodKey}@aldia`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(o.dueDate!)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(o.dueDate!))}`,
    `SUMMARY:${text(o.title)}`,
    `DESCRIPTION:${text([who, o.legalRef, o.notes].filter(Boolean).join('\n'))}`,
    ...alarm(15, o.title),
    ...alarm(3, o.title),
    'END:VEVENT',
  ]
}

export function toIcs(obligations: Obligation[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const pending = obligations.filter((o) => o.dueDate && o.status !== 'DONE')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aldia//Plazos//ES', ...pending.flatMap((o) => event(o, stamp)), 'END:VCALENDAR']
  return lines.map(fold).join('\r\n') + '\r\n'
}

export function downloadIcs(obligations: Obligation[]): void {
  const url = URL.createObjectURL(new Blob([toIcs(obligations)], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'plazos-aldia.ics'
  link.click()
  URL.revokeObjectURL(url)
}
