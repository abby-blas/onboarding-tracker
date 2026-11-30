import { useEffect, useState } from 'react'

import { adminTasks } from './adminTasks'
import { attorneyTasks } from './attorneyTasks'
import { cfoTasks } from './cfoTasks'
import { intakeTasks } from './intakeTasks'
import { marketingTasks } from './marketingTasks'
import {
  deadlineStatus,
  formatCalendarDate,
  getTaskStates,
  isTaskResolved,
  parseLocalDate,
  provisioningDeadline,
  readCompletedIds,
} from './onboardingStatus'
import { paralegalTasks } from './paralegalTasks'
import type { Task } from './provisioning'

const officeStaffTasks: Task[] = [
  {
    id: 'account',
    title: 'Create Microsoft 365 account',
    dependsOn: [],
  },
  {
    id: 'mailbox',
    title: 'Configure mailbox',
    dependsOn: ['account'],
  },
  {
    id: 'laptop',
    title: 'Set up laptop',
    dependsOn: ['account'],
  },
  {
    id: 'welcome-email',
    title: 'Send welcome email',
    dependsOn: ['mailbox', 'laptop'],
  },
]

const roleTemplates = {
  'office-staff': {
    label: 'Office Staff',
    tasks: officeStaffTasks,
    storageKey: 'onboarding-completed-ids', // Keep existing Office Staff progress.
    runbook: null,
  },
  attorney: {
    label: 'Attorney',
    tasks: attorneyTasks,
    storageKey: 'onboarding-completed-ids-attorney',
    runbook: {
      reference: 'ZLG-ONB-RB-003 · November 2026 draft',
      orientation: 'ZLG-ONB-OR-003',
    },
  },
  paralegal: {
    label: 'Paralegal',
    tasks: paralegalTasks,
    storageKey: 'onboarding-completed-ids-paralegal',
    runbook: {
      reference: 'ZLG-ONB-RB-001 · November 2026',
      orientation: 'ZLG-ONB-OR-001',
    },
  },
  intake: {
    label: 'Intake',
    tasks: intakeTasks,
    storageKey: 'onboarding-completed-ids-intake',
    runbook: {
      reference: 'ZLG-ONB-RB-005 · November 2026',
      orientation: 'ZLG-ONB-OR-005',
    },
  },
  cfo: {
    label: 'CFO',
    tasks: cfoTasks,
    storageKey: 'onboarding-completed-ids-cfo',
    runbook: {
      reference: 'ZLG-ONB-RB-004 · November 2026',
      orientation: 'ZLG-ONB-OR-004',
    },
  },
  marketing: {
    label: 'Marketing',
    tasks: marketingTasks,
    storageKey: 'onboarding-completed-ids-marketing',
    runbook: {
      reference: 'ZLG-ONB-RB-002 · November 2026',
      orientation: 'ZLG-ONB-OR-002',
    },
  },
  admin: {
    label: 'Admin',
    tasks: adminTasks,
    storageKey: 'onboarding-completed-ids-admin',
    runbook: {
      reference: 'ZLG-ONB-RB-006 · November 2026',
      orientation: 'ZLG-ONB-OR-006',
    },
  },
}

type Role = keyof typeof roleTemplates
type SelectableRole = Exclude<Role, 'office-staff'>
const roles: SelectableRole[] = ['attorney', 'paralegal', 'intake', 'cfo', 'marketing', 'admin']

type Onboarding = {
  id: string
  name: string
  role: Role
  initialRole?: Role
  startDate: string
  office: string
  manager: string
  technician: string
  ticketSubmitted: boolean
}

type OnboardingState = {
  records: Onboarding[]
  activeId: string
}

const onboardingStorageKey = 'onboarding-employees'

function createSampleHires(today: Date): Onboarding[] {
  function dateAfter(days: number) {
    const date = new Date(today)
    date.setDate(date.getDate() + days)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
  }

  const details = { office: 'Austin', manager: '', ticketSubmitted: false }
  return [
    { ...details, id: 'demo-morgan-lee', name: 'Morgan Lee (sample)', role: 'attorney', startDate: dateAfter(10), technician: 'Avery Brooks' },
    { ...details, id: 'demo-jamie-chen', name: 'Jamie Chen (sample)', role: 'intake', startDate: dateAfter(-7), technician: 'Jordan Patel' },
    { ...details, id: 'demo-riley-morgan', name: 'Riley Morgan (sample)', role: 'marketing', startDate: '', technician: '' },
  ]
}

