import { attorneyProvisioningTasks, attorneyVerificationChecks } from './attorneyTasks'
import { buildProvisioningChecklist, type Task } from './provisioning'

const sharedAccounts: Task[] = [
  {
    id: 'shared-docusign',
    title: 'Verify shared Intake DocuSign access',
    section: 'F. Shared Intake Accounts',
    dependsOn: ['m365'],
    details: 'Confirm the employee can sign in to the shared Intake Contracts account using the credentials in 1Password. Keep shared credentials out of the credential sheet.',
  },
  {
    id: 'shared-pitney-bowes',
    title: 'Verify shared Intake Pitney Bowes access',
    section: 'F. Shared Intake Accounts',
    dependsOn: ['m365'],
    details: 'Use the shared Intake account from 1Password and confirm the employee can print a test label. Keep shared credentials out of the credential sheet.',
  },
  {
    id: 'referral-form',
    title: 'Bookmark and verify the Referral Submission Form',
    section: 'F. Shared Intake Accounts',
    dependsOn: ['chrome'],
    details: 'Use the form link in the Intake runbook. Confirm the bookmark opens the form without signing in.',
  },
]

const zlate: Task = {
  id: 'zlate',
  title: 'Provision and test Zlate',
  section: 'E. Workflow & Collaboration Platforms',
  dependsOn: ['m365'],
  details: 'Create an account, confirm the employee can open the potential clients view, and record credentials on ZLG-ONB-CS-005.',
}

const teamZlg: Task = {
  id: 'team-zlg',
  title: 'Add ZLG membership',
  section: 'G. Microsoft Teams Channels',
  dependsOn: ['teams'],
}

const excludedIds = new Set([
  'zoom', 'docusign', 'westlaw', 'team-attorneys', 'team-events', 'team-assigned',
])

const intakeDetails: Record<string, string> = {
  m365: 'Use the firm’s first-initial-plus-last-name format without a dot. Assign the Intake Department license, confirm Exchange and Teams are provisioned, and add the groups listed in Section G.',
  'laptop-image': 'Apply the Intake Department baseline and record the asset tag on ZLG-ONB-CS-005. Create the local account under Section A.',
  outlook: 'Configure the profile. Add Alert Communications, All Staff, Intake, Leads, and newcase, plus the Intake Contracts and Med Intake shared mailboxes.',
  'box-folders': 'Add the Intake group. Verify Editor on Individual Folder, Administrative, Legal Folder, SOP Folder, 1 - General, 2026 Intake - Referrals, and Attorneys.',
  acrobat: 'Activate the Pro license with full editing, set Acrobat as the default PDF handler, and record credentials on ZLG-ONB-CS-005.',
  asana: 'Create the account with Microsoft SSO, enable ticket submission form access, and test sign-in.',
  fireflies: 'Use Microsoft SSO, add the employee to the Zinda Law Group team, connect their Outlook calendar, and confirm the department’s auto-join setting.',
  notion: 'Use Microsoft SSO in the firm workspace and grant access to the Intake Daily Huddle and Manager 1:1 pages.',
  bookmarks: 'Add BambooHR, Box, Zlate, DocuSign, Fireflies.ai, Notion, Asana, Asana Ticket Submission, Referral Submission Form, Pitney Bowes, Zlayt PM, and Loom directly to the bookmark bar.',
  'verify-bookmarks': 'Open every bookmark and confirm it reaches the expected sign-in page or form.',
  'loom-training': 'Confirm the employee can open the training workspace.',
  trainual: 'Record credentials on ZLG-ONB-CS-005. Verify sign-in and access to the Intake training path.',
}

const provisioningTasks = attorneyProvisioningTasks.flatMap((task) => {
  if (excludedIds.has(task.id)) return []
  if (task.id === 'westlaw-request') return sharedAccounts

  const intakeTask = {
    ...task,
    details: intakeDetails[task.id] ?? task.details?.replaceAll('ZLG-ONB-CS-003', 'ZLG-ONB-CS-005'),
  }

  if (task.id === 'bamboohr') return [intakeTask, zlate]
  if (task.id === 'team-office') return [intakeTask, teamZlg]
  return [intakeTask]
})

const intakeVerificationTitles: Record<string, string> = {
  'verify-mail': 'Test Outlook send and receive and verify the distribution lists and both shared mailboxes',
  'verify-box': 'Verify Box Drive full sync and all seven Intake group folders',
  'verify-core': 'Test Box, Outlook, Teams, Asana, and Fireflies.ai sign-ins. Check the Intake Daily Huddle and Manager 1:1 pages in Notion and verify RingCentral park lines 1–6',
  'verify-channels': 'Confirm All Staff, the assigned office channel, and ZLG appear in Teams',
  'verify-credentials': 'Confirm ZLG-ONB-CS-005 is filled in and printed',
}

const verificationChecks = attorneyVerificationChecks.map((check) =>
  check.id === 'verify-research'
    ? {
        id: 'verify-shared-accounts',
        title: 'Test the shared DocuSign and Pitney Bowes accounts with credentials from 1Password',
      }
    : { ...check, title: intakeVerificationTitles[check.id] ?? check.title },
)

export const intakeTasks = buildProvisioningChecklist(provisioningTasks, verificationChecks)
