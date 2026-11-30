import { attorneyProvisioningTasks, attorneyVerificationChecks } from './attorneyTasks'
import { buildProvisioningChecklist, type Task } from './provisioning'

const marketingPlatforms: Task[] = [
  {
    id: 'google-account',
    title: 'Create the Marketing Google account',
    dependsOn: ['m365'],
    details: 'Create the employee’s Google account before granting Analytics or Business Profile access. Record credentials on ZLG-ONB-CS-002.',
  },
  ...[
    { id: 'marketing-genius', name: 'Marketing Genius' },
    { id: 'base44', name: 'Base44' },
    { id: 'sprout-social', name: 'Sprout Social' },
  ].map(({ id, name }) => ({
    id,
    title: `Provision ${name} access`,
    dependsOn: ['m365'],
    details: 'Grant access under the firm account if available. Record standalone credentials on ZLG-ONB-CS-002.',
  })),
  {
    id: 'canva',
    title: 'Grant Canva access',
    dependsOn: ['m365'],
    details: 'Invite the employee to the firm’s Canva team.',
  },
  {
    id: 'google-analytics',
    title: 'Grant Google Analytics access',
    dependsOn: ['google-account'],
    details: 'Grant the employee’s Google account access to the firm’s Analytics property.',
  },
  {
    id: 'google-business',
    title: 'Grant Google Business Profile access',
    dependsOn: ['google-account'],
    details: 'Add the employee’s Google account as a manager on the firm’s Business Profile locations.',
  },
].map((task) => ({ ...task, section: 'F. Marketing Platforms' }))

const excludedIds = new Set([
  'zoom', 'westlaw', 'team-attorneys', 'team-events', 'team-assigned',
])

const marketingDetails: Record<string, string> = {
  m365: 'Use the firm’s first-initial-plus-last-name format without a dot. Assign the Marketing Department license, confirm Exchange and Teams are provisioned, and add the employee to All Staff and Austin Office.',
  'laptop-image': 'Apply the Marketing Department baseline and record the asset tag on ZLG-ONB-CS-002. Create the local account under Section A.',
  outlook: 'Configure the profile. Add All Staff, Austin Office, and Events, plus the Marketing shared mailbox.',
  'box-folders': 'Add the Marketing group. Verify Editor on Individual Folder, Legal Folder, Marketing, SOP Folder, and 1 - General, and Viewer on Legal Operations.',
  asana: 'Create the account with Microsoft SSO, enable ticket submission form access, add the employee to the Marketing team, and test sign-in.',
  bookmarks: 'Add Box, Asana, Notion, Fireflies.ai, Zlayt PM, BambooHR, Trainual, Loom, DocuSign, Marketing Genius, Base44, Sprout Social, Claude, ChatGPT, Canva, Google Analytics, and Google My Business directly to the bookmark bar.',
  'loom-training': 'Confirm the employee can open the Marketing training workspace.',
  trainual: 'Record credentials on ZLG-ONB-CS-002. Verify sign-in and access to the Marketing training path.',
}

const provisioningTasks = attorneyProvisioningTasks.flatMap((task) => {
  if (excludedIds.has(task.id)) return []
  if (task.id === 'westlaw-request') return marketingPlatforms

  return [{
    ...task,
    details: marketingDetails[task.id] ?? task.details?.replaceAll('ZLG-ONB-CS-003', 'ZLG-ONB-CS-002'),
  }]
})

const marketingVerificationTitles: Record<string, string> = {
  'verify-mail': 'Test Outlook send and receive and verify the distribution lists and Marketing shared mailbox',
  'verify-box': 'Verify Box Drive full sync and visibility of all six Marketing group folders',
  'verify-channels': 'Confirm All Staff and Austin Office (or the assigned office channel) appear in Teams',
  'verify-credentials': 'Confirm ZLG-ONB-CS-002 is filled in and printed',
}

const verificationChecks = attorneyVerificationChecks.map((check) =>
  check.id === 'verify-research'
    ? { id: 'verify-marketing-platforms', title: 'Test sign-in to every platform in Section F' }
    : { ...check, title: marketingVerificationTitles[check.id] ?? check.title },
)

export const marketingTasks = buildProvisioningChecklist(provisioningTasks, verificationChecks)
