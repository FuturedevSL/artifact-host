# artifact-host

Self-hosted web pages for a classroom, published over MCP, with AI grading of Scratch and Python levels.

## Commands
- Install: `npm ci`
- Run locally: `npm start`
- Quick checks (before commit): `bash .github/scripts/ci.sh quick`
- Full checks (job `ci`): `bash .github/scripts/ci.sh full`
- Browser tests (CI job `browser`, needs Playwright): `npm run test:browser`

## Structure
- `src/`: server and MCP tools
- `apps/`: editors served to students
- `test/`: tests

## Git workflow
- Forge: GitHub. Remote: `origin`.
- Branches: `feat/*` and `fix/*` from `development`, PR into `development`; `hotfix/*` from `main`, PR into `main`; release = PR `development` → `main`, merge commit only.
- `main` and `development` are protected: no direct commits, no force push, no deletion; required check: `ci`.
- Versions are bumped only by `.github/workflows/version.yml`; files with the version: see `.github/version-files`.
- No packages. A server updates by running `install.sh` again (pulls `main`).
- Hooks in `.claude/` block commits when quick CI fails or the branch name is wrong, block pushes to protected branches and run full CI before finishing. In cloud sessions they also install dependencies at start and require the branch to be pushed at the end.
- Cloud sessions: reachable (GitHub).
