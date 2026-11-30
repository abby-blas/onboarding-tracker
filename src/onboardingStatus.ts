import type { Task } from './provisioning'

export function readCompletedIds(storageKey: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : []
  } catch {
    return []
  }
}

export function isTaskResolved(completedIds: string[], id: string) {
  return completedIds.includes(id) || completedIds.includes(`skipped:${id}`)
}

export function getTaskStates(tasks: Task[], completedIds: string[]) {
  return tasks.map((task) => {
    const blockers = tasks.filter(
      (prerequisite) =>
        task.dependsOn.includes(prerequisite.id) && !isTaskResolved(completedIds, prerequisite.id),
    )
    const status = isTaskResolved(completedIds, task.id)
      ? 'resolved'
      : blockers.length > 0 ? 'blocked' : 'ready'
    return { task, blockers, status }
  })
}

function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function parseLocalDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setHours(12, 0, 0, 0)
  date.setFullYear(year, month - 1, day)
  return localDateKey(date) === value ? date : null
}

export function provisioningDeadline(startDate: Date) {
  const deadline = new Date(startDate)
  let daysRemaining = 2
  while (daysRemaining > 0) {
    deadline.setDate(deadline.getDate() - 1)
    const weekday = deadline.getDay()
    if (weekday !== 0 && weekday !== 6) daysRemaining--
  }
  return deadline
}

export function deadlineStatus(deadline: Date | null, hasOpenTasks: boolean, today = new Date()) {
  if (!deadline || !hasOpenTasks) return null
  const due = localDateKey(deadline)
  const current = localDateKey(today)
  if (due < current) return 'Overdue'
  if (due === current) return 'Due today'
  return null
}

export function formatCalendarDate(date: Date) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}
