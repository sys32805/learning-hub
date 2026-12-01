# 01 - Git and GitHub essentials

**Hands-on course:** [skills-introduction-to-github](https://github.com/sys32805/learning-hub/tree/main/01-github/skills-introduction-to-github) (GitHub Skills exercise, the course material is copied from GitHub).
**Related:** [CI/CD and cloud](11-devops/ci-cd-and-cloud.md)

Senior engineers are expected to work with Git confidently: branching, reviewing, resolving conflicts and recovering from mistakes.

## 1. Daily commands
```bash
git status                      # what changed
git diff / git diff --staged
git add -p                      # stage chosen hunks
git commit -m "Fix leave balance rounding"
git switch -c feature/payment-retry
git pull --rebase               # update your branch without merge commits
git push -u origin feature/payment-retry
git log --oneline --graph --decorate -20
```

## 2. Merge vs rebase
- **merge** keeps history as it happened and adds a merge commit.
- **rebase** replays your commits on top of another branch for a linear history. Never rebase commits that others already pulled.
- **squash merge** turns a PR into one commit on `main`. A clean history, but loses the individual commits.

## 3. Undo and recover
| Situation | Command |
|-----------|---------|
| Discard local edits to a file | `git restore file` |
| Unstage | `git restore --staged file` |
| Fix the last commit message or add a file | `git commit --amend` (only if not pushed) |
| Undo a pushed commit safely | `git revert <sha>` (creates an opposite commit) |
| Move the branch back (local only) | `git reset --soft HEAD~1` keeps changes, `--hard` discards them |
| Find a lost commit | `git reflog` then `git switch -c rescue <sha>` |
| Save work temporarily | `git stash` / `git stash pop` |
| Copy one commit to this branch | `git cherry-pick <sha>` |
| Find the commit that broke something | `git bisect start`, `git bisect bad`, `git bisect good <sha>` |

## 4. Resolving conflicts
1. `git pull --rebase` (or merge) stops at the conflict.
2. Open the files, find `<<<<<<<`, `=======`, `>>>>>>>`, decide the final content.
3. `git add file`, then `git rebase --continue` (or commit for a merge).
4. Run the tests before pushing.

## 5. Branching models
- **Trunk-based:** short-lived branches (under 2 days) merged to `main` often, with feature flags. Best for fast delivery.
- **Git Flow:** `develop`, `release`, `hotfix` branches. Fits scheduled, versioned releases.
- Protect `main`: required reviews, passing CI, no force-push.

## 6. Good pull requests
- Small (under about 400 changed lines), one purpose, clear title and description (why, what, how tested).
- Link the ticket. Add screenshots or logs where useful.
- Respond to review comments promptly. Review others' PRs for correctness, tests, naming, security, and performance.

## 7. Good commit messages
```text
Short summary in the imperative (under 72 chars)

Why the change was needed and anything non-obvious. Reference the ticket: PORTAL-123.
```

## 8. Safety habits
- Never commit secrets. Use `.gitignore` and a scanner (gitleaks). If one leaks, **rotate it**.
- Don't commit build output or IDE files.
- Use SSH keys or personal access tokens, never your account password.
- Prefer `--force-with-lease` over `--force` if you must force-push your own branch.
