import { attorneyProvisioningTasks, attorneyVerificationChecks } from './attorneyTasks'
import { buildProvisioningChecklist, type Task } from './provisioning'

const financeTasks: Task[] = [
  {
    id: 'onepassword',
    title: 'Set up 1Password and share the CFO vaults',
    dependsOn: ['m365'],
    details: 'Create the account, confirm the employee can open each vault, and record credentials on ZLG-ONB-CS-004.',
  },
  {
    id: 'quickbooks',
    title: 'Verify QuickBooks access',
    dependsOn: ['onepassword'],
    details: 'The executive assistant grants access from the admin account. Save credentials in 1Password and test sign-in.',
  },
  {
    id: 'r-bank',
    title: 'Verify R.Bank access',
    dependsOn: ['onepassword'],
    details: 'The executive assistant grants online banking access from the admin account. Save credentials in 1Password and test sign-in.',
  },
  {
    id: 'google-account',
    title: 'Create the CFO Google account',
    dependsOn: ['onepassword'],
    details: 'Create the employee’s Google account and save the credentials in 1Password.',
  },
].map((task) => ({ ...task, section: 'F. Finance & Executive Systems' }))

const additionalTeams: Task[] = [
  { id: 'team-finance', name: 'Finance' },
  { id: 'team-it', name: 'IT' },
  { id: 'team-paralegal', name: 'Paralegal Group' },
  { id: 'team-recruiting', name: 'Recruiting Team' },
  { id: 'team-social-ceo', name: 'Social Media Posts - CEO' },
  { id: 'team-software', name: 'Software' },
  { id: 'team-managers', name: 'ZLG Managers' },
].map(({ id, name }) => ({
  id,
  title: `Add ${name} membership`,
  section: 'G. Microsoft Teams Channels',
  dependsOn: ['teams'],
}))

const excludedIds = new Set(['zoom', 'docusign', 'westlaw', 'team-attorneys', 'team-assigned'])

const cfoDetails: Record<string, string> = {
  m365: 'Use the firm’s first-initial-plus-last-name format without a dot. Assign the Executive license, confirm Exchange and Teams are provisioned, and add the groups listed in Section G.',
  'laptop-image': 'Apply the Executive baseline and record the asset tag on ZLG-ONB-CS-004. Create the local account under Section A.',
  outlook: 'Configure the profile and add Alert Communications, All Staff, Austin Office, and Events.',
  'box-folders': 'Grant access directly to each folder. Assign Editor on Legal Folder, HR, Recruiting, Records, Z Drive, Individual Folder, Administrative, Scans, Marketing, Legal Operations, Finance, SOP Folder, Management, Projects (Execs Only), 1 - General, and Applications. Assign Viewer on Shared (W).',
  asana: 'Create the account with Microsoft SSO, enable ticket submission form access, and test sign-in.',
  bookmarks: 'Add Box, Asana, Notion, Fireflies.ai, Zlayt PM, BambooHR, Trainual, Loom, Jira, Claude, 1Password, QuickBooks, R.Bank, and Google directly to the bookmark bar.',
  'loom-training': 'Confirm the employee can open the training workspace.',
  trainual: 'Record credentials on ZLG-ONB-CS-004. Verify sign-in and access to the CFO training path.',
}

const provisioningTasks = attorneyProvisioningTasks.flatMap((task) => {
  if (excludedIds.has(task.id)) return []
  if (task.id === 'westlaw-request') return financeTasks
  if (task.id === 'ai') {
    return [{
      id: 'claude',
      title: 'Install and sign in to Claude',
      section: task.section,
      dependsOn: task.dependsOn,
      details: 'Install the Claude desktop app and verify sign-in.',
    }]
  }

  const cfoTask = {
    ...task,
    details: cfoDetails[task.id] ?? task.details?.replaceAll('ZLG-ONB-CS-003', 'ZLG-ONB-CS-004'),
  }

  if (task.id === 'loom') {
    return [{
      ...cfoTask,
      title: 'Provision and test Loom and Jira',
      details: 'Create the Atlassian account with Loom and Jira access. Install the Loom desktop app and Chrome extension. Record credentials on ZLG-ONB-CS-004.',
    }]
  }

  if (task.id === 'team-events') return [cfoTask, ...additionalTeams]
  return [cfoTask]
})

const cfoVerificationTitles: Record<string, string> = {
  'verify-box': 'Verify Box Drive full sync and visibility of all 17 CFO Box folders',
  'verify-channels': 'Confirm all 10 assigned Teams channels appear in the client',
  'verify-credentials': 'Confirm ZLG-ONB-CS-004 is filled in and printed',
}

const verificationChecks = attorneyVerificationChecks.map((check) =>
  check.id === 'verify-research'
    ? {
        id: 'verify-finance',
        title: 'Open the CFO vaults in 1Password and test QuickBooks and R.Bank sign-ins',
      }
    : { ...check, title: cfoVerificationTitles[check.id] ?? check.title },
)

export const cfoTasks = buildProvisioningChecklist(provisioningTasks, verificationChecks)
