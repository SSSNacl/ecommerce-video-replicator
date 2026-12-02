/**
 * Server logger that redacts secret-like values before writing.
 * Never log API keys, tokens, or provider credentials.
 */

const SECRET_KEYS =
  /api[_-]?key|secret|password|token|authorization|credential|bearer/i;

function redactValue(key: string, value: unknown): unknown {
  if (SECRET_KEYS.test(key)) {
    return "[REDACTED]";
  }
  if (typeof value === "string" && /^(sk-|Bearer\s)/i.test(value)) {
    return "[REDACTED]";
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return redactObject(value as Record<string, unknown>);
  }
  return value;
}

export function redactObject(
  obj: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = redactValue(k, v);
  }
  return out;
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>) {
    if (meta) {
      console.info(`[remake] ${message}`, redactObject(meta));
    } else {
      console.info(`[remake] ${message}`);
    }
  },
  warn(message: string, meta?: Record<string, unknown>) {
    if (meta) {
      console.warn(`[remake] ${message}`, redactObject(meta));
    } else {
      console.warn(`[remake] ${message}`);
    }
  },
  error(message: string, meta?: Record<string, unknown>) {
    if (meta) {
      console.error(`[remake] ${message}`, redactObject(meta));
    } else {
      console.error(`[remake] ${message}`);
    }
  },
};
