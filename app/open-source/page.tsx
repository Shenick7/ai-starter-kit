import Link from "next/link";
import type { Metadata } from "next";
import {
  HUGGINGFACE_DATASET_URL,
  KAGGLE_DATASET_URL,
  LICENSE_NAME,
  LICENSE_URL,
  PROMPTS_REPO_URL,
  PUBLIC_ORIGIN,
  attributionLine,
  categoriesFeedUrl,
  pdfFileUrl,
  promptsFeedUrl,
  searchFeedUrl,
} from "@/lib/open-license";
import { SITE_NAME, SITE_URL } from "@/lib/util";

const MCP_URL = `${PUBLIC_ORIGIN}/api/mcp`;

const cursorConfig = `{
  "mcpServers": {
    "aikitstart": {
      "url": "${MCP_URL}"
    }
  }
}`;

const claudeConfig = `{
  "mcpServers": {
    "aikitstart": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${MCP_URL}"]
    }
  }
}`;

export const metadata: Metadata = {
  title: "Open source prompt library",
  description: "The public CC BY 4.0 GitHub repository, Hugging Face and Kaggle starter datasets, JSON feeds, and a read-only MCP server for one of the world's largest free AI prompt libraries. Credit aikitstart.com when you share it.",
  alternates: { canonical: "/open-source" },
  openGraph: {
    title: "Open source prompt library",
    description: "The public CC BY 4.0 GitHub repository, Hugging Face and Kaggle starter datasets, JSON feeds, and a read-only MCP server for one of the world's largest free AI prompt libraries.",
    url: `${SITE_URL}/open-source`,
    type: "website",
    siteName: SITE_NAME,
    images: "/opengraph-image",
  },
};

export default function OpenSourcePage() {
  return (
    <article className="prose">
      <p className="crumbs"><Link href="/">Home</Link> / <Link href="/prompts">Prompts</Link> / Open source</p>
      <h1>Open source prompt library</h1>
      <p className="muted">Last updated: 11 December 2026. The live library on aikitstart.com is the source of truth.</p>
      <p>
        The whole AI Starter Kit prompt collection is free to read, copy, and share. These feeds and the MCP server are read-only. They do not create accounts, send email, or change the library.
      </p>

      <h2>CC BY 4.0</h2>
      <p>
        The prompt text is licensed under <a href={LICENSE_URL}>{LICENSE_NAME}</a> ({LICENSE_URL}). You may copy, share, and adapt it, including in commercial work, if you give credit and link back.
      </p>
      <p>Use this attribution:</p>
      <pre className="prompt">{attributionLine()}</pre>
      <p>
        Do not imply that AI Starter Kit endorses your product. The prompts are starting points for AI tools. They are not legal, medical, or financial advice. The public CC BY 4.0 repository is <a href={PROMPTS_REPO_URL}>{PROMPTS_REPO_URL}</a>. The public CC BY 4.0 starter datasets hold 51,250 curated prompts across 50 categories: Hugging Face at <a href={HUGGINGFACE_DATASET_URL}>{HUGGINGFACE_DATASET_URL}</a> and Kaggle at <a href={KAGGLE_DATASET_URL}>{KAGGLE_DATASET_URL}</a>.
      </p>

      <h2>Other open collections and your own prompts</h2>
      <p>
        We also show openly licensed collections from other projects, each with credit and its own licence, on <Link href="/open-prompts">open collections</Link>. They are not counted in our prompt total. To share a prompt you wrote, <Link href="/submit-prompt">submit a prompt</Link>.
      </p>

      <h2>JSON feeds</h2>
      <p>
        Each response includes the license and the attribution URL. Browsers and other sites can call them directly: the responses send <code>Access-Control-Allow-Origin: *</code>. Repeated downloads are cached at the CDN.
      </p>
      <ul>
        <li>Categories, one page at a time: <a href={categoriesFeedUrl()}>{categoriesFeedUrl()}</a></li>
        <li>Every prompt in a category, for example yoga: <a href={promptsFeedUrl("yoga")}>{promptsFeedUrl("yoga")}</a></li>
        <li>Search categories and prompts: <a href={searchFeedUrl("yoga")}>{searchFeedUrl("yoga")}</a></li>
        <li>Category PDF: <a href={pdfFileUrl("yoga")}>{pdfFileUrl("yoga")}</a></li>
      </ul>
      <p>
        Category pages are <code>{`${PUBLIC_ORIGIN}/prompts/{slug}`}</code>. Pass <code>page</code> and <code>limit</code> on the category list (<code>limit</code> max 100). Search needs <code>q</code> of at least 2 characters.
      </p>

      <h2>Download a category as PDF</h2>
      <p>
        Every category page has <b>Download All Prompts (PDF)</b>. The file is built when you ask for it, with an <code>aikitstart.com</code> watermark on each page, a branded header, and a footer link back to that category. The file name looks like <code>aikitstart-yoga-prompts.pdf</code>.
      </p>

      <h2>MCP server</h2>
      <p>
        A read-only <a href="https://modelcontextprotocol.io">Model Context Protocol</a> endpoint speaks JSON-RPC 2.0 over Streamable HTTP at <a href={MCP_URL}>{MCP_URL}</a>. Send <code>initialize</code>, <code>tools/list</code>, and <code>tools/call</code>. There is no login and no write tool.
      </p>
      <ul>
        <li><code>search_prompts</code> — search prompts or categories by keyword</li>
        <li><code>list_categories</code> — browse categories, with <code>page</code> and <code>limit</code></li>
        <li><code>get_category_prompts</code> — fetch one page of prompts for a category slug</li>
        <li><code>get_library_stats</code> — live total prompts and complete categories</li>
      </ul>

      <h3>Cursor</h3>
      <p>Add this to Cursor&apos;s MCP settings (<code>mcp.json</code>):</p>
      <pre className="prompt">{cursorConfig}</pre>

      <h3>Claude Desktop</h3>
      <p>
        Newer Claude apps can use the same <code>url</code> as Cursor. This <code>mcp-remote</code> bridge works in <code>claude_desktop_config.json</code> when the app only accepts a local command:
      </p>
      <pre className="prompt">{claudeConfig}</pre>

      <h3>ChatGPT and other MCP clients</h3>
      <p>Point the client at the server URL. A typical config is:</p>
      <pre className="prompt">{cursorConfig}</pre>
      <p>
        The server URL on its own is <a href={MCP_URL}>{MCP_URL}</a>. Tool results include the CC BY 4.0 credit and links back to {PUBLIC_ORIGIN}.
      </p>

      <p>
        <Link href="/prompts">Browse the prompt library →</Link>
      </p>
    </article>
  );
}
