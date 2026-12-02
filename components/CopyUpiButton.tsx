"use client";
import { useState } from "react";

// The only interactive piece of the buy panel. Loaded on its own so the
// preview text never joins this file.
export default function CopyUpiButton({ upiId }: { upiId: string }) {
  const [copied, setCopied] = useState(false);

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the ID is shown as plain text to copy by hand.
    }
  }

  return (
    <button type="button" className="chip" onClick={copyUpi}>
      {copied ? "Copied ✓" : "Copy UPI ID"}
    </button>
  );
}
