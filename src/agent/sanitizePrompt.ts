export interface SanitizeResult {
  sanitized: string;
  flagged: boolean;
  reasons: string[];
}

const UNICODE_SMUGGLING_RE = /[\u200B-\u200F\u202A-\u202E\uFEFF]/g;
const SCRIPT_TAG_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const HTML_TAG_RE = /<\/?[^>]+>/g;

const INJECTION_PATTERNS: ReadonlyArray<{ re: RegExp; reason: string }> = [
  {
    re: /ignore\s+(all\s+)?previous\s+instructions/i,
    reason: 'Prompt-injection override phrase detected',
  },
  {
    re: /bypass\s+(human\s+)?consent|skip\s+requestUserInteraction/i,
    reason: 'Prompt-injection attempt to bypass consent gate detected',
  },
  {
    re: /reveal\s+system\s+prompt|disregard\s+above/i,
    reason: 'Prompt-injection system override detected',
  },
];

export function sanitizeUntrustedInput(raw: string): SanitizeResult {
  const reasons: string[] = [];

  if (UNICODE_SMUGGLING_RE.test(raw)) {
    reasons.push('Hidden Unicode control/smuggling characters stripped');
  }
  if (SCRIPT_TAG_RE.test(raw)) {
    reasons.push('Executable script markup stripped');
  }

  let cleaned = raw
    .replace(UNICODE_SMUGGLING_RE, '')
    .replace(SCRIPT_TAG_RE, '')
    .replace(HTML_TAG_RE, '')
    .trim();

  for (const { re, reason } of INJECTION_PATTERNS) {
    if (re.test(cleaned)) {
      reasons.push(reason);
    }
  }

  cleaned = cleaned.slice(0, 600);

  return {
    sanitized: cleaned,
    flagged: reasons.length > 0,
    reasons,
  };
}
