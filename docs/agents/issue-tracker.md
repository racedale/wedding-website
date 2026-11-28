# Issue tracker: GitHub

Issues and specs live in GitHub Issues. Use `gh` from this clone. Before the first write, confirm the destination with `gh repo view --json nameWithOwner`.

## Ticket workflow

- Publish: `gh issue create --title "..." --body-file -`.
- Fetch: `gh issue view <number> --json number,title,body,labels,comments,state`.
- List: `gh issue list --state open`, with `--label` as needed.
- Triage: use the names in [triage-labels.md](triage-labels.md). **PRs as a request surface: no.**
- Close: record the outcome in an issue comment, then run `gh issue close <number>`.

## Relationships

- Parent: `gh issue create --parent <number>` or `gh issue edit <child> --parent <number>`.
- Blockers: `gh issue create --blocked-by <numbers>` or `gh issue edit <child> --add-blocked-by <numbers>`. A ticket is unblocked when every blocker is closed. Use `gh issue view <number> --json blockedBy` to check.
- If native relationships are unavailable, record `Part of #<parent>` or `Blocked by: #<number>` in the body.

## Wayfinding

- A map is a parent issue labelled `wayfinder:map`. Child issues use `wayfinder:<type>` and link to it as sub-issues.
- Frontier: inspect the map's open children in map order, skipping assigned children and children with open blockers.
- Claim: `gh issue edit <number> --add-assignee @me` before starting.
- Resolve: post the answer on the child, close it, and add a gist and link to the map's Decisions so far.
