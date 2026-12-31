# AI coding-agent entry point

**Title:** the person in charge of this project is **the Gamemaker**. Where other docs say “owner” about a person, it means the Gamemaker. Use “the Gamemaker” in new entries. Code terms such as “owner files” are unrelated.

## Known-good recovery playbook — check before retrying

Use these proven paths before spending time on speculative workarounds. Local sandbox access, GitHub write access and Vercel deployment capacity are separate capabilities.

| Symptom | First recovery to try | Fallback / stop condition |
|---|---|---|
| `git push` fails with “could not read Username” or missing HTTPS credentials | Preserve local work; check/resume the existing Vercel workspace or its latest saved snapshot. | Use the connected GitHub integration: create blobs from complete file contents, one tree and one commit, then update the existing branch ref with `expected_sha`. Passwordless `sudo` only elevates local commands; it does not supply remote Git credentials. |
| Vercel session returns `410 sandbox_stopped` | List saved session snapshots for the known project/team; inspect and resume the latest valid snapshot instead of recloning or rebuilding. | If restoration returns `402` for snapshot-storage quota, stop retrying sandbox/desktop creation. Continue source changes and CI through GitHub. A sandbox quota error does not itself prove preview deployments are blocked. |
| A Vercel deployment API call hits `api-deployments-free-per-day` | Stop repeated direct deployment attempts; finish the full change set first. | Push one complete PR batch and check the Git-linked preview with `open_deployments` for the exact branch/head SHA. A GitHub-triggered preview has reached READY after a direct deployment API limit; verify rather than assuming success or failure. |
| GitHub Actions `validate` is needed while Vercel is unavailable | Query `fetch_commit_workflow_runs` for the exact SHA with event `pull_request`, then inspect with `fetch_workflow_run_jobs`. | Treat the `validate` job independently from failing/pending Vercel status contexts. Record the exact SHA and run URL; never reuse an older head's pass. |
| Many files need changing on an active PR | Create complete blobs in parallel, one tree based on the current head tree, one commit with current head as parent, then update the branch once using an expected-SHA guard. | Avoid sequential per-file `update_file` calls when deployments matter: each produces another commit and may trigger another preview. Recheck PR head; if it moved, refetch and rebuild. |

## Tool access: GitHub, Vercel and screenshots

Use the connected GitHub and Vercel tools directly when they are available. Do not assume repository, preview or screenshot access is unavailable just because it is not exposed as a normal shell command.

### GitHub

- Read current repository files with `mcp__GitHub__fetch_file` (specify `ref: "main"` when starting a task); inspect PRs and diffs with `mcp__GitHub__fetch_pr` / `mcp__GitHub__fetch_pr_patch`, and verify CI for the exact commit with `mcp__GitHub__fetch_commit_workflow_runs` plus `mcp__GitHub__fetch_workflow_run_jobs`.
- For a scoped change, create a branch from the latest main SHA with `mcp__GitHub__create_branch`. Stage complete file contents with `create_blob`, create one tree with `create_tree`, create one commit with `create_commit`, then advance the branch using `update_ref` with an expected SHA. Open one PR with `create_pull_request`. Do not silently merge; wait for the Gamemaker's approval.
- Confirm the latest main SHA before branching. Do not assume a previous chat's branch or SHA is still current.

#### Branch cleanup and persistent authentication

- Before **every** branch creation, read these branch/authentication rules, confirm `gh auth status --hostname github.com` shows the intended account, and verify that account's actual push permission on this repository (for example, `gh api repos/LinshyMiau/neon-ashes --jq .permissions`). Confirm there is an authenticated branch-deletion route as well as a branch-creation route. Do not create a branch until both are available.
- The working deletion route for this repository is the authenticated GitHub CLI/API call `gh api -X DELETE repos/LinshyMiau/neon-ashes/git/refs/heads/<branch-name>`. The slash-separated branch name is passed after `heads/`. Use the connected GitHub integration for creation/PR operations where suitable, and use this authenticated CLI/API route for deletion because the currently available GitHub connector does not expose a branch-delete operation.
- **Keep the GitHub CLI signed in between tasks.** Do not run `gh auth logout`, revoke the OAuth token, remove saved credentials, or otherwise sign out unless the Gamemaker explicitly asks or there is a concrete security reason. The CLI's expiring token can refresh automatically while its refresh token remains valid. Do not request another device code while the saved session is valid, and never print or expose credentials. Re-check `gh auth status` when needed; if authentication has genuinely expired, arrange authorisation before creating a branch.
- After a PR is confirmed merged, delete that PR's temporary head branch and verify both that the GitHub branch lookup returns not found and that `git ls-remote --heads https://github.com/LinshyMiau/neon-ashes.git refs/heads/<branch-name>` returns no ref. Delete only the task branch; do not remove other branches.
- If the Gamemaker explicitly abandons or supersedes an unmerged task branch, delete only that named branch and verify its absence. Never delete an unmerged branch merely because it is old or inconvenient.
- If cleanup fails, report the exact blocker and stop creating further temporary branches until a working deletion route is restored. Never claim a branch was deleted without checking the remote.

