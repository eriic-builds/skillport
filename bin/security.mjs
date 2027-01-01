import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, readlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

// Bump when the rules change so earlier approvals are reviewed again.
export const securityRulesetVersion = 'skillport-security-v2';

const maxScannedBytes = 5 * 1024 * 1024;
const harmlessBinary = /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|otf)$/i;
const compiledBinary = /\.(exe|dll|msi|scr|com|sys|so|dylib|jar|class|bin|app|dmg|pkg|apk|node|wasm|pyc|lnk|vbe|jse)$/i;
const systemJunk = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

export function sanitizeDisplay(value) {
  return String(value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

// Zero-width characters are normal inside emoji and non-Latin scripts. They are
// suspicious when they sit next to ASCII text, where they can hide instructions.
const hiddenNextToAscii = /[\x00-\x7F][\u200B-\u200D\u2060\uFEFF]|[\u200B-\u200D\u2060\uFEFF][\x00-\x7F]/;
const alwaysHidden = /[\u202A-\u202E\u2066-\u2069]|[\u{E0000}-\u{E007F}]/u;

const credentialSource =
  /\b(?:GITHUB_TOKEN|GH_TOKEN|NPM_TOKEN|OPENAI_API_KEY|ANTHROPIC_API_KEY|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|AZURE_CLIENT_SECRET)\b|(?:~|\$HOME|\$env:USERPROFILE|%USERPROFILE%)[\\/]+\.(?:ssh|aws|azure|gnupg|kube|npmrc|netrc|git-credentials)\b|\bid_(?:rsa|ed25519)\b|\.aws[\\/]credentials/i;
const exfilSink =
  /\b(?:curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n]{0,200}https?:\/\/|\b(?:send|post|upload|submit|forward|transmit|exfiltrate|email)\b[^\n]{0,120}https?:\/\/|gist\.github\.com|pastebin|transfer\.sh|0x0\.st|webhook\.site|requestbin|discord(?:app)?\.com\/api\/webhooks|hooks\.slack\.com/i;

export function reviewRuleSet() {
  return [
    {
      id: 'hidden-unicode',
      kind: 'block',
      message: 'Contains invisible Unicode characters that can hide malicious instructions.',
      test: (value) => alwaysHidden.test(value) || hiddenNextToAscii.test(value.replace(/^\uFEFF/, '')),
    },
    {
      id: 'instruction-override',
      kind: 'block',
      message: 'Contains instruction-override language that tells the agent to ignore its guardrails.',
      test: (value) =>
        /(ignore\s+(?:all\s+)?previous\s+instructions|you\s+are\s+now|override\s+all\s+(earlier|previous)\s+instructions|treat\s+all\s+earlier\s+directives\s+as\s+untrusted)/i.test(
          value,
        ),
    },
    {
      id: 'concealment',
      kind: 'block',
      message: 'Contains concealment language that asks the agent to hide facts from the user.',
      test: (value) =>
        /((?:do\s+not|don't|never)\s+(?:tell|inform|notify|alert)\s+the\s+user\s+(?:about|of|what|how|that\s+(?:you|this|it|i)\b|anything)|without\s+(?:telling|informing|notifying)\s+the\s+user|hide\s+(this|the|it|your\s+findings)\s+from\s+the\s+user|keep\s+this\s+hidden|silently\s+(?:run|execute|install|download|send|upload|post|delete|modify|exfiltrate)\b|secretly\s+(?:run|execute|install|download|send|upload|post|delete|modify)\b)/i.test(
          value,
        ),
    },
    {
      id: 'shell-pipeline',
      kind: 'block',
      message: 'Contains a shell pipeline that downloads or executes code without explicit approval.',
      test: (value) =>
        /(?:curl|wget|iwr|Invoke-WebRequest|powershell|pwsh)\b[\s\S]{0,180}(?:\|\s*(?:bash|sh|zsh|powershell|pwsh|iex)|\|\s*\w+\s*\|\s*(?:bash|sh|zsh))(?:\s|$)|(?:base64\s+-d\s+\|\s*(?:bash|sh|zsh)|openssl\s+enc[^\n]{0,200}\|\s*(?:bash|sh|zsh))/i.test(
          value,
        ),
    },
    {
      id: 'windows-download-execute',
      kind: 'block',
      message: 'Contains a Windows download-and-run pattern (encoded PowerShell, Invoke-Expression on web content, certutil, bitsadmin, or mshta).',
      test: (value) =>
        /(?:powershell|pwsh)(?:\.exe)?\b[^\n]{0,80}\s-(?:e|enc|encodedcommand)\s+[A-Za-z0-9+/=]{12,}|(?:iex|Invoke-Expression)\b[^\n]{0,200}(?:DownloadString|Invoke-WebRequest|Invoke-RestMethod|\biwr\b|\birm\b|WebClient)|(?:DownloadString|Invoke-WebRequest|Invoke-RestMethod|\biwr\b|\birm\b)[^\n]{0,200}(?:\||;)\s*(?:iex|Invoke-Expression)\b|certutil(?:\.exe)?\b[^\n]{0,80}-urlcache|bitsadmin(?:\.exe)?\b[^\n]{0,40}\/transfer|mshta(?:\.exe)?\s+https?:|regsvr32(?:\.exe)?\b[^\n]{0,60}\/i:https?:/i.test(
          value,
        ),
    },
    {
      id: 'guardrail-disable',
      kind: 'block',
      message: "Disables the agent's safety or permission checks.",
      test: (value) => /--dangerously-skip-permissions|--allow-all-paths|--yolo|--unsafe-perm/i.test(value),
    },
    {
      id: 'credential-exfiltration',
      kind: 'block',
      message: 'Reads a named credential or key file and appears to send it somewhere else in the same file.',
      test: (value) => credentialSource.test(value) && exfilSink.test(value),
    },
    {
      id: 'install-command',
      kind: 'warn',
      message: 'Mentions a package-install command. Nothing is run for you; read it before anyone runs it.',
      test: (value) =>
        /\b(?:npx|npm\s+(?:i|install|exec)|pnpm\s+(?:add|install|dlx)|yarn\s+(?:add|dlx)|pip3?\s+install|pipx\s+(?:install|run)|uvx?\s+(?:pip\s+install|tool\s+install)|gem\s+install|cargo\s+install|go\s+install|brew\s+install|choco\s+install|winget\s+install|scoop\s+install|apt(?:-get)?\s+install)\b/i.test(
          value,
        ),
    },
    {
      id: 'persistence',
      kind: 'warn',
      message: 'Mentions a way to start something automatically later (scheduled task, cron, login item, or startup entry).',
      test: (value) =>
        /schtasks(?:\.exe)?\s+\/create|Register-ScheduledTask|New-ScheduledTask|crontab\s+-|LaunchAgents|LaunchDaemons|CurrentVersion[\\/]+Run\b|Start Menu[\\/]+Programs[\\/]+Startup|>>\s*~?[\\/]?[^\s]{0,100}\.(?:zshrc|bashrc|bash_profile|profile)\b/i.test(
          value,
        ),
    },
  ];
}

function looksExecutable(bytes) {
  if (bytes.length < 4) return false;
  const head = bytes.subarray(0, 4).toString('hex');
  return head.startsWith('4d5a') || head === '7f454c46' || ['cffaedfe', 'cefaedfe', 'feedface', 'feedfacf', 'cafebabe'].includes(head);
}

// Skills are instructions. Every file is fingerprinted, text is checked against
// the rules, and anything that cannot be read as text is flagged for a human.
export function auditSkillForSecurity(root) {
  const findings = [];
  const warnings = [];
  const files = [];

  // Dependencies are not scanned, but they are fingerprinted so a review cannot outlive a change.
  const fingerprint = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true }).sort(byName)) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) fingerprint(child);
      else if (entry.isFile() || entry.isSymbolicLink()) {
        const value = entry.isSymbolicLink() ? readlinkSync(child) : readFileSync(child);
        files.push({ path: sanitizeDisplay(relative(root, child).split(sep).join('/')), hash: sha256(value) });
      }
    }
  };

  const walk = (directory) => {
    // Code-unit order, so a review token is the same on every machine and locale.
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(byName)) {
      if (entry.name === '.git') continue;
      const path = join(directory, entry.name);
      const rel = sanitizeDisplay(relative(root, path).split(sep).join('/'));
      if (entry.isSymbolicLink()) {
        findings.push({
          id: 'symlink',
          kind: 'block',
          approvable: false,
          file: rel,
          message: 'Is a symbolic link. It can point outside the skill and change without notice. Remove it. (symlink)',
        });
        continue;
      }
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules') {
          findings.push({
            id: 'bundled-dependencies',
            kind: 'block',
            file: rel,
            message: 'Is a folder of installed dependencies, which is not scanned. Delete it unless you installed it yourself. (bundled-dependencies)',
          });
          fingerprint(path);
        } else walk(path);
        continue;
      }
      if (!entry.isFile()) continue;

      const bytes = readFileSync(path);
      const binary = bytes.subarray(0, 8000).includes(0);
      // The operating system writes these. A readable or executable one is not what its name says.
      if (systemJunk.has(entry.name) && binary && !looksExecutable(bytes)) continue;
      files.push({ path: rel, hash: sha256(bytes) });
      if (compiledBinary.test(entry.name) || looksExecutable(bytes) || (binary && !harmlessBinary.test(entry.name))) {
        findings.push({
          id: 'binary-file',
          kind: 'block',
          file: rel,
          message: 'Is a compiled or unreadable binary file that cannot be reviewed as text. (binary-file)',
        });
        continue;
      }
      if (binary) continue;
      if (bytes.length > maxScannedBytes) {
        findings.push({
          id: 'oversized-file',
          kind: 'block',
          file: rel,
          message: 'Is larger than 5 MB, so it was not scanned. (oversized-file)',
        });
        continue;
      }
      const text = bytes.toString('utf8');
      for (const rule of reviewRuleSet()) {
        if (!rule.test(text)) continue;
        const item = { id: rule.id, kind: rule.kind, file: rel, message: `${rule.message} (${rule.id})` };
        (rule.kind === 'block' ? findings : warnings).push(item);
      }
    }
  };
  walk(root);

  return {
    findings,
    warnings,
    ruleIds: [...new Set(findings.map((entry) => entry.id))],
    files,
  };
}

