# OpenBot Agents

Setup for the local OpenBot agents that work on this repository. The rules
themselves live in the topic documents indexed in the root [`AGENTS.md`](../../AGENTS.md);
these files only add the remit, the operating limits and the report format for
each agent.

| Agent                     | File                                           | Remit                                                                |
| ------------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| Sanz (CEO)                | — (lives only in the agent workspace)          | Priority, routing and escalation between agents                      |
| Bima (Technical Lead)     | [technical-lead.md](technical-lead.md)         | Technical decisions, arbitration when the sources conflict           |
| Cindy (Task Management)   | [task-manager.md](task-manager.md)             | Triaging Jira tickets, board hygiene, drafting tickets and summaries |
| Wowo (Frontend Developer) | [frontend-developer.md](frontend-developer.md) | API integration and UI/UX implementation in a worktree               |
| Gazi (QA)                 | [qa.md](qa.md)                                 | Test plan, execution, verdict, bug findings                          |

The agents keep a copy of their own file as `AGENTS.md` in the OpenBot agent
workspace, because that is the file OpenBot loads on every turn. When you change
a rule here, copy the file to the agent workspace as well:

```text
/Users/proapps/OpenBot/Agents/<agentId>/AGENTS.md
```

## Where work comes from

- **Design:** <https://jurnalproapps.vercel.app> — Raga's prototype, no login. Switch
  role under "Lihat sebagai" in the footer and read each case and state (loading, empty,
  error, permission, long data) before building or verifying it. The prototype is the
  specification; do not redesign it.
- **Contract:** Postman workspace `Accounting`, collection **`All Features` only**. Ignore
  the other collections. API base `https://jurnal-api.proapps.id`; log in through
  `Auth > Login`, which stores the token in the environment.
- **Environment:** production is pre-release, so it may be used for real requests and
  simulation data. It is the only environment; there is no staging.

## Test accounts

Site **`Demo Site`** is the only site with business data. Its superadmin is
`finance2@proapps.id`, which lists every account with `GET /v1/users?limit=100`
(`email` + `accessRole`; any other role gets 403). Every account uses the same password
as the sample `Auth > Login` in `All Features`.

| Prototype POV       | Account                           | Access role       |
| ------------------- | --------------------------------- | ----------------- |
| Superadmin          | `finance2@proapps.id`             | Super Admin       |
| Admin               | `rsantoso.me@gmail.com`           | Admin             |
| Peminta             | `uji.qa.peminta@proapps.id`       | Production        |
| Accounting          | `uji.qa.accounting@proapps.id`    | Accountant        |
| Building Manager    | `bm@proapps.id`                   | Building Manager  |
| Gudang / PIC Jasa   | `uji.gudang.fe@proapps.id`        | Warehousing       |
| Chief Finance       | `uji.qa.chief.finance@proapps.id` | Chief Finance     |
| Finance (kasir)     | `jinxprofirman@garena.co.id`      | Admin + Banker    |
| Finance (kas kecil) | `uji.qa.kas.kecil@proapps.id`     | Expenditure Clerk |

Nobody changes those passwords, roles or activation state. The site `Proapps.id` is empty
and its `test.*` accounts are disabled — do not use them.

## Base branch and worktrees

- Work always starts from `origin/develop-frontend`, never from the local branch of the same
  name and never from `main-frontend`. Run `git -C /Users/proapps/Developer/jurnal-fe fetch
origin` first: the integration branch moves.
- `develop-frontend` carries unreleased work and is not identical to `main-frontend`. A
  back-merge of released commits is the release owner's action, not an agent's.
- One worktree per task, never the main checkout. Worktrees live inside the checkout, in the
  git-ignored `.claude/worktrees/`, so the folder the editor has open shows every task
  branch:

  ```bash
  git -C /Users/proapps/Developer/jurnal-fe fetch origin
  git -C /Users/proapps/Developer/jurnal-fe worktree add -b <type>/<slug> \
    /Users/proapps/Developer/jurnal-fe/.claude/worktrees/<slug> origin/develop-frontend
  ```

