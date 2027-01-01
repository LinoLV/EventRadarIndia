export const REPO: string = import.meta.env.VITE_GITHUB_REPO || 'eventradarindia/eventradarindia';

export const SUBMISSION_ENDPOINT: string = (import.meta.env.VITE_SUBMISSION_ENDPOINT || '').replace(/\/+$/, '');

export const SITE_URL: string = (import.meta.env.VITE_SITE_URL || '').replace(/\/+$/, '');

export const GITHUB_REPO_URL = `https://github.com/${REPO}`;
