// Markdown to HTML for video summaries, using marked (MIT). The input is our
// own text from video.tsx files, not visitor input, so it isn't sanitized.

import {marked} from 'marked';

export function markdownToHtml(markdown: string): string {
  return marked.parse(markdown, {async: false, gfm: true});
}

/** Markdown reduced to plain text, for descriptions in the feed and share previews. */
export function markdownToText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