function loadOnboardings(): OnboardingState {
  const empty = { records: [], activeId: '' }
  try {
    const saved = localStorage.getItem(onboardingStorageKey)
    if (!saved) return empty

    const { records, activeId } = JSON.parse(saved) as OnboardingState
    if (!Array.isArray(records)) return empty

    return {
      records,
      activeId: records.some(({ id }) => id === activeId) ? activeId : '',
    }
  } catch {
    return empty
  }
}

function RoleOptions() {
  return roles.map((role) => (
    <option key={role} value={role}>{roleTemplates[role].label}</option>
  ))
}

const taskFilters = [
  { value: 'all', label: 'All', empty: 'There are no tasks in this checklist.' },
  { value: 'ready', label: 'Ready', empty: 'No tasks are ready to work on.' },
  { value: 'blocked', label: 'Blocked', empty: 'No tasks are waiting on prerequisites.' },
  { value: 'resolved', label: 'Resolved', empty: 'No tasks are completed or marked not applicable.' },
] as const

function progressStorageKey(role: Role, employee?: Onboarding) {
  const roleSuffix = employee?.initialRole && employee.initialRole !== role ? `:${role}` : ''
  return employee
    ? `onboarding-employee-progress:${employee.id}${roleSuffix}`
    : roleTemplates[role].storageKey
}

