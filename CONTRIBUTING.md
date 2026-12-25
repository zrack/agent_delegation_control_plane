# Contributing

## Start from a clean checkout

Use Python 3.11+ and Node 22+. CI uses Python 3.12 and Node 22. The basic checks require a local loopback port and work without extra packages, provider credentials, Docker or a model call.

```sh
git clone https://github.com/zrack/agent_delegation_control_plane.git
cd agent_delegation_control_plane
git rev-parse HEAD
python3 --version
node --version
python3 scripts/check.py
```

To run the local viewer, use `python3 scripts/serve.py` and open [the dashboard](http://127.0.0.1:48731/). The [alpha.18 walkthrough](docs/ALPHA_REVIEW.md#review-a-resolved-case-and-a-blocked-case-after-reload) uses the release download. You can also generate the smaller fictional Codex handoff kit offline. Choose a new output directory for each build.

```sh
python3 scripts/build_codex_handoff.py --output output/handoff
kit=output/handoff/adcp-codex-handoff-demo
node scripts/verify-case.mjs --json --case "$kit/cases/history-on.json" --workflow 'Follow-up review' --baseline-dir "$kit/receiver-baselines/matching"
node scripts/verify-case.mjs --json --case "$kit/cases/altered-original.json" --workflow 'Follow-up review' --baseline-dir "$kit/receiver-baselines/matching"
```

Expect `resolved` and exit 0 first. The **last command deliberately exits 1** with `open-blocked` and `original-receipt-mismatch` for `after.md`. Exit 2 means invalid input. The browser uses `pins/matching` while the CLI reads `receiver-baselines/matching`. [More cases](docs/CODEX_HANDOFF.md#verify-the-case-offline)

## Coordinate a change

1. Choose a [build plan task](BUILD_PLAN.md) and read the [shared instructions](AGENTS.md). Check [issues](https://github.com/zrack/agent_delegation_control_plane/issues) and [PRs](https://github.com/zrack/agent_delegation_control_plane/pulls) for the ID. Use an existing discussion or [propose a change](https://github.com/zrack/agent_delegation_control_plane/issues/new?template=change_proposal.yml) with scope, intended files, owner and acceptance criteria. Keep participant records and security details private.
2. Branch from current public `main`. For example, use `git switch -c feature/p2-receipt-comparison` in a fresh checkout. Push to your fork if you lack write access. Assign each writer one task and a separate checkout. Agree on the interface before splitting related changes. Have a separate reviewer derive expectations from the rule or fictional key.
3. With Claude, Grok, Gemini, Codex or another tool, explicitly supply [AGENTS.md](AGENTS.md) and the [task brief](AGENTS.md#copyable-task-brief). The short [Claude](CLAUDE.md), [Grok](GROK.md) and [Gemini](GEMINI.md) files all point there. A client may need those files attached manually. Share only approved public source at the same revision. Keep credentials and push access with the authorized contributor.
4. Open one focused PR against public `main`. Link the task and issue, include the [handoff](AGENTS.md#handoff) and explain any remaining limits. On a transfer, leave the branch, tested commit and next action in the discussion. Keep live assignments in GitHub so parallel writers can see them.

## Checks for your change

| Change | Focused check in addition to `python3 scripts/check.py` |
| --- | --- |
| Receipt display or review behavior | `node --test tests/evaluator/codex-inspection.test.mjs tests/evaluator/review.test.mjs` and [Chromium acceptance](tests/browser/README.md) |
| Exercise or scoring | `node --test tests/evaluator/codex-handoff.test.mjs` and `python3 -m unittest discover -s tests/evaluator -p 'test_*_pilot.py' -v`. Replay any new exercise separately. The [edit-and-test exercise](docs/reviewer-pilot/edit-test/FACILITATOR.md#replay-without-a-reviewer) lists its replay commands. |
| Edit-and-test evidence or CLI | `node --test tests/evaluator/edit-test-import.test.mjs tests/evaluator/edit-test-grants.test.mjs tests/evaluator/validate-capture.test.mjs` |
| Dashboard, navigation or persistence | Follow [browser setup](tests/browser/README.md), then run `python3 tests/browser/run.py`. Check reload in fresh profiles. |
| Documentation or handoffs | Check local links and anchors, then follow changed commands from a fresh checkout. |

Register new offline test groups in [scripts/check.py](scripts/check.py). New viewer modules need an explicit entry in the [asset allowlist](scripts/serve.py) and [server coverage](tests/evaluator/test_server.py). Keep contributor documents outside that allowlist.

Use fictional examples and preserve the evaluator's explicit uncertainty, deterministic action-time checks and exact action/resource semantics. Review architecture and source before changing a boundary. Keep source, documentation and editable/rendered diagrams consistent.

Run `python3 scripts/check.py`. If integration code changes, install the pinned optional dependencies and run the same checker with `--with-sdk` from that environment. These tests are offline; running a live model is a separate deliberate action requiring provider access and possible spending. Include the relevant test result and any unresolved limitation in a contribution.

For sandbox changes, build the digest-pinned image as described in the [pilot guide](experiments/sandbox-agent/README.md), then run `python scripts/check.py --with-sdk --with-sandbox`. This includes real Docker isolation tests and no model calls. Preserve the fixed Docker argument boundary and keep expected values independent of generated code.

Never commit local keys, real investigation exports, generated run directories or screenshots. Choose a public-safe author identity/email for commits. Repository publication, service deployment, license changes and private-data use require maintainer decisions.

## Independent verification

For an agent-authored behavior change, write down the expected result before testing the implementation. Derive it from an independent source, such as a reviewed rule, a hand-calculated value or a released answer key. Include a case that should pass and a plausible wrong result that the check must reject. If the behavior changes intentionally, explain the rule change in the pull request.

For example, an altered original receipt and a conflicting receiver pin both leave a Codex case open. A check that only asserts “open” would pass even if the dashboard gave the wrong reason. Use the [handoff answer key](docs/codex-handoff/facilitator/outcomes.json) to check which receipt failed or which pin conflicted, then verify that the reviewer cannot close the case after reload.

## Security checks

Use a separate environment so security tooling does not change the SDK environment:

```sh
python3 -m venv .venv/security
.venv/security/bin/python -m pip install --require-hashes --only-binary=:all: -r scripts/security/requirements.txt
.venv/security/bin/python scripts/security_check.py
.venv/security/bin/python -m unittest discover -s scripts/security -p 'test_*.py' -v
.venv/security/bin/python scripts/security_check.py --advisories
```

The first check runs offline secret-pattern detection with verification disabled and Python static security checks for medium/high findings. It scans tracked and nonignored candidate source in a temporary snapshot, not ignored local configuration or history. Candidate secret values are suppressed from output. Advisory checks query PyPI with dependency names/versions and fail when collection or network checks cannot complete; they never run a model. These checks do not replace review, JavaScript security analysis, credential rotation or a historical secret audit.

To check exact staged bytes before committing, opt in to the repository hook:

```sh
git config core.hooksPath scripts/hooks
export ADCP_SECURITY_PYTHON="$PWD/.venv/security/bin/python"
```

Keep that environment available when committing. Alternatively run the security checker with `--staged` explicitly. The hook checks the index, so cleaning only an unstaged working copy cannot hide a secret already staged. Hooks can be bypassed locally; required CI checks provide the shared gate. Never suppress a real credential as a false positive.

Both requirements files pin package versions and SHA-256 distribution hashes. Review dependency changes before merging; hashes establish correspondence, not package trust. Regenerate the security-tool lock after changing `scripts/security/requirements.in`, for example with `uv pip compile --python-version 3.12 --generate-hashes --no-header --no-annotate scripts/security/requirements.in -o scripts/security/requirements.txt`. For SDK updates, keep every resolved dependency pinned and hashed, test a fresh binary-only installation and run offline replay. Dependabot covers both Python directories and Actions; there is no automatic merge policy.

## Main branch

Open a pull request against `main` in the public repository, `zrack/agent_delegation_control_plane`. Branch protection requires `project-integrity` and `security` on a branch current with `main`. For dashboard changes, also verify that `browser-acceptance` passes on the commit being merged. The sole-maintainer configuration protects against force pushes and deletion and requires review conversations to be resolved. Add an independent approval requirement when a reviewer joins. Verify the hosted rules when changing repository policy. The original repository and private run evidence stay private.

The secret scanner examines every selected fixture. Five fictional JSON files contain known SHA-256 values or base64 receipts. The two handoff fixtures reproduce the alpha.15 public donor and matching capture. The producer examples use the digest of the fictional text recorded in their source record. The reviewed-fixtures registry binds each exact file to its complete set of entropy findings, including each location, detector and matched-value fingerprint. A new finding, another detector, another file or changed file bytes fails this check. Verify provenance and the decoded material before reviewing an exception. Scanner output containing candidate values stays local.