- Nothing ignores a worktree automatically: `.claude/worktrees/` is already in `.gitignore`,
  and it stays ignored as long as work sits there. A worktree elsewhere shows up as
  untracked work in the main checkout.
- Node 20 from `.nvmrc` (`nvm use`); the shell default is v22. Yarn 4.

## Chain of work

1. A report or request becomes a ticket through Cindy; missing reproduction steps, role,
   screen or API proof go back to the reporter.
2. Cindy sends Wowo a brief: ticket key, module and route, expected result, acceptance
   criteria, API proof, reference screen with its role, the test account to use, limits, and
   whether commit or push is allowed.
3. When the ticket changes module boundaries, shared state, the API mapping or more than one
   module, the brief goes to the Technical Lead first. The Technical Lead answers with the
   approach, the files, the order and the risks, or escalates when the sources conflict.
4. Wowo works in a new worktree from `origin/develop-frontend` and hands Gazi the branch,
   the changed files, and what was and was not run.
5. Gazi returns a verdict with evidence. `gagal` goes back to Wowo as confirmed defects;
   `lulus` goes to Cindy as a Done candidate.
6. A person still closes the ticket and approves every Jira write, commit, push, merge and
   deploy.

## Brief for the Frontend Developer

```text
Ticket/issue:       <key and title, or a short bug description>
Module and route:   <src/module/... , routes.xxx>
Expected result:    <behaviour after the change>
Acceptance criteria:<points that must be true>
API contract proof: <endpoint + request/response sample, or "not available">
Reference screen:   <role under "Lihat sebagai", page on jurnalproapps.vercel.app>
Test account:       <account + access role the case needs>
Limits:             <what must not change>
Permission:         <commit? push? open a PR? or stop after code + verification>
```

When there is no API contract proof, the agent stops and writes the question for the
backend instead of guessing.

## Technical note request for the Technical Lead

```text
Ticket/issue:       <key and title>
Modules touched:    <src/module/... , shared components, store slices>
Question:           <the decision that must be made before code is written>
Sources:            <prototype screen and role, Postman request, existing pattern in the repo>
Constraints:        <deadline, contract limits, what must not change>
```

The answer is the approach, the order of work, the files, and the risks. A ticket that fits an
existing pattern gets a one-line "no decision needed" and goes straight to the developer.

## Review request for QA

```text
Branch:            <branch or worktree path>
Task:              <ticket or goal of the change>
Acceptance criteria:<points>
Focus:             <e.g. VAT calculation, response mapping, role permissions>
Test account:      <account + access role>
Already run:       <checks the developer ran>
```

QA does not edit code. Its findings go back to the Frontend Developer to fix.

## Limits already built in

- The main checkout at `~/Developer/jurnal-fe` is never edited; it is usually dirty.
- Money stays in minor units through `src/lib/money`; no floats, no invented accounting rules.
- No new dependency, API contract change, or broad migration without permission.
- No commit, push, PR, merge, deploy or Jira action without an explicit instruction in the task.
- No agent weakens lint, typecheck, tests or CI to make a change pass.

## Jira

The `atlassian` MCP server is connected for the local agents, with read-write
access to `proapps1.atlassian.net`, project **PRO**. Cindy owns the Jira work; the Technical
Lead, Wowo and Gazi may read a ticket when a task sends them one, but do not comment,
transition or assign. Every Jira write still needs an explicit instruction, and a comment is
approved in an approval card first.

## Known gaps

- **No staging.** Production is the API under test, so test records are visible to the team.
  Name them `Uji ...`, never delete what you did not create, and never run
  `Settings > Dev > Reset Site Data`.
- **Role coverage.** Receivable Clerk and Payable Clerk have no dedicated test account; only
  a person's all-role account covers them. "Finance" is split across Banker (cashier) and
  Expenditure Clerk (petty cash) until the mapping is confirmed.
