// client/scripts/update-version.js
// Auto-increments client semantic version (version.json + package.json) on every commit.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '..');
const versionFilePath = path.join(clientRoot, 'version.json');
const pkgFilePath = path.join(clientRoot, 'package.json');

const args = new Set(process.argv.slice(2));
const isPreCommit = args.has('--pre-commit');
const isDryRun = args.has('--dry-run');
const isSyncOnly = args.has('--sync-only') || args.has('--no-increment');

const rawBump = (
  args.has('--major')
    ? 'major'
    : args.has('--minor')
      ? 'minor'
      : args.has('--patch')
        ? 'patch'
        : process.env.COMMIT_BUMP || 'patch'
)
  .trim()
  .toLowerCase();

function parseSemVer(str, fallback = { major: 2, minor: 39, patch: 5 }) {
  const m = String(str || '').trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return { ...fallback };
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

let prev = {
  version: '2.39.5',
  major: 2,
  minor: 39,
  patch: 5,
  expectedCommitCount: 0,
  commit: 'dev',
  date: new Date().toISOString().slice(0, 10),
};

try {
  if (fs.existsSync(versionFilePath)) {
    const parsed = JSON.parse(fs.readFileSync(versionFilePath, 'utf8'));
    const sv = parseSemVer(parsed.version, {
      major: Number(parsed.major ?? 2),
      minor: Number(parsed.minor ?? 39),
      patch: Number(parsed.patch ?? 5),
    });
    prev = { ...prev, ...parsed, ...sv };
  }
} catch (err) {
  console.warn('[Version] Could not read existing version.json, using default:', err.message);
}

let currentCommits = 0;
let commit = prev.commit || 'dev';
let date = new Date().toISOString().slice(0, 10);

try {
  currentCommits = Number(
    execSync('git rev-list --count HEAD', {
      cwd: clientRoot,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
  ) || 0;
} catch {
  // .git unavailable
}

try {
  commit =
    execSync('git rev-parse --short HEAD', {
      cwd: clientRoot,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim() || commit;
} catch {
  // .git unavailable
}

let { major, minor, patch } = prev;

if (!isSyncOnly) {
  if (rawBump === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (rawBump === 'minor') {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }
}

const nextVersion = `${major}.${minor}.${patch}`;
const expectedCommitCount = isPreCommit
  ? currentCommits > 0
    ? currentCommits + 1
    : (Number(prev.expectedCommitCount) || 0) + 1
  : currentCommits || Number(prev.expectedCommitCount) || 0;

const nextInfo = {
  version: nextVersion,
  major,
  minor,
  patch,
  expectedCommitCount,
  commit,
  date,
  updatedAt: new Date().toISOString(),
};

if (isDryRun) {
  console.log(`[Version][dry-run] Would bump client to v${nextVersion} (expectedCommitCount=${expectedCommitCount})`);
  console.log(JSON.stringify(nextInfo, null, 2));
  process.exit(0);
}

fs.writeFileSync(versionFilePath, `${JSON.stringify(nextInfo, null, 2)}\n`, 'utf8');

if (fs.existsSync(pkgFilePath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgFilePath, 'utf8'));
  if (pkg.version !== nextVersion) {
    pkg.version = nextVersion;
    fs.writeFileSync(pkgFilePath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  }
}

console.log(`[Version] Bumped client to v${nextVersion} (expectedCommitCount=${expectedCommitCount})`);
