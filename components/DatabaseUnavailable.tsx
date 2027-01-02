import { DB_UNAVAILABLE_MARK } from "@/lib/db-unavailable";

export default function DatabaseUnavailable() {
  return (
    <div className="prose" {...{ [DB_UNAVAILABLE_MARK]: "1" }}>
      <h1>Temporarily unavailable</h1>
      <p>This page could not be loaded from the library database. Please retry in a minute.</p>
    </div>
  );
}
