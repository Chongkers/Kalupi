# GitHub Issues

KALUPI tracks specs and tickets in `Chongkers/Kalupi`. Use the GitHub CLI and pass `--repo Chongkers/Kalupi` to issue commands.

**PRs as a request surface: no.**

## Ticket operations

- Read tickets with `gh issue view <number> --json number,title,body,labels,comments`.
- List tickets with `gh issue list --state open --json number,title,body,labels,comments` and apply filters as needed.
- Publish specs and tickets with `gh issue create --title "<title>" --body-file <path>`.
- Read `triage-labels.md` before changing labels. Use `gh issue edit <number> --add-label "<label>"` or `--remove-label "<label>"`.
- Post comments with `gh issue comment <number> --body-file <path>`. When closing, post the reason before running `gh issue close <number>`.

## Relationships and blockers

Use native GitHub sub-issues and dependencies. The GitHub API commands below take an issue's numeric database ID, which you can obtain with `gh api repos/Chongkers/Kalupi/issues/<number> --jq .id`.

- Attach a child with `gh api --method POST repos/Chongkers/Kalupi/issues/<parent>/sub_issues -F sub_issue_id=<child-id>`. If that feature is unavailable, add `Part of #<parent>` to the child body and link the child in the parent.
- Record a blocker with `gh api --method POST repos/Chongkers/Kalupi/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-id>`. If dependencies are unavailable, write `Blocked by: #<number>` near the top of the child body.
- Check open blockers with `gh api repos/Chongkers/Kalupi/issues/<number> --jq .issue_dependencies_summary.blocked_by` or check the linked issue states when the body records the blockers. A ticket is unblocked when every blocker is closed.

## Wayfinding

- Keep the map in an issue labeled `wayfinder:map` and attach child tickets in map order.
- Label each ticket with its `wayfinder:<type>` value, using `research`, `prototype`, `grilling`, or `task`.
- Pick the first open, unassigned, unblocked child in map order and claim it with `gh issue edit <number> --add-assignee @me`.
- Resolve the ticket by commenting with the answer, closing it, and adding the decision and ticket link to the map.
