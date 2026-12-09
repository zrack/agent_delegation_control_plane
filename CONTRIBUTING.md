# Contributing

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
