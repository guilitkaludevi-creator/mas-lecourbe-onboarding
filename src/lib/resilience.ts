/* Résilience & observabilité client — MAS Accueil (Vidéos 11.19.42 & 11.23.52) */

export function structuredLog(
  level: "info" | "warn" | "error",
  event: string,
  details?: Record<string, unknown>
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    app: "mas-lecourbe-onboarding",
    event,
    ...(details ?? {}),
  };
  const fn =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : console.info;
  fn("[MasLog]", JSON.stringify(payload));
}

export async function withRetryBackoff<T>(
  fn: () => Promise<T>,
  label: string,
  retries = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        const delayMs =
          Math.pow(2, attempt - 1) * 450 + Math.floor(Math.random() * 250);
        structuredLog("warn", "retry_backoff", {
          label,
          attempt,
          retries,
          delayMs,
          error: err instanceof Error ? err.message : String(err),
        });
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  structuredLog("error", "operation_failed", {
    label,
    error: lastError instanceof Error ? lastError.message : String(lastError),
  });
  throw lastError;
}

export function safeExternalUrl(url: string | null | undefined): string {
  if (!url || typeof url !== "string") return "#";
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "#";
}
