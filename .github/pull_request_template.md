## EventRadarIndia pull request

### What does this change do?

<!-- One or two sentences. Example: "Adds the event file for Kochi Winter Carnival." -->

### Event submission checklist

Complete this section for event pull requests:

- [ ] The event file is in `pending-events/<id>.json` (bot submissions) or `src/data/events/<id>.json` (manual additions by a maintainer).
- [ ] The file name matches the `id` field.
- [ ] Event name, city, state, dates, venue and category are correct.
- [ ] The registration or ticket link works and points to the event.
- [ ] The event is real, not spam, and not a duplicate of an existing listing.
- [ ] No email address is present in the event JSON file.
- [ ] The description has no personal attacks, misinformation or misleading claims.

### Moderator review

- [ ] Add the `approved` label when the event is ready to publish.
- [ ] Add `rejected` to close the pull request, or `needs-review` to request changes.
- [ ] Add `duplicate` when the event already exists.
- [ ] Merge only approved pull requests. Merged events are published by the deploy workflow.

### Non-event changes

For website, workflow or documentation changes, event files are not required. Tests must pass.
