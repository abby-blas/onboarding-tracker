# IT Onboarding Tracker

A React, TypeScript, and Vite portfolio project for tracking IT provisioning before a new hire’s first day. Create an onboarding record, choose a role template, and follow the checklist from account setup through handover.

[Open the tracker on Netlify](https://onboarding-tracker-w1xy.netlify.app/)

## How it works

1. From the **Onboarding Dashboard**, select **New onboarding**. Enter a fictional hire’s name, choose a role, and add a start date or assigned technician if available.
2. Open the checklist and select **Ready** to see tasks you can work on. **Blocked** shows what each task is waiting for. **Resolved** includes completed tasks and tasks marked not applicable.
3. Return to the dashboard to see updated progress and blocked-task counts. Open the checklist again to edit employee details or undo a task.

The dashboard sorts hires by start date and puts undated hires last. Provisioning is due two business days before the start date, skipping Saturdays and Sundays. A Monday start has a Thursday deadline. **Due today** and **Overdue** appear only while work remains.

Available templates are **Admin, Attorney, CFO, Intake, Marketing, and Paralegal**. Each hire has a separate checklist. Templates cover role-specific access, hardware, pre-handover checks, and IT sign-offs.

Employee records and checklist progress are stored in the current browser using `localStorage`. The localhost and Netlify versions each have their own saved records. Use fictional employee data when trying the portfolio demo.

## Run locally

Install Node.js and npm, then run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. On the dashboard, choose **Load sample hires** to add three fictional hires with an upcoming start, a past start, and no start date. Open any of their checklists to try the workflow. The samples are saved in your browser alongside any hires you create.

## Project commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite development server |
| `npm run lint` | Checks the code with Oxlint |
| `npm run build` | Type-checks the project and builds it into `dist/` |
| `npm run preview` | Serves the production build locally |

## Deployment

Netlify builds the GitHub repository’s `main` branch with `npm run build` and publishes `dist/`.
