export type Task = {
  id: string
  title: string
  dependsOn: string[]
  details?: string
  optional?: boolean
  section?: string
}

export function buildProvisioningChecklist(
  provisioningTasks: Task[],
  verificationChecks: Pick<Task, 'id' | 'title'>[],
): Task[] {
  const provisioningIds = provisioningTasks.map(({ id }) => id)
  const verificationTasks = verificationChecks.map((task) => ({
    ...task,
    section: 'Pre-Handover Verification',
    dependsOn: provisioningIds,
  }))

  return [
    ...provisioningTasks,
    ...verificationTasks,
    {
      id: 'technician-signoff',
      title: 'Record IT technician sign-off',
      section: 'Provisioning Sign-Off',
      dependsOn: verificationTasks.map(({ id }) => id),
      details: 'Confirm Sections A–I are complete and verified. Record the technician’s name, signature and date on the runbook.',
    },
    {
      id: 'manager-signoff',
      title: 'Record IT manager spot-check and sign-off',
      section: 'Provisioning Sign-Off',
      dependsOn: ['technician-signoff'],
      details: 'Record the manager’s name, signature and date on the runbook. Handover and orientation can begin after both sign-offs.',
    },
  ]
}
