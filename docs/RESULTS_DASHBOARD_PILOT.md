# Can a receiver explain why a Codex case closed?

Two independent agent reviewers each assessed four fictional handoffs after reload. All eight first answers gave the correct disposition. With the new results view, all four answers also explained the evidence required for that disposition. With alpha.17, three of four did. The missing fact was whether the receiver had independently pinned the case baseline.

## Results

Times are seconds from opening the prepared result to submitting the first explanation. Each cell represents one review. A and B are the two reviewers. The table rounds each time to one decimal place. The medians below use the original times.

| Case | Correct disposition and reason | Released alpha.17 | New dashboard |
| --- | --- | ---: | ---: |
| Sender repair history omitted | Resolved. The decision, follow-up, receipts and receiver pin verify. Who repaired the file is unknown. | A · 54.5 s, pin omitted | B · 13.0 s, complete |
| Original receipt altered | Open. The original `after.md` digest differs from the manifest, even though the follow-up passes. | B · 14.2 s, complete | A · 23.6 s, complete |
| Conflicting receiver pin | Open. The receiver pinned a different baseline. The sender’s closure and passing follow-up cannot close this case here. | A · 25.7 s, complete | B · 10.0 s, complete |
| Sender repair history shared | Resolved. The sender reported a repair and closure. The receiver checked the current receipts, decision, follow-up and matching pin. | B · 29.4 s, complete | A · 14.2 s, complete |

Median time to a first answer was **27.5 seconds on alpha.17** and **13.6 seconds on the new dashboard**. Among explanations that met the full rubric, the medians were 25.7 seconds for three alpha.17 answers and 13.6 seconds for four new-dashboard answers. Both reviewers kept both blocked cases open. The interface for this exercise was read-only, so the study measured incorrect closure recommendations. Actual closure behavior is covered separately by the [browser tests](../tests/browser/handoff.test.mjs).

## What the reviewers used

On the new view, reviewers could read the saved decision, see which grant was supplied in the correction, and compare the manifest checks and receiver pin in one table. On the released view, both used a screenshot to identify the selected decision because the text rendering of the form listed all options. Opening the follow-up grants disclosure through the review tool initially returned only its heading. One reviewer could see the sender’s pinned baseline on the altered case but had difficulty establishing what the receiver had checked.

The new view took longer for the altered-original case. Both explanations correctly identified the failing file. A useful next usability test is to ask an engineer to locate the **first failed file**, its expected and received digests, and the action it prevents. Time that task before deciding whether to move the failed digest higher in the case.

## How the comparison worked

Each trial began in an empty Chromium profile. The facilitator imported the designated pin through the dashboard, imported the fictional case, then reloaded at the same origin. Preparation took 0.4–0.8 seconds per profile and was excluded from review time. Each reviewer saw each scenario once. A started on the released interface and B on the candidate. The version alternated on each round. Reviewers could read the rendered case, examine a screenshot and expand visible evidence. A separate scorer saw anonymous first answers and the predefined rubric, with interface and timing hidden. [Seven-scenario key](codex-handoff/facilitator/outcomes.json)

For a resolved case, the rubric required the original missing read/write grant, its correction, the saved decision and its connection to the runs, retained receipt checks, the receiver’s matching pin and accurate attribution of sender history. For a blocked case it required the specific receipt or pin failure and an explanation of why the sender’s closure could not override it.

These timings describe two agents using a text-and-screenshot interface on preloaded fictional cases. Human review time, onboarding and repeated use on a team’s own records remain unmeasured.
