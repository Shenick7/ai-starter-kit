// Free, open-source alternatives to popular paid AI tools. Our own curation and wording.
// Every repo, licence and "archived" state was read from GitHub on 13 Dec 2026.
// Licences change: re-check the repo before editing a line here.

export type LicenceKind = "permissive" | "copyleft" | "custom";

export type OpenRepo = {
  name: string;
  repo: string; // owner/name on github.com
  licence: string; // as GitHub reports it
  kind: LicenceKind;
  setup: "app" | "setup"; // app = download and open; setup = needs some technical steps
  what: string;
};

export type PaidSwap = {
  id: string;
  paid: string; // the paid tool people already know
  paidSlug?: string; // our /tools page for the paid tool, if we have one
  job: string;
  noSetup?: string[]; // slugs of free hosted picks in TOOLS; shown only if the tool is listed
  repos: OpenRepo[];
};

export const LICENCE_NOTES: Record<LicenceKind, string> = {
  permissive: "Free to use, change and use in business. Keep the copyright notice.",
  copyleft: "Free to use. If you change it and share or host it for others, you must share your changes too.",
  custom: "Has its own licence terms. Read them before using it for clients or selling it.",
};

export const PAID_SWAPS: PaidSwap[] = [
  {
    id: "chatgpt",
    paid: "ChatGPT Plus",
    paidSlug: "chatgpt",
    job: "Chat with an AI that runs on your own computer, even offline.",
    repos: [
      { name: "Jan", repo: "janhq/jan", licence: "Own licence (see repo)", kind: "custom", setup: "app", what: "A desktop chat app that downloads open models and runs them on your computer, with no internet needed after setup." },
      { name: "GPT4All", repo: "nomic-ai/gpt4all", licence: "MIT", kind: "permissive", setup: "app", what: "A desktop app for Windows, Mac and Linux that runs open chat models on an ordinary laptop." },
      { name: "Ollama", repo: "ollama/ollama", licence: "MIT", kind: "permissive", setup: "setup", what: "Downloads and runs open models with one command. Many other free apps use it underneath." },
      { name: "Open WebUI", repo: "open-webui/open-webui", licence: "Own licence (see repo)", kind: "custom", setup: "setup", what: "A ChatGPT-style web screen for models you run yourself, good for a small team on one office computer." },
    ],
  },
  {
    id: "midjourney",
    paid: "Midjourney",
    paidSlug: "midjourney",
    job: "Make images from a text prompt.",
    noSetup: ["ideogram", "adobe-firefly"],
    repos: [
      { name: "Fooocus", repo: "lllyasviel/Fooocus", licence: "GPL-3.0", kind: "copyleft", setup: "setup", what: "The simplest local image maker: type a prompt and press Generate. Needs a graphics card." },
      { name: "InvokeAI", repo: "invoke-ai/InvokeAI", licence: "Apache-2.0", kind: "permissive", setup: "app", what: "A polished image studio with a canvas for editing parts of a picture. Has an installer." },
      { name: "ComfyUI", repo: "Comfy-Org/ComfyUI", licence: "GPL-3.0", kind: "copyleft", setup: "setup", what: "The most flexible option: you build image recipes from boxes and lines. Powerful but takes time to learn." },
    ],
  },
  {
    id: "elevenlabs",
    paid: "ElevenLabs",
    paidSlug: "elevenlabs",
    job: "Turn a script into a natural voiceover.",
    noSetup: ["privro"],
    repos: [
      { name: "Kokoro", repo: "hexgrad/kokoro", licence: "Apache-2.0", kind: "permissive", setup: "setup", what: "A small, fast voice model with natural voices in several languages. Runs on an ordinary computer." },
      { name: "Piper", repo: "OHF-Voice/piper1-gpl", licence: "GPL-3.0", kind: "copyleft", setup: "setup", what: "A fast voice engine that works fully offline, even on a Raspberry Pi. The old Piper repo is archived; this is where it continues." },
    ],
  },
  {
    id: "otter",
    paid: "Otter.ai",
    paidSlug: "otter",
    job: "Turn recordings and meetings into text.",
    noSetup: ["privro"],
    repos: [
      { name: "Whisper", repo: "openai/whisper", licence: "MIT", kind: "permissive", setup: "setup", what: "OpenAI's free speech-to-text model. Understands many languages, including Hindi and Tamil." },
      { name: "whisper.cpp", repo: "ggml-org/whisper.cpp", licence: "MIT", kind: "permissive", setup: "setup", what: "A faster version of Whisper that runs well on laptops and phones without a graphics card." },
      { name: "WhisperX", repo: "m-bain/whisperX", licence: "BSD-2-Clause", kind: "permissive", setup: "setup", what: "Whisper with exact word timings and labels for who is speaking, useful for meetings and subtitles." },
    ],
  },
  {
    id: "remove-bg",
    paid: "remove.bg",
    job: "Cut the background out of a product photo.",
    repos: [
      { name: "rembg", repo: "danielgatis/rembg", licence: "MIT", kind: "permissive", setup: "setup", what: "Removes photo backgrounds in one command, and can do a whole folder of product photos at once." },
    ],
  },
  {
    id: "upscale",
    paid: "Paid photo upscalers",
    job: "Make small or blurry photos sharper and bigger.",
    repos: [
      { name: "Upscayl", repo: "upscayl/upscayl", licence: "AGPL-3.0", kind: "copyleft", setup: "app", what: "A desktop app: drop in a photo and get a larger, sharper copy. Works best with a graphics card." },
    ],
  },
  {
    id: "zapier",
    paid: "Zapier",
    paidSlug: "zapier",
    job: "Connect your apps so tasks run on their own.",
    repos: [
      { name: "n8n", repo: "n8n-io/n8n", licence: "Fair-code licence (see repo)", kind: "custom", setup: "setup", what: "Drag-and-drop automations with AI steps that you host yourself. Free for your own business; read the licence before reselling it." },
      { name: "Activepieces", repo: "activepieces/activepieces", licence: "Own licence (see repo)", kind: "custom", setup: "setup", what: "A simpler Zapier-style builder with hundreds of app connections, which you can host yourself." },
    ],
  },
  {
    id: "grammarly",
    paid: "Grammarly Pro",
    paidSlug: "grammarly",
    job: "Check grammar and style.",
    repos: [
      { name: "LanguageTool", repo: "languagetool-org/languagetool", licence: "LGPL-2.1", kind: "copyleft", setup: "setup", what: "The grammar engine behind LanguageTool, for 25+ languages. You can run your own copy so your text never leaves your computer." },
    ],
  },
  {
    id: "translate",
    paid: "Paid translation tools",
    job: "Translate text without sending it to a big company.",
    repos: [
      { name: "LibreTranslate", repo: "LibreTranslate/LibreTranslate", licence: "AGPL-3.0", kind: "copyleft", setup: "setup", what: "A translation service you run yourself, offline if you like." },
    ],
  },
  {
    id: "video",
    paid: "Paid video editors",
    job: "Edit videos for Reels and YouTube.",
    noSetup: ["capcut"],
    repos: [
      { name: "Shotcut", repo: "mltframework/shotcut", licence: "GPL-3.0", kind: "copyleft", setup: "app", what: "A full free video editor for Windows, Mac and Linux. No watermark." },
      { name: "OpenShot", repo: "OpenShot/openshot-qt", licence: "Own licence (see repo)", kind: "custom", setup: "app", what: "A simple free video editor that is easy for beginners." },
    ],
  },
  {
    id: "notion",
    paid: "Notion AI",
    paidSlug: "notion",
    job: "Notes, wikis and tasks with AI built in.",
    repos: [
      { name: "AppFlowy", repo: "AppFlowy-IO/AppFlowy", licence: "AGPL-3.0", kind: "copyleft", setup: "app", what: "A Notion-style workspace for notes and tasks, with apps for desktop and phone." },
    ],
  },
];

export const ALTERNATIVE_COUNT = PAID_SWAPS.reduce((n, s) => n + s.repos.length, 0);

export function repoUrl(r: OpenRepo): string {
  return `https://github.com/${r.repo}`;
}
