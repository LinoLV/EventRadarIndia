import type { EventSubmission } from '../types/event';
import { REPO, SUBMISSION_ENDPOINT } from './config';
import { buildPrefilledIssueUrl } from './submission';

export type SubmitResult =
  | { ok: true; mode: 'worker'; issueUrl?: string; issueNumber?: number }
  | { ok: true; mode: 'manual'; issueUrl: string }
  | { ok: false; error: string; errors?: Record<string, string> };

export async function submitEvent(
  submission: EventSubmission,
  meta: { honeypot: string; startedAt: number },
): Promise<SubmitResult> {
  if (!SUBMISSION_ENDPOINT) {
    try {
      return { ok: true, mode: 'manual', issueUrl: buildPrefilledIssueUrl(REPO, submission) };
    } catch {
      return { ok: false, error: 'Could not build the submission link. Check your network settings and try again.' };
    }
  }

  try {
    const response = await fetch(`${SUBMISSION_ENDPOINT}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submission,
        website: meta.honeypot,
        startedAt: meta.startedAt,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      issueUrl?: string;
      issueNumber?: number;
      error?: string;
      errors?: Record<string, string>;
    };

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || 'The submission service could not accept this event. Please try again.',
        errors: data.errors,
      };
    }
    return { ok: true, mode: 'worker', issueUrl: data.issueUrl, issueNumber: data.issueNumber };
  } catch {
    return { ok: false, error: 'Network error. Check your connection and try again.' };
  }
}

export function openExternal(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
