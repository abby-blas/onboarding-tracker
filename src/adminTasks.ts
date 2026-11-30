import { attorneyProvisioningTasks, attorneyVerificationChecks } from './attorneyTasks'
import { buildProvisioningChecklist, type Task } from './provisioning'

const printer: Task = {
  id: 'dymo',
  title: 'Set up the Dymo label printer',
  section: 'B. Hardware',
  dependsOn: ['laptop-image'],
  details: 'Connect the printer to the laptop, install Dymo Connect, and print a test label.',
}

const closingStatements: Task = {
  id: 'box-closing-statements',
  title: 'Grant direct Box access to closing statements',
  section: 'D. File Management',
  dependsOn: ['box-account'],
  details: 'Grant Editor directly on Finance › 04. Accounting & Close › Completed Closing Statements & Addenda. Leave the parent Finance folder restricted.',
}

const vendors: Task[] = [
  { id: 'sams-club', name: "Sam's Club", check: 'confirm the employee can sign in' },
  { id: 'amazon', name: 'Amazon', check: 'confirm the employee can sign in' },
  { id: 'staples', name: 'Staples', check: 'confirm the employee can sign in' },
  { id: 'pitney-bowes', name: 'Pitney Bowes', check: 'confirm the employee can print a test label' },
].map(({ id, name, check }) => ({
  id,
  title: `Verify ${name} admin access`,
  section: 'F. Vendor Accounts',
  dependsOn: ['m365'],
  details: `Use the firm’s admin login from 1Password and ${check}. Keep vendor credentials in 1Password.`,
}))

const receptionTeams: Task[] = [
  { id: 'team-attendance', title: 'Add Zinda Attendance membership' },
  { id: 'reception-chats', title: 'Add the employee to all reception group chats' },
].map((task) => ({
  ...task,
  section: 'G. Microsoft Teams Channels',
  dependsOn: ['teams'],
}))

const excludedIds = new Set([
  'fireflies', 'notion', 'loom', 'zoom', 'docusign', 'ai', 'westlaw',
  'team-attorneys', 'team-events', 'team-assigned', 'loom-training',
])

const adminDetails: Record<string, string> = {
  m365: 'Use the firm’s first-initial-plus-last-name format without a dot. Assign the Administration license, confirm Exchange and Teams are provisioned, and add the groups listed in Section G.',
  'laptop-image': 'Apply the Administration baseline and record the asset tag on ZLG-ONB-CS-006. Create the local account under Section A.',
  headset: 'Required for reception and vendor calls through RingCentral and Teams.',
  outlook: 'Configure the profile. Add the All Staff distribution list and the Administration, Reception, and GLS POD shared mailboxes.',
  'box-folders': 'Add the Admin group. Verify Editor on Individual Folder, Scans, Records, Administrative, Legal Folder, SOP Folder, 1 - General, Legal Operations, and Office Operations.',
  asana: 'Create the account with Microsoft SSO, add the employee to the ZLG Ticketing System project, enable ticket submission form access, and test sign-in.',
  bookmarks: "Add Box, Asana, Asana Ticket Submission, BambooHR, Trainual, Zlayt PM, Sam's Club, Amazon, Staples, and Pitney Bowes directly to the bookmark bar.",
  trainual: 'Record credentials on ZLG-ONB-CS-006. Verify sign-in and access to the Admin training path.',
}

const provisioningTasks = attorneyProvisioningTasks.flatMap((task) => {
  if (excludedIds.has(task.id)) return []
  if (task.id === 'westlaw-request') return vendors
  if (task.id === 'box-drive') {
    return [{ ...task, dependsOn: [...task.dependsOn, closingStatements.id] }]
  }

  const adminTask = {
    ...task,
    details: adminDetails[task.id] ?? task.details?.replaceAll('ZLG-ONB-CS-003', 'ZLG-ONB-CS-006'),
  }

  if (task.id === 'keyboard') return [adminTask, printer]
  if (task.id === 'box-folders') return [adminTask, closingStatements]
  if (task.id === 'team-office') return [adminTask, ...receptionTeams]
  return [adminTask]
})

const verificationTitles: Record<string, string> = {
  'verify-mail': 'Test Outlook send and receive. Confirm All Staff and the Administration, Reception, and GLS POD mailboxes appear',
  'verify-box': 'Verify full Box Drive sync and visibility of all nine Admin group folders and Completed Closing Statements & Addenda',
  'verify-core': 'Test Box, Outlook, Teams, and Asana sign-ins. Confirm RingCentral park lines 1–6 and print a Dymo test label',
  'verify-channels': 'Confirm All Staff, the assigned office channel, Zinda Attendance, and all reception group chats appear in Teams',
  'verify-permissions': 'Verify Admin folder permissions and confirm the parent Finance folder remains restricted',
  'verify-credentials': 'Confirm ZLG-ONB-CS-006 is filled in and printed',
}

const verificationChecks = attorneyVerificationChecks.map((check) =>
  check.id === 'verify-research'
    ? {
        id: 'verify-vendors',
        title: "Test the Sam's Club, Amazon, Staples, and Pitney Bowes logins using 1Password credentials",
      }
    : { ...check, title: verificationTitles[check.id] ?? check.title },
)

export const adminTasks = buildProvisioningChecklist(provisioningTasks, verificationChecks)
