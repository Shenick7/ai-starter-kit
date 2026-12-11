import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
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
    ];
  },
};

export default nextConfig;
