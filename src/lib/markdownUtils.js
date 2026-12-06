/**
 * @file markdownUtils.js
 * @description Markdown to sanitized HTML rendering (marked + DOMPurify) with word count and read time
 * @author vintagedon
 * @license MIT
 * @see https://github.com/radioastronomyio/ops-toolbox
 */

import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Keep preview-only policy isolated from DOMPurify consumers such as Mermaid.
let previewPurifier;
const paintAttributes = new Set(['fill', 'stroke', 'filter', 'clip-path', 'mask', 'marker', 'marker-start', 'marker-mid', 'marker-end', 'cursor', 'color-profile']);
const fragmentReference = /^#[A-Za-z_][\w:.-]*$/;
const fragmentPaint = /^url\(\s*(['"]?)#[A-Za-z_][\w:.-]*\1\s*\)$/i;
const embeddedRaster = /^data:image\/(?:png|gif|jpe?g|webp|avif|bmp|x-icon);base64,[a-z0-9+/=\s]+$/i;

function sanitizePreview(html) {
  if (!previewPurifier) {
    const purifier = DOMPurify();
    if (!purifier.isSupported) throw new Error('HTML sanitization is unavailable');
    purifier.addHook('uponSanitizeAttribute', (node, attribute) => {
      const name = attribute.attrName;
      const value = attribute.attrValue.trim();
      const tag = node.localName?.toLowerCase();
      // Navigation remains explicit; DOMPurify still rejects unsafe link schemes.
      if (name === 'href' || name === 'xlink:href') {
        const allowed = tag === 'a' || (tag === 'image'
          ? embeddedRaster.test(value) : fragmentReference.test(value));
        if (!allowed) attribute.keepAttr = false;
        return;
      }
      if (['src', 'poster', 'background'].includes(name)) {
        const imageReference = (name === 'src' && (tag === 'img' || (tag === 'input' && node.getAttribute('type')?.toLowerCase() === 'image')))
          || (name === 'poster' && tag === 'video');
        if (!imageReference || !embeddedRaster.test(value)) attribute.keepAttr = false;
        return;
      }
      // SVG presentation attributes can load resources without a style attribute.
      // Preserve simple same-document paint references; reject CSS escape bypasses.
      if (paintAttributes.has(name) && (/url\s*\(/i.test(value) || value.includes('\\')) && !fragmentPaint.test(value)) attribute.keepAttr = false;
    });
    previewPurifier = purifier;
  }
  // Template contents are inert even before hooks run; no unsanitized resource
  // node is inserted into the live document or passed through a live container.
  const template = document.createElement('template');
  template.innerHTML = html;
  return previewPurifier.sanitize(template.content, {
    FORBID_TAGS: ['style', 'base', 'animate', 'animatecolor', 'animatemotion', 'animatetransform', 'set'],
    FORBID_ATTR: ['style', 'srcset', 'ping', 'xml:base'],
  });
}

export function renderMarkdown(markdown, options = {}) {
  if (!markdown) return '';
  const { gfm = true, breaks = false } = options;
  const html = marked.parse(markdown, { gfm, breaks });
  try {
    return sanitizePreview(html);
  } catch {
    // Fail secure — escape HTML rather than returning unsanitized content
    return html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

export function countWords(markdown) {
  if (!markdown || !markdown.trim()) return 0;
  // Strip markdown syntax
  const stripped = markdown
    .replace(/#+\s/g, '')
    .replace(/[*_`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .trim();
  if (!stripped) return 0;
  return stripped.split(/\s+/).filter(Boolean).length;
}

/** Estimate read time based on average 200 WPM reading speed */
export function estimateReadTime(markdown) {
  const words = countWords(markdown);
  const minutes = Math.ceil(words / 200);
  return `${minutes} min read`;
}
