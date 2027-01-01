import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function repoPath(path: string): string {
  return resolve(ROOT, path);
}

function readRepo(path: string): string {
  return readFileSync(repoPath(path), 'utf8');
}

type Workflow = {
  name?: string;
  on: Record<string, unknown> | string[];
  permissions?: Record<string, string>;
  jobs: Record<
    string,
    {
      permissions?: Record<string, string>;
      if?: string;
      steps: { name?: string; uses?: string; run?: string; if?: string; env?: Record<string, string>; with?: Record<string, unknown> }[];
    }
  >;
};

function loadWorkflow(path: string): Workflow {
  return parse(readRepo(path)) as Workflow;
}

const VALIDATE = loadWorkflow('.github/workflows/validate-event.yml');
const PROCESS = loadWorkflow('.github/workflows/process-event-submission.yml');
const DEPLOY = loadWorkflow('.github/workflows/deploy.yml');

function allSteps(wf: Workflow) {
  return Object.values(wf.jobs).flatMap((j) => j.steps);
}

function runText(wf: Workflow): string {
  return allSteps(wf)
    .map((s) => s.run ?? '')
    .join('\n');
}

describe('workflow files exist and parse', () => {
  it.each([
    '.github/workflows/validate-event.yml',
    '.github/workflows/process-event-submission.yml',
    '.github/workflows/deploy.yml',
  ])('%s is valid YAML with jobs', (path) => {
    expect(existsSync(repoPath(path))).toBe(true);
    const wf = loadWorkflow(path);
    expect(wf.name).toBeTruthy();
    expect(Object.keys(wf.jobs).length).toBeGreaterThan(0);
  });
});

describe('process-event-submission.yml', () => {
  it('runs on event submission issues only (opened or labelled)', () => {
    const on = PROCESS.on as { issues?: { types?: string[] } };
    expect(on.issues?.types).toEqual(expect.arrayContaining(['opened', 'labeled']));
    const job = PROCESS.jobs.process;
    expect(job.if).toContain("github.event.action == 'opened'");
    expect(job.if).toContain("github.event.label.name == 'event-submission'");
  });

  it('requests only the permissions it needs', () => {
    expect(PROCESS.permissions).toEqual({
      contents: 'write',
      'pull-requests': 'write',
      issues: 'write',
    });
  });

  it('validates the submission and opens a PR into main from a new branch', () => {
    const text = runText(PROCESS);
    expect(text).toContain('npx tsx scripts/process-submission.ts');
    expect(text).toContain('git checkout -b');
    expect(text).toContain('git push origin');
    expect(text).toContain('gh pr create');
    expect(text).toContain('--base main');
    expect(text).toContain('--body-file .submission/pr-body.md');
    expect(text).toContain('--label event-submission');
    expect(text).toContain('--label needs-review');
  });

  it('never pushes to main and does not use pull_request_target', () => {
    expect(runText(PROCESS)).not.toContain('git push origin HEAD:main');
    expect(runText(PROCESS)).not.toContain('git push origin main');
    const raw = readRepo('.github/workflows/process-event-submission.yml');
    expect(raw).not.toContain('pull_request_target');
  });

  it('handles invalid and duplicate submissions with comments and labels', () => {
    const text = runText(PROCESS);
    expect(text).toContain('.submission/error.md');
    expect(text).toContain('--add-label duplicate');
    expect(text).toContain('--add-label needs-review');
    expect(text).toContain('git ls-remote');
    expect(allSteps(PROCESS).some((s) => s.name === 'Ensure labels exist')).toBe(true);
  });
});

describe('validate-event.yml', () => {
  it('runs on pull requests including label changes', () => {
    const on = VALIDATE.on as { pull_request?: { types?: string[] } };
    expect(on.pull_request?.types).toEqual(
      expect.arrayContaining(['opened', 'synchronize', 'reopened', 'labeled', 'unlabeled']),
    );
  });

  it('has read-only contents and cannot write to main', () => {
    expect(VALIDATE.permissions).toEqual({
      contents: 'read',
      'pull-requests': 'write',
      issues: 'write',
    });
    expect(runText(VALIDATE)).not.toContain('git push');
  });

  it('validates event files and applies moderation labels', () => {
    const text = runText(VALIDATE);
    expect(text).toContain('npx tsx scripts/validate-pr.ts');
    expect(text).toContain('npx tsx scripts/pr-labels.ts');
    expect(text).toContain('npx tsx scripts/moderation-label.ts');
    expect(allSteps(VALIDATE).some((s) => s.if?.includes('steps.validate.outcome'))).toBe(true);
  });

  it('does not auto-approve submissions', () => {
    const text = runText(VALIDATE);
    expect(text).not.toContain('--add-label approved');
    expect(text).not.toContain('--add-label "approved"');
    const labels = readRepo('scripts/pr-labels.ts');
    expect(labels).not.toContain("toAdd.push('approved')");
  });
});

