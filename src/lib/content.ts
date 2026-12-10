import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { marked } from "marked";

export type Content = { title: string; html: string };

/**
 * Reads a text from `content/<name>.md` and converts it to HTML.
 * The first heading (`# ...`) becomes the page title.
 * The files are ours (not user input), so the HTML is trusted.
 */
export async function readContent(name: "privacy" | "terms" | "can-i-donate"): Promise<Content> {
  "use cache";
  cacheLife("max");

  const markdown = await readFile(path.join(process.cwd(), "content", `${name}.md`), "utf8");
  const [, title = name] = markdown.match(/^#\s+(.+)$/m) ?? [];
  const body = markdown.replace(/^#\s+.+\r?\n/m, "");
  const html = await marked.parse(body, { gfm: true });
  return { title, html };
}