### Vercel and preview checks

- Use `mcp__Vercel__open_deployments` to inspect or open the preview for the exact PR branch/commit. The Neon Ashes Vercel project ID currently used is `prj_8QgvQBOeSslncADMLFqMLwyuRYLd`; if that ID is not accepted, discover the connected project from the Vercel tools rather than guessing.
- Use `mcp__Vercel__run_session_command` to run shell commands in an existing Vercel sandbox session and `mcp__Vercel__get_session_command_logs` to retrieve output. Keep the returned session and command IDs; do not invent or reuse IDs from another session.

### Screenshots: capture AND inspect

- The repository includes the Playwright screenshot utility `tools/screenshot.mjs`. From the repository root, run `node tools/screenshot.mjs 7 33 /tmp/neon-ashes.png`. Arguments are Kira's tile X, tile Y and output PNG path. Default capture is 412×892 at 2× device scale; use a fresh, explicit output path.
- A successful screenshot command only proves capture. It does **not** count as visual review. Open/inspect the actual PNG with an available image-viewing tool. Compare it side by side with `docs/reference.png` when reviewing street art. If the image is inside a Vercel sandbox, transfer/encode the actual image and render it into the conversation for inspection; do not infer its appearance from logs, filenames, dimensions or a tiny uninspected thumbnail.
- For multiple screens, capture each separately and label the comparison. Record viewport, device scale, inspected images and limitations in the handover. Automated Chromium is not a substitute for the Gamemaker's mobile Brave/touch check.

1. Read `NOTES.md` for the compact source map, data contracts, shared-state caveats, test rules and current project/visual-review status.
2. Inspect only task-relevant implementation files. Code is authoritative if docs drift.
3. Start from latest `main`; use a scoped task branch/PR. Do not edit the separate `mobile-3d-game` project.
4. Runtime is vanilla JS using native ES modules; `index.html` loads only `js/main.js`. Import every cross-file name explicitly. Never reassign an imported binding; add a setter in its owner.
5. Put mutable bindings in their primary owner files. Use `js/initialize.js` as the explicit startup composition root; register domain subscribers and browser listeners only through named, idempotent initialisers. Avoid startup side effects during script evaluation.
6. Modules may import each other in cycles, so only `config.js`, `events.js` and `district-data.js` values may be used while a module is being evaluated.
7. Preserve stable IDs for districts, relays, hostile instances, buildings, exits and loot; saves are keyed by district ID.
8. Keep district content, exit rules and chapter milestones in `districts.js`; do not duplicate counts/positions/labels or use array positions as identity.
9. Keep drawing separate from gameplay/state mutation. Use domain events for gameplay facts; `progression.js` owns local rewards, `districts.js` owns area/chapter transitions and `quests.js` owns configured objectives/rewards. Use the narrowest matching `draw-*.js` file.
10. New gameplay/runtime JS file: import it, then update `sw.js` `ASSETS` and `NOTES.md`. Development-only pages under `/tools` use a separate browser entry point and stay out of the game service-worker precache.
11. Update `NOTES.md` with relevant architectural/data/save/control/progression/loading/validation changes. Keep it compact and AI-oriented.
12. Run `npm test` and `npm run validate:assets`; CI also installs Chromium and runs the browser integration suite. Test the Vercel preview in mobile Brave for affected flows because automated Chromium cannot replace real-device touch validation.
13. For visual work, follow the current reference constraints and review requirements in `NOTES.md`. Capture and inspect screenshots; a successful capture alone is not visual review. Portrait is the required review orientation; landscape compatibility is out of scope unless the Gamemaker changes that decision. Do not begin additional roadmap work without an explicit task from the Gamemaker.
