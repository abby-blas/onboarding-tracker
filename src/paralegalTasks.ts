import { attorneyProvisioningTasks, attorneyVerificationChecks } from './attorneyTasks'
import { buildProvisioningChecklist, type Task } from './provisioning'

const filingSection = 'F. Litigation Systems — Court E-Filing'
const eFilingTasks: Task[] = [
  {
    id: 'texas-e-filing',
    title: 'Register for Texas e-File',
    details: 'Register under the firm account and confirm the firm payment account is attached.',
  },
  {
    id: 'arizona-e-filing',
    title: 'Register for Arizona e-File',
    details: 'Register under the firm account and confirm the filer role and payment account.',
  },
  {
    id: 'colorado-e-filing',
    title: 'Register for Colorado Courts E-Filing',
    details: 'Register under the firm organization and confirm case access and the payment account.',
  },
  {
    id: 'new-mexico-e-filing',
    title: 'Register for New Mexico e-Filing',
    details: 'Register under the firm account and confirm the filer role and payment account.',
  },
].map((task) => ({
  ...task,
  section: filingSection,
  dependsOn: ['m365'],
  details: `Submit early using the employee’s firm email. Activation can take 24–48 hours. ${task.details}`,
}))

const pitneyBowes: Task = {
  id: 'pitney-bowes',
  title: 'Provision and test Pitney Bowes',
  section: 'C. Core Microsoft & Communications',
  dependsOn: ['m365'],
  details: 'Set up access to the mailing and postage system, record credentials on ZLG-ONB-CS-001, and print a test label.',
}

const attendance: Task = {
  id: 'team-attendance',
  title: 'Add Zinda Attendance membership',
  section: 'G. Microsoft Teams Channels',
  dependsOn: ['teams'],
}

const attorneyOnlyIds = new Set(['zoom', 'westlaw', 'team-attorneys', 'team-events', 'team-assigned'])

const paralegalDetails: Record<string, string> = {
  m365: 'Use the firm’s first-initial-plus-last-name format without a dot. Assign the Legal Department license, confirm Exchange and Teams are provisioned, and add the user to the Legal Department group.',
  outlook: 'Configure the profile. Add All Staff, Lit Paralegals, Settled Cases, Stop Work Request, and Vendors, plus the Service emails shared mailbox.',
  'box-folders': 'Add the Paralegal group. Verify Editor on Legal Folder, Individual Folder, Scans, Legal Operations, Applications, SOP Folder and 1 - General, and Viewer on Shared (W).',
  bookmarks: 'Add these directly to the bookmark bar: Box, Varent, MoveDocs, Marrick Medical, Texas Medicaid, ProCare, Longhorn Imaging, Uber for Business, BambooHR, Zlayt PM, Trainual, Notion, Fireflies.ai, Texas e-File, Arizona e-File, Colorado Courts E-Filing, New Mexico e-Filing, Asana, Loom, DocuSign, Pitney Bowes, HMS Holdings, CMS MSPRP, Optum Referral, and TexasFile. The department provides logins for bookmark-only systems: Varent, MoveDocs, Marrick Medical, HMS Holdings, Optum Referral, and TexasFile.',
  trainual: 'Record credentials on ZLG-ONB-CS-001. Verify sign-in and access to the Paralegal training path.',
}

const provisioningTasks = attorneyProvisioningTasks.flatMap((task) => {
  if (attorneyOnlyIds.has(task.id)) return []
  if (task.id === 'westlaw-request') return eFilingTasks

  const paralegalTask = {
    ...task,
    details: paralegalDetails[task.id] ?? task.details?.replaceAll('ZLG-ONB-CS-003', 'ZLG-ONB-CS-001'),
  }

  if (task.id === 'ringcentral') return [paralegalTask, pitneyBowes]
  if (task.id === 'team-office') return [paralegalTask, attendance]
  return [paralegalTask]
})

const paralegalVerificationTitles: Record<string, string> = {
  'verify-mail': 'Test Outlook send and receive and verify the distribution lists and Service emails shared mailbox',
  'verify-box': 'Verify Box Drive full sync and all eight Paralegal group folders',
  'verify-core': 'Test Box, Outlook, Teams, Asana and Fireflies.ai sign-ins. Check Notion handbooks and RingCentral park lines 1–6, and print a Pitney Bowes test label',
  'verify-channels': 'Confirm All Staff, the assigned office channel, and Zinda Attendance appear in Teams',
  'verify-credentials': 'Confirm ZLG-ONB-CS-001 is filled in and printed',
}

const verificationChecks = attorneyVerificationChecks.map((check) =>
  check.id === 'verify-research'
    ? { id: 'verify-e-filing', title: 'Confirm all four state e-filing registrations are active' }
    : { ...check, title: paralegalVerificationTitles[check.id] ?? check.title },
)

export const paralegalTasks = buildProvisioningChecklist(provisioningTasks, verificationChecks)