describe('deploy.yml', () => {
  it('deploys on push to main and on manual runs', () => {
    const on = DEPLOY.on as { push?: { branches?: string[] }; workflow_dispatch?: unknown };
    expect(on.push?.branches).toEqual(['main']);
    expect(on.workflow_dispatch).toBeDefined();
  });

  it('uses least privilege per job', () => {
    expect(DEPLOY.permissions).toEqual({ contents: 'read' });
    expect(DEPLOY.jobs.build.permissions).toEqual({ contents: 'write' });
    expect(DEPLOY.jobs.deploy.permissions).toEqual({ pages: 'write', 'id-token': 'write' });
  });

  it('promotes pending events, validates data, builds and deploys Pages', () => {
    const text = runText(DEPLOY);
    expect(text).toContain('npx tsx scripts/promote-events.ts');
    expect(text).toContain('npx tsx scripts/validate-events.ts');
    expect(text).toContain('npx tsx scripts/generate-seo.ts');
    expect(text).toContain('npm test');
    expect(text).toContain('npm run build');
    expect(text).toContain('cp dist/index.html dist/404.html');
    expect(text).toContain('touch dist/.nojekyll');
    expect(allSteps(DEPLOY).some((s) => s.uses?.startsWith('actions/upload-pages-artifact@'))).toBe(true);
    expect(allSteps(DEPLOY).some((s) => s.uses?.startsWith('actions/deploy-pages@'))).toBe(true);
    expect(allSteps(DEPLOY).some((s) => s.uses?.startsWith('actions/configure-pages@'))).toBe(true);
  });

  it('passes the site URL and base path to the build', () => {
    const build = Object.values(DEPLOY.jobs)
      .flatMap((j) => j.steps)
      .find((s) => s.run === 'npm run build');
    expect(build?.env?.VITE_BASE_PATH).toBeTruthy();
    expect(build?.env?.VITE_SITE_URL).toBeTruthy();
    expect(build?.env?.VITE_SUBMISSION_ENDPOINT).toBeTruthy();
  });
});

describe('action pinning and secrets', () => {
  const ALL = [...allSteps(VALIDATE), ...allSteps(PROCESS), ...allSteps(DEPLOY)];

  it('pins every third-party action to an exact version tag', () => {
    const uses = ALL.map((s) => s.uses).filter((u): u is string => Boolean(u));
    expect(uses.length).toBeGreaterThan(3);
    for (const u of uses) {
      expect(u, u).toMatch(/^[\w.-]+\/[\w.-]+@v\d+\.\d+\.\d+$/);
      expect(u).not.toMatch(/@(main|master|HEAD)$/);
    }
  });

  it('never references a personal access token or hardcoded credential', () => {
    for (const path of [
      '.github/workflows/validate-event.yml',
      '.github/workflows/process-event-submission.yml',
      '.github/workflows/deploy.yml',
    ]) {
      const raw = readRepo(path);
      expect(raw, path).not.toMatch(/ghp_[A-Za-z0-9]{20,}/);
      expect(raw, path).not.toMatch(/github_pat_[A-Za-z0-9_]{20,}/);
    }
    expect(readRepo('.github/workflows/validate-event.yml')).toContain('secrets.GITHUB_TOKEN');
    expect(readRepo('.github/workflows/process-event-submission.yml')).toContain('secrets.GITHUB_TOKEN');
    expect(readRepo('.github/workflows/deploy.yml')).not.toContain('secrets.GITHUB_TOKEN');
  });

  it('frontend code never contains a token or secret', () => {
    for (const path of ['src/lib/config.ts', 'src/lib/api.ts', 'src/pages/SubmitPage.tsx']) {
      const raw = readRepo(path);
      expect(raw, path).not.toMatch(/ghp_|github_pat_|GITHUB_TOKEN|Authorization/i);
    }
    const config = readRepo('src/lib/config.ts');
    const vars = [...config.matchAll(/import\.meta\.env\.(VITE_[A-Z_]+)/g)].map((m) => m[1]);
    expect(vars.sort()).toEqual(['VITE_GITHUB_REPO', 'VITE_SITE_URL', 'VITE_SUBMISSION_ENDPOINT']);
  });

  it('the worker keeps the GitHub token as an environment secret and calls the issues API only', () => {
    const worker = readRepo('worker/src/index.js');
    expect(worker).not.toMatch(/ghp_|github_pat_/);
    expect(worker).toContain('env.GITHUB_TOKEN');
    expect(worker).toContain('https://api.github.com/repos/');
    expect(worker).toContain('/issues');
    expect(worker).toContain('Authorization: `Bearer ${env.GITHUB_TOKEN}`');
    expect(worker).not.toContain('/pulls');
    expect(worker).not.toContain('/git/');
    expect(worker).not.toContain('/merge');
  });
});

describe('templates and docs', () => {
  it('provides a pull request template with the moderation checklist', () => {
    const tpl = readRepo('.github/pull_request_template.md');
    expect(tpl).toContain('approved');
    expect(tpl).toContain('needs-review');
    expect(tpl).toContain('pending-events/');
  });

  it('provides a report issue template', () => {
    expect(existsSync(repoPath('.github/ISSUE_TEMPLATE/report.yml'))).toBe(true);
    const tpl = readRepo('.github/ISSUE_TEMPLATE/report.yml');
    expect(tpl).toContain('labels: ["report"]');
  });

  it('has a non-empty README with the key sections', () => {
    const readme = readRepo('README.md');
    for (const section of [
      'How anonymous submissions work',
      'GitHub Pages',
      'GitHub Actions',
      'How admins review and approve events',
      'How to add events manually',
      'How to contribute',
    ]) {
      expect(readme.toLowerCase(), section).toContain(section.toLowerCase());
    }
  });
});
