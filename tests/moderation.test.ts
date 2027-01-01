import { describe, expect, it } from 'vitest';
import { EVENT_LABELS, planModeration } from '../scripts/lib/moderation';

describe('moderation label workflow', () => {
  it('uses the agreed label names', () => {
    expect([...EVENT_LABELS]).toEqual([
      'event-submission',
      'needs-review',
      'approved',
      'rejected',
      'duplicate',
    ]);
  });

  it('does nothing for unrelated labels', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'documentation',
      existingLabels: ['event-submission', 'needs-review'],
      prNumber: 7,
    });
    expect(plan.addLabels).toEqual([]);
    expect(plan.removeLabels).toEqual([]);
    expect(plan.comment).toBeNull();
    expect(plan.close).toBe(false);
  });

  it('approval removes needs-review and tells the moderator to merge', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'approved',
      existingLabels: ['event-submission', 'needs-review'],
      prNumber: 7,
    });
    expect(plan.removeLabels).toEqual(['needs-review', 'rejected']);
    expect(plan.close).toBe(false);
    expect(plan.comment).toMatch(/merge/i);
    expect(plan.addLabels).not.toContain('needs-review');
  });

  it('rejection closes the pull request and revokes approval', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'rejected',
      existingLabels: ['event-submission', 'needs-review', 'approved'],
      prNumber: 9,
    });
    expect(plan.close).toBe(true);
    expect(plan.removeLabels).toEqual(expect.arrayContaining(['needs-review', 'approved']));
    expect(plan.comment).toMatch(/rejected/i);
  });

  it('duplicate label only adds a note', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'duplicate',
      existingLabels: ['event-submission', 'needs-review'],
      prNumber: 10,
    });
    expect(plan.comment).toMatch(/duplicate/i);
    expect(plan.close).toBe(false);
    expect(plan.removeLabels).toEqual([]);
  });

  it('requesting changes after approval revokes the approval', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'needs-review',
      existingLabels: ['event-submission', 'approved'],
      prNumber: 11,
    });
    expect(plan.removeLabels).toEqual(['approved']);
    expect(plan.addLabels).not.toContain('approved');
    expect(plan.comment).toMatch(/changes/i);
  });

  it('adding event-submission queues a PR for review', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'event-submission',
      existingLabels: [],
      prNumber: 12,
    });
    expect(plan.addLabels).toEqual(['needs-review']);
    expect(plan.removeLabels).toEqual([]);
  });

  it('does not re-queue an already decided PR', () => {
    const plan = planModeration({
      action: 'labeled',
      label: 'event-submission',
      existingLabels: ['approved'],
      prNumber: 13,
    });
    expect(plan.addLabels).toEqual([]);
    expect(plan.comment).toBeNull();
  });

  it('unlabeling approved does not auto-approve or reopen anything', () => {
    const plan = planModeration({
      action: 'unlabeled',
      label: 'approved',
      existingLabels: ['event-submission', 'needs-review', 'rejected'],
      prNumber: 14,
    });
    expect(plan.addLabels).toEqual([]);
    expect(plan.close).toBe(false);
    expect(plan.removeLabels).toEqual([]);
    expect(plan.comment).toMatch(/rejected/i);
  });

  it('unlabeling other labels is a no-op', () => {
    const plan = planModeration({
      action: 'unlabeled',
      label: 'duplicate',
      existingLabels: ['event-submission', 'needs-review'],
      prNumber: 15,
    });
    expect(plan).toMatchObject({ addLabels: [], removeLabels: [], comment: null, close: false });
  });
});