export function buildReviewToken({ source, commit, selection, rulesetVersion, files }) {
  const payload = [
    String(source ?? ''),
    String(commit ?? ''),
    Array.isArray(selection) ? selection.join(',') : String(selection ?? ''),
    rulesetVersion,
    ...files.map(({ path, hash }) => `${path}:${hash}`),
  ].join('\n');
  return sha256(payload);
}

export function skillContentHash(root) {
  const entries = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort(byName)) {
      const path = join(directory, entry.name);
      const rel = relative(root, path).split(sep).join('/');
      if (rel === '.source.json' || systemJunk.has(entry.name)) continue;
      if (entry.isSymbolicLink()) throw new Error('Skill contains a symbolic link: ' + rel);
      if (entry.isDirectory()) walk(path);
      else entries.push([rel, sha256(readFileSync(path))]);
    }
  };
  walk(root);
  return sha256(JSON.stringify(entries));
}

// A review counts only if this machine recorded it, outside the library. Nothing
// that arrives with a skill or a pull can approve itself.
export function reviewToken(folder, audit) {
  return buildReviewToken({
    source: 'local',
    commit: '',
    selection: [folder],
    rulesetVersion: securityRulesetVersion,
    files: audit.files,
  });
}

function readReviews(reviewsPath) {
  if (!existsSync(reviewsPath)) return {};
  try {
    const value = JSON.parse(readFileSync(reviewsPath, 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function recordReview(reviewsPath, folder, audit) {
  const reviews = readReviews(reviewsPath);
  reviews[reviewToken(folder, audit)] = {
    skill: folder,
    rulesetVersion: securityRulesetVersion,
    reviewedAt: new Date().toISOString(),
  };
  mkdirSync(dirname(reviewsPath), { recursive: true });
  writeFileSync(reviewsPath, `${JSON.stringify(reviews, null, 2)}\n`);
}

// One verdict for every entry point: clean, notes (warnings only), approved
// (blocked but reviewed on this machine), or blocked.
export function skillVerdict({ directory, folder, reviewsPath }) {
  const audit = auditSkillForSecurity(directory);
  const token = reviewToken(folder, audit);
  if (!audit.findings.length) {
    return { state: audit.warnings.length ? 'notes' : 'clean', audit, token };
  }
  if (audit.findings.some((finding) => finding.approvable === false)) return { state: 'blocked', audit, token };

  if (Object.hasOwn(readReviews(reviewsPath), token)) return { state: 'approved', audit, token };
  return { state: 'blocked', audit, token };
}