function Dashboard({ records, onOpen }: { records: Onboarding[]; onOpen: (id: string) => void }) {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const hires = records
    .map((employee) => ({ employee, start: parseLocalDate(employee.startDate) }))
    .sort((a, b) => (a.start?.getTime() ?? Infinity) - (b.start?.getTime() ?? Infinity))

  if (hires.length === 0) {
    return <p className="checklist">No hires yet. Select New onboarding to add a hire or Load sample hires to try the dashboard.</p>
  }

  return (
    <div className="dashboard-table" role="region" aria-label="Onboarding hires" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">Hire</th>
            <th scope="col">Role</th>
            <th scope="col">Start date</th>
            <th scope="col">Technician</th>
            <th scope="col">Provisioning deadline</th>
            <th scope="col">Checklist progress</th>
            <th scope="col">Blocked</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {hires.map(({ employee, start }) => {
            const { label, tasks } = roleTemplates[employee.role]
            const states = getTaskStates(tasks, readCompletedIds(progressStorageKey(employee.role, employee)))
            const resolved = states.filter(({ status }) => status === 'resolved').length
            const blocked = states.filter(({ status }) => status === 'blocked').length
            const deadline = start ? provisioningDeadline(start) : null
            const status = deadlineStatus(deadline, resolved < tasks.length, today)

            return (
              <tr key={employee.id}>
                <th scope="row">{employee.name}</th>
                <td>{label}</td>
                <td>{start ? formatCalendarDate(start) : 'No start date'}</td>
                <td>{employee.technician?.trim() || 'Unassigned'}</td>
                <td>
                  {deadline ? formatCalendarDate(deadline) : 'No deadline'}
                  {status && <span className="deadline-status" data-overdue={status === 'Overdue'}>{status}</span>}
                </td>
                <td>
                  <span>{resolved} of {tasks.length} resolved</span>
                  <progress aria-label={`Checklist progress for ${employee.name}`} value={resolved} max={tasks.length} />
                </td>
                <td>{blocked}</td>
                <td>
                  <button type="button" aria-label={`Open checklist for ${employee.name}`} onClick={() => onOpen(employee.id)}>
                    Open checklist
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Checklist({ role, employee }: { role: Role; employee?: Onboarding }) {
  const { label, tasks, runbook } = roleTemplates[role]
  const storageKey = progressStorageKey(role, employee)
  const startDate = parseLocalDate(employee?.startDate)
  const deadline = startDate ? provisioningDeadline(startDate) : null
  const [filter, setFilter] = useState<(typeof taskFilters)[number]>(taskFilters[0])
  const [completedIds, setCompletedIds] = useState(() => readCompletedIds(storageKey))

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(completedIds))
  }, [storageKey, completedIds])

  const sections = [...new Set(tasks.map((task) => task.section))]
  const isResolved = (id: string) => isTaskResolved(completedIds, id)
  const taskStates = getTaskStates(tasks, completedIds)
  const resolvedCount = taskStates.filter(({ status }) => status === 'resolved').length
  const visibleTasks = taskStates.filter(({ status }) => filter.value === 'all' || status === filter.value)

  function undoTask(taskId: string) {
    const reopenedIds = new Set([taskId])
    for (let previousSize = 0; reopenedIds.size !== previousSize;) {
      previousSize = reopenedIds.size
      for (const task of tasks) {
        if (task.dependsOn.some((id) => reopenedIds.has(id))) {
          reopenedIds.add(task.id)
        }
      }
    }

    const resolvedDependents = [...reopenedIds].filter((id) => id !== taskId && isResolved(id))
    if (resolvedDependents.length > 0) {
      const count = resolvedDependents.length
      if (!window.confirm(`Undoing this task will also reopen ${count} resolved dependent ${count === 1 ? 'task' : 'tasks'}. Continue?`)) {
        return
      }
    }

    setCompletedIds((current) =>
      current.filter((id) => !reopenedIds.has(id.startsWith('skipped:') ? id.slice(8) : id)),
    )
  }

  return (
    <>
      <section className="progress-card" aria-labelledby="progress-title">
        <div className="progress-heading">
          <h2 id="progress-title">Checklist progress</h2>
          <span>{resolvedCount} of {tasks.length} resolved</span>
        </div>
        <div className="progress-controls">
          <progress aria-labelledby="progress-title" value={resolvedCount} max={tasks.length} />
          <div className="task-filters" role="group" aria-label="Ready to work filters">
            {taskFilters.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter.value === option.value}
                onClick={() => setFilter(option)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {runbook && (
        <section className="runbook">
          <h2>{label} IT Provisioning</h2>
          <p>{runbook.reference}</p>
          <p>{deadline ? `Target completion: ${formatCalendarDate(deadline)}` : 'Target completion: Add a start date to calculate the deadline.'}</p>
          <p>IT completes this checklist before handover. Employee orientation is covered separately in {runbook.orientation}.</p>
          {role === 'paralegal' && (
            <p>Submit all four court e-filing registrations as soon as Microsoft 365 is licensed. Activation can take 24–48 hours.</p>
          )}
          <p className="handover-status" role="status">
            {isResolved('manager-signoff')
              ? 'Ready for laptop handover and orientation.'
              : 'Handover pending verification and sign-off.'}
          </p>
        </section>
      )}

      {visibleTasks.length === 0 && <p className="checklist empty-checklist" role="status">{filter.empty}</p>}

      {sections.map((section, index) => {
        const sectionTasks = tasks.filter((task) => task.section === section)
        const visibleSectionTasks = visibleTasks.filter(({ task }) => task.section === section)
        return (
          <details
            className="checklist"
            key={section ?? 'office-staff'}
            hidden={visibleSectionTasks.length === 0}
            open={filter.value !== 'all' || index === 0}
          >
            <summary>
              <span>{section ?? 'Office Staff checklist'}</span>
              <span className="section-count">
                {sectionTasks.filter(({ id }) => isResolved(id)).length}/{sectionTasks.length}
              </span>
            </summary>
            <ul className="task-list">
              {visibleSectionTasks.map(({ task, blockers, status }) => {
                const skippedId = `skipped:${task.id}`
                const isSkipped = completedIds.includes(skippedId)
                const isComplete = completedIds.includes(task.id)
                const disabled = status !== 'ready'

                return (
                  <li className="task-card" key={task.id}>
                    <div className="task-copy">
                      <h3>{task.title}</h3>
                      {task.details && <p>{task.details}</p>}

                      {status === 'blocked' && (
                        <p className="blocker">
                          Waiting on {section === 'Pre-Handover Verification'
                            ? 'all provisioning items in Sections A–I'
                            : section === 'Provisioning Sign-Off' && task.id === 'technician-signoff'
                              ? 'all pre-handover verification items'
                              : blockers.map((blocker) => blocker.title).join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="task-actions">
                      <button
                        className={isComplete || isSkipped ? 'resolved' : undefined}
                        disabled={disabled}
                        onClick={() => setCompletedIds((current) => [...current, task.id])}
                      >
                        {isComplete ? 'Completed' : isSkipped ? 'Not applicable' : 'Mark complete'}
                      </button>
                      {status === 'resolved' && (
                        <button
                          type="button"
                          className="secondary"
                          aria-label={`Undo ${task.title}`}
                          onClick={() => undoTask(task.id)}
                        >
                          Undo
                        </button>
                      )}
                      {task.optional && !isComplete && !isSkipped && (
                        <>
                          {' '}
                          <button
                            className="secondary"
                            disabled={disabled}
                            onClick={() => setCompletedIds((current) => [...current, skippedId])}
                          >
                            Mark not applicable
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </>
  )
}

export default function App() {
  const [sampleRole, setSampleRole] = useState<SelectableRole>('attorney')
  const [onboardings, setOnboardings] = useState(loadOnboardings)
  const [showChecklist, setShowChecklist] = useState(false)
  const [formMode, setFormMode] = useState<'new' | 'edit' | null>(null)
  const [formError, setFormError] = useState('')
  const { records, activeId } = onboardings
  const employee = records.find(({ id }) => id === activeId)
  const editing = formMode === 'edit' ? employee : undefined
  const role = employee?.role ?? sampleRole
  const name = employee?.name ?? 'Sam Rivera'
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  useEffect(() => {
    localStorage.setItem(onboardingStorageKey, JSON.stringify(onboardings))
  }, [onboardings])

  function saveOnboarding(data: FormData) {
    const name = String(data.get('name') ?? '').trim()
    const startDate = String(data.get('startDate') ?? '')
    const selectedRole = data.get('role')
    const role = selectedRole === editing?.role
      ? editing?.role
      : roles.find((option) => option === selectedRole)
    if (!name || !role) {
      setFormError('Enter an employee name and role template.')
      return
    }

    const record: Onboarding = {
      id: editing?.id ?? crypto.randomUUID(),
      name,
      startDate,
      role,
      initialRole: editing?.initialRole ?? editing?.role ?? role,
      office: String(data.get('office') ?? '').trim(),
      manager: String(data.get('manager') ?? '').trim(),
      technician: String(data.get('technician') ?? '').trim(),
      ticketSubmitted: data.has('ticketSubmitted'),
    }
    setOnboardings((current) => ({
      records: editing
        ? current.records.map((existing) => existing.id === record.id ? record : existing)
        : [...current.records, record],
      activeId: record.id,
    }))
    setFormError('')
    setFormMode(null)
    setShowChecklist(true)
  }

  function openChecklist(id: string) {
    setOnboardings((current) => ({ ...current, activeId: id }))
    setFormMode(null)
    setFormError('')
    setShowChecklist(true)
  }

  function loadSampleHires() {
    const samples = createSampleHires(new Date())
    setOnboardings((current) => ({
      ...current,
      records: [...current.records, ...samples.filter(({ id }) =>
        !current.records.some((record) => record.id === id),
      )],
    }))
  }

  const samplesLoaded = records.some(({ id }) => id === 'demo-morgan-lee')

  const startDate = parseLocalDate(employee?.startDate)

  return (
    <main className={showChecklist ? undefined : 'dashboard'}>
      <header className="hero">
        <div className="hero-mark" aria-hidden="true">✦</div>
        <h1>{showChecklist ? 'IT Onboarding Tracker' : 'Onboarding Dashboard'}</h1>
        {showChecklist && <div className="hire">
          <span className="avatar" aria-hidden="true">{initials}</span>
          <div>
            <strong>{name}</strong>
            <p>{employee ? roleTemplates[role].label : 'Sample employee'}</p>
          </div>
        </div>}
      </header>

      <div className="role-picker">
        {showChecklist ? (
          <button type="button" className="secondary" onClick={() => {
            setFormMode(null)
            setFormError('')
            setShowChecklist(false)
          }}>Back to dashboard</button>
        ) : (
          <>
            <button type="button" aria-expanded={formMode === 'new'} onClick={() => {
              setFormError('')
              setFormMode(formMode === 'new' ? null : 'new')
            }}>New onboarding</button>
            <button type="button" className="secondary" onClick={loadSampleHires} disabled={samplesLoaded}>
              {samplesLoaded ? 'Sample hires loaded' : 'Load sample hires'}
            </button>
            <button type="button" className="secondary" onClick={() => openChecklist('')}>
              Open sample checklist
            </button>
          </>
        )}
      </div>

      {formMode && (
        <form
          key={editing?.id ?? 'new'}
          className="onboarding-form"
          onSubmit={(event) => {
            event.preventDefault()
            saveOnboarding(new FormData(event.currentTarget))
          }}
        >
          <h2>{editing ? 'Edit employee details' : 'New onboarding'}</h2>
          <div className="form-fields">
            <label>Full name<input name="name" defaultValue={editing?.name} required /></label>
            <label>Start date (optional)<input name="startDate" type="date" defaultValue={editing?.startDate} /></label>
            <label>
              Role template
              <select name="role" defaultValue={editing?.role ?? (role === 'office-staff' ? sampleRole : role)}>
                {editing?.role === 'office-staff' && <option value="office-staff">Office Staff (current)</option>}
                <RoleOptions />
              </select>
            </label>
            <label>Office (optional)<input name="office" defaultValue={editing?.office} /></label>
            <label>Hiring manager (optional)<input name="manager" defaultValue={editing?.manager} /></label>
            <label>Assigned IT technician (optional)<input name="technician" defaultValue={editing?.technician} /></label>
          </div>
          <label className="ticket-field">
            <input type="checkbox" name="ticketSubmitted" defaultChecked={editing?.ticketSubmitted} /> Asana ticket submitted
          </label>
          {editing && <p>Each role keeps its own checklist progress for this employee.</p>}
          {formError && <p role="alert">{formError}</p>}
          <div className="form-actions">
            <button type="submit">{editing ? 'Save changes' : 'Start onboarding'}</button>
            <button type="button" className="secondary" onClick={() => {
              setFormError('')
              setFormMode(null)
            }}>Cancel</button>
          </div>
        </form>
      )}

      {!showChecklist && <Dashboard records={records} onOpen={openChecklist} />}

      {showChecklist && (employee ? (
        <section className="employee-details" aria-labelledby="employee-title">
          <div className="progress-heading">
            <h2 id="employee-title">Employee details</h2>
            <button type="button" className="secondary" aria-expanded={formMode === 'edit'} onClick={() => {
              setFormError('')
              setFormMode(formMode === 'edit' ? null : 'edit')
            }}>Edit details</button>
          </div>
          <dl>
            <div><dt>Start date</dt><dd>{startDate ? formatCalendarDate(startDate) : 'No start date'}</dd></div>
            {employee.office && <div><dt>Office</dt><dd>{employee.office}</dd></div>}
            {employee.manager && <div><dt>Hiring manager</dt><dd>{employee.manager}</dd></div>}
            {employee.technician && <div><dt>IT technician</dt><dd>{employee.technician}</dd></div>}
            <div><dt>Asana ticket</dt><dd>{employee.ticketSubmitted ? 'Submitted' : 'Pending'}</dd></div>
          </dl>
        </section>
      ) : (
        <label className="role-picker">
          <span>Role template</span>
          <select
            value={role}
            onChange={(event) => {
              const selectedRole = roles.find((option) => option === event.currentTarget.value)
              if (selectedRole !== undefined) {
                setSampleRole(selectedRole)
              }
            }}
          >
            <RoleOptions />
          </select>
        </label>
      ))}

      {showChecklist && (
        <Checklist key={employee ? `${employee.id}:${role}` : role} role={role} employee={employee} />
      )}
    </main>
  )
}
