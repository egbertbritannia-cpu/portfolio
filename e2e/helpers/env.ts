import path from 'node:path';

export interface E2EEnvConfig {
  baseUrl: string;
  apiUrl: string;
  repoRoot: string;
  e2eRoot: string;
  openSdlcRoot: string;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function getEnvConfig(): E2EEnvConfig {
  const e2eRoot = path.resolve(__dirname, '..');
  const repoRootRaw = process.env.E2E_REPO_ROOT?.trim();
  const repoRoot = repoRootRaw
    ? path.resolve(e2eRoot, repoRootRaw)
    : path.resolve(e2eRoot, '..');

  const baseUrl = stripTrailingSlash(process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5173');
  const apiUrl = stripTrailingSlash(process.env.E2E_API_URL ?? 'http://127.0.0.1:4000');

  const openSdlcRaw = process.env.E2E_OPEN_SDLC_ROOT?.trim();
  const openSdlcRoot = openSdlcRaw
    ? path.resolve(openSdlcRaw)
    : path.resolve('d:', 'project', 'open-sdlc-skills');

  return {
    baseUrl,
    apiUrl,
    repoRoot,
    e2eRoot,
    openSdlcRoot,
  };
}
