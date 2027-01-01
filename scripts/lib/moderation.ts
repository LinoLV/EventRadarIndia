export type LabelAction = 'labeled' | 'unlabeled';

export interface ModerationInput {
  action: LabelAction;
  label: string;
  existingLabels: string[];
  prNumber: number;
}

export interface ModerationPlan {
  addLabels: string[];
  removeLabels: string[];
  comment: string | null;
  close: boolean;
  reason: string;
}

export const EVENT_LABELS = ['event-submission', 'needs-review', 'approved', 'rejected', 'duplicate'] as const;

export function planModeration(input: ModerationInput): ModerationPlan {
  const { action, label, existingLabels, prNumber } = input;
  const has = (l: string) => existingLabels.includes(l);
  const plan: ModerationPlan = {
    addLabels: [],
    removeLabels: [],
    comment: null,
    close: false,
    reason: 'No action for this label event.',
  };

  if (action === 'labeled') {
    if (label === 'approved') {
      plan.removeLabels = ['needs-review', 'rejected'];
      if (!has('event-submission')) plan.addLabels.push('event-submission');
      plan.comment =
        `Approved by a moderator. Removing \`needs-review\`.\n\n` +
        `Merge this pull request to publish the event on EventRadarIndia. The deploy workflow publishes it after the merge.`;
      plan.reason = 'PR approved: clear needs-review, ready to merge.';
      return plan;
    }
    if (label === 'rejected') {
      plan.removeLabels = ['needs-review', 'approved'];
      plan.close = true;
      plan.comment =
        `This submission was rejected by a moderator, so PR #${prNumber} is closed.\n\n` +
        `If this was a mistake, remove the \`rejected\` label and reopen the pull request.`;
      plan.reason = 'PR rejected: close pull request.';
      return plan;
    }
    if (label === 'duplicate') {
      plan.comment =
        'This event looks like a duplicate. If it is actually a new event, a moderator can remove the `duplicate` label and approve the pull request.';
      plan.reason = 'Duplicate label added: notify.';
      return plan;
    }
    if (label === 'needs-review') {
      if (has('approved')) {
        plan.removeLabels = ['approved'];
        plan.comment = 'A moderator requested changes. The `approved` label was removed until the changes are reviewed.';
        plan.reason = 'Changes requested after approval: revoke approval.';
        return plan;
      }
      plan.comment = 'This pull request is waiting for moderator review.';
      plan.reason = 'Needs review: notify.';
      return plan;
    }
    if (label === 'event-submission') {
      if (!has('needs-review') && !has('approved') && !has('rejected')) {
        plan.addLabels = ['needs-review'];
        plan.comment = 'Event submission received. A moderator will review this pull request.';
        plan.reason = 'Submission label added: queue for review.';
        return plan;
      }
    }
    return plan;
  }

  if (label === 'approved' && has('rejected')) {
    plan.comment = 'Note: this pull request is still labelled `rejected`.';
    plan.reason = 'Approval removed while rejected.';
    return plan;
  }
  return plan;
}
