import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // postgres ships a workerd export; keep it external so OpenNext can load it.
  serverExternalPackages: ["postgres"],
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // Stops other sites from framing these pages (clickjacking).
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        // Restricts framing, plugins, <base> and form targets only. Scripts,
        // styles, images and analytics are not restricted by these directives.
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        // The site uses no camera, microphone, location or payment APIs.
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      ] },
      {
        source: "/.well-known/mcp-registry-auth",
        headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }],
      },
    ];
  },
  async redirects() {
    // "groups" is the group index (/prompts/groups/more), not a category.
    // A plain :category also matches that segment, so /prompts/groups/more
    // was sent to /prompts/groups/p/2 and /prompts/groups/p/1 to /prompts/groups/p.
    const category = ":category((?!groups(?:/|$))[^/]+)";
    return [
      {
        source: "/world-record",
        destination: "/largest-ai-prompt-library",
        permanent: true,
      },
      {
        source: "/world-record/methodology",
        destination: "/largest-ai-prompt-library/methodology",
        permanent: true,
      },
      {
        source: "/search",
        has: [{ type: "query", key: "q", value: "(?<q>.+)" }],
        destination: "/prompts/search?q=:q",
        permanent: true,
      },
      { source: "/search", destination: "/prompts/search", permanent: true },
      { source: "/prompts/groups", destination: "/prompts", permanent: true },
      {
        source: "/prompts",
        has: [{ type: "query", key: "q", value: "(?<q>.+)" }],
        destination: "/prompts/search?q=:q",
        permanent: true,
      },
      {
        source: "/prompts",
        has: [{ type: "query", key: "group", value: "(?<group>[a-z0-9-]+)" }],
        destination: "/prompts/groups/:group",
        permanent: true,
      },
      {
        source: "/prompts",
        has: [{ type: "query", key: "cursor" }],
        destination: "/prompts",
        permanent: true,
      },
      {
        source: "/prompts/groups/:group/1",
        destination: "/prompts/groups/:group",
        permanent: true,
      },
      {
        source: `/prompts/${category}/p/1`,
        destination: "/prompts/:category",
        permanent: true,
      },
      {
        source: `/prompts/${category}/more`,
        destination: "/prompts/:category/p/2",
        permanent: true,
      },
      {
        source: `/prompts/${category}`,
        has: [{ type: "query", key: "page", value: "1" }],
        destination: "/prompts/:category",
        permanent: true,
      },
      {
        source: `/prompts/${category}`,
        has: [{ type: "query", key: "page", value: "(?<page>[2-9]|[1-9][0-9]+)" }],
        destination: "/prompts/:category/p/:page",
        permanent: true,
      },
      { source: "/developers", destination: "/open-source", permanent: true },
      { source: "/advertise", destination: "/sponsor", permanent: true },
      { source: "/pricing", destination: "/prompts", permanent: true },
      { source: "/checkout", destination: "/prompts", permanent: true },
      { source: "/pack-checkout", destination: "/prompts", permanent: true },
      { source: "/packs", destination: "/prompts", permanent: true },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
