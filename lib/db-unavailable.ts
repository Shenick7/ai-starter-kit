/** Thrown when a configured database cannot answer a public read. */
export class DbUnavailableError extends Error {
  readonly retryAfter: number;
  constructor(message = "database unavailable", retryAfter = 60) {
    super(message);
    this.name = "DbUnavailableError";
    this.retryAfter = retryAfter;
  }
}

export function isDbUnavailable(e: unknown): boolean {
  return e instanceof DbUnavailableError || (typeof e === "object" && e !== null && (e as { name?: string }).name === "DbUnavailableError");
}

export const DB_UNAVAILABLE_MARK = "data-aikit-unavailable";
