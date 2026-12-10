import type { Content } from "@/lib/content";

/** Long text page (Terms, Privacy, Can I donate?). */
export function TextPage({ content, children }: { content: Content; children?: React.ReactNode }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{content.title}</h1>
      {/* HTML generated from our own files in content/. */}
      <div className="long-text" dangerouslySetInnerHTML={{ __html: content.html }} />
      {children}
    </article>
  );
}
