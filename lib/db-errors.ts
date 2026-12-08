// Classifiers for Postgres / postgres.js failures. Kept free of server-only
// and of the database client so scripts can test them.

const CONNECTION_CODES = new Set([
  "CONNECT_TIMEOUT",
  "CONNECTION_CLOSED",
  "CONNECTION_ENDED",
  "ECONNRESET",
  "ECONNREFUSED",
  "EPIPE",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "08000",
  "08001",
  "08003",
  "08004",
  "08006",
  "08P01",
  "57P01",
  "57P02",
  "57P03",
]);

function errorCode(e: unknown): string {
  if (typeof e !== "object" || e === null || !("code" in e)) return "";
  const code = (e as { code?: unknown }).code;
  return typeof code === "string" ? code : "";
}

function errorMessage(e: unknown): string {
  if (typeof e !== "object" || e === null || !("message" in e)) return "";
  const message = (e as { message?: unknown }).message;
  return typeof message === "string" ? message : "";
}

/** The statement was cancelled by statement_timeout (SQLSTATE 57014). */
export function isStatementTimeout(e: unknown): boolean {
  return errorCode(e) === "57014";
}

/** The column in the query does not exist yet (SQLSTATE 42703). */
export function isUndefinedColumn(e: unknown): boolean {
  return errorCode(e) === "42703";
}

/**
 * The database never answered: connect timeout, dropped socket, or a
 * crashed connection. A follow-up write on the same pool usually fails
 * the same way, so callers should not open another query to log it.
 */
export function isConnectionFailure(e: unknown): boolean {
  if (CONNECTION_CODES.has(errorCode(e))) return true;
  return /CONNECT_TIMEOUT|CONNECTION_CLOSED|ECONNRESET|EPIPE|server conn crashed|Connection terminated|timeout exceeded when trying to connect|Cannot read properties of null \(reading 'write'\)/i.test(errorMessage(e));
}
