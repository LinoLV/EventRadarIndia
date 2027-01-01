import { execSync } from 'node:child_process';
import { planModeration } from './lib/moderation';

function gh(args: string): void {
  execSync(`gh ${args}`, { stdio: 'inherit', env: process.env });
}

function main(): void {
  const prNumber = Number(process.env.PR_NUMBER || '0');
  const action = process.env.LABEL_ACTION === 'unlabeled' ? 'unlabeled' : 'labeled';
  const label = process.env.LABEL_NAME || '';
  const labels = (process.env.PR_LABELS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((l) => l !== label);

  if (!prNumber || !label) {
    console.log('PR_NUMBER and LABEL_NAME are required. Nothing to do.');
    return;
  }

  const plan = planModeration({ action, label, existingLabels: labels, prNumber });
  console.log(`Moderation plan: ${plan.reason}`);

  for (const l of plan.addLabels) {
    try {
      gh(`pr edit ${prNumber} --add-label ${JSON.stringify(l)}`);
    } catch (e) {
      console.error(`Could not add label ${l}: ${(e as Error).message}`);
    }
  }
  for (const l of plan.removeLabels) {
    try {
      gh(`pr edit ${prNumber} --remove-label ${JSON.stringify(l)}`);
    } catch {
    }
  }
  if (plan.comment) {
    try {
      gh(`pr comment ${prNumber} --body ${JSON.stringify(plan.comment)}`);
    } catch (e) {
      console.error(`Could not comment: ${(e as Error).message}`);
    }
  }
  if (plan.close) {
    try {
      gh(`pr close ${prNumber}`);
    } catch (e) {
      console.error(`Could not close PR: ${(e as Error).message}`);
    }
  }
}

main();
