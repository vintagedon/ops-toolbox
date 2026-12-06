import { describe, it, expect, vi } from 'vitest';
import DOMPurify from 'dompurify';
import { renderMarkdown, countWords, estimateReadTime } from '../../src/lib/markdownUtils.js';

describe('renderMarkdown', () => {
  it('# Hello → contains <h1 and Hello', () => {
    const html = renderMarkdown('# Hello');
    expect(html).toContain('<h1');
    expect(html).toContain('Hello');
  });

  it('**bold** → contains <strong>bold</strong>', () => {
    expect(renderMarkdown('**bold**')).toContain('<strong>bold</strong>');
  });

  it('_italic_ → contains <em>', () => {
    expect(renderMarkdown('_italic_')).toContain('<em>');
  });

  it('link → contains <a href', () => {
    expect(renderMarkdown('[link](https://example.com)')).toContain('<a href="https://example.com"');
  });

  it('<script> → stripped by DOMPurify', () => {
    expect(renderMarkdown('<script>alert(1)</script>')).not.toContain('<script');
  });

  it('onerror → stripped by DOMPurify', () => {
    expect(renderMarkdown('Hello <img src=x onerror=alert(1)>')).not.toContain('onerror');
  });

  it('GFM table → contains <table', () => {
    const md = '| a | b |\n|---|---|\n| 1 | 2 |';
    expect(renderMarkdown(md, { gfm: true })).toContain('<table');
  });

  it('`code` → contains <code>', () => {
    expect(renderMarkdown('`code`')).toContain('<code>code</code>');
  });
});

describe('countWords', () => {
  it('heading and paragraph → 6 words', () => {
    expect(countWords('# Hello World\n\nThis is a test.')).toBe(6);
  });
  it('"" → 0', () => expect(countWords('')).toBe(0));
  it('markdown syntax stripped', () => {
    expect(countWords('**bold** and _italic_')).toBe(3);
  });
});

describe('estimateReadTime', () => {
  it('200-word string → "1 min read"', () => {
    const words = Array(200).fill('word').join(' ');
    expect(estimateReadTime(words)).toBe('1 min read');
  });
  it('400-word string → "2 min read"', () => {
    const words = Array(400).fill('word').join(' ');
    expect(estimateReadTime(words)).toBe('2 min read');
  });
  it('"" → "0 min read"', () => {
    expect(estimateReadTime('')).toBe('0 min read');
  });
});

const resourceCases = [
  [
    "Markdown image",
    "![probe](https://example.invalid/pixel.png)"
  ],
  [
    "raw image",
    "<img src=\"https://example.invalid/raw.png\" alt=\"description\">"
  ],
  [
    "protocol-relative image",
    "<img src=\"//example.invalid/protocol.png\">"
  ],
  [
    "relative image",
    "<img src=\"/sensitive-input/example.png\">"
  ],
  [
    "responsive image",
    "<picture><source srcset=\"https://example.invalid/large.png 2x\"><img srcset=\"https://example.invalid/small.png 1x\" alt=\"responsive\"></picture>"
  ],
  [
    "SVG image href",
    "<svg><image href=\"https://example.invalid/image.svg\" width=\"30\" height=\"30\" /></svg>"
  ],
  [
    "SVG image xlink",
    "<svg xmlns:xlink=\"http://www.w3.org/1999/xlink\"><image xlink:href=\"https://example.invalid/xlink.svg\" /></svg>"
  ],
  [
    "SVG use",
    "<svg><use href=\"https://example.invalid/use.svg#shape\" /></svg>"
  ],
  [
    "SVG filter image",
    "<svg><filter id=\"f\"><feImage href=\"https://example.invalid/filter.png\" /></filter><rect width=\"20\" height=\"20\" filter=\"url(#f)\" /></svg>"
  ],
  [
    "SVG paint URL",
    "<svg><rect width=\"20\" height=\"20\" fill=\"url(https://example.invalid/paint.svg#color)\" /></svg>"
  ],
  [
    "SVG escaped paint URL",
    "<svg><rect width=\"20\" height=\"20\" fill=\"u\\72l(https://example.invalid/escaped.svg#color)\" /></svg>"
  ],
  [
    "CSS style attribute",
    "<div style=\"background-image:url(https://example.invalid/style.png)\">Styled text</div>"
  ],
  [
    "CSS escaped function",
    "<div style=\"background-image:u\\72l(https://example.invalid/escaped.png)\">Styled text</div>"
  ],
  [
    "CSS style element",
    "<div><style>@import url(https://example.invalid/import.css); div {background:url(https://example.invalid/block.png)}</style>Text</div>"
  ],
  [
    "video poster and source",
    "<video controls poster=\"https://example.invalid/poster.png\"><source src=\"https://example.invalid/video.mp4\"><track src=\"https://example.invalid/captions.vtt\"></video>"
  ],
  [
    "audio source",
    "<audio autoplay src=\"https://example.invalid/audio.mp3\"></audio>"
  ],
  [
    "image input",
    "<input type=\"image\" src=\"https://example.invalid/input.png\">"
  ],
  [
    "background attribute",
    "<table background=\"https://example.invalid/table.png\"><tbody><tr><td>Table</td></tr></tbody></table>"
  ],
  [
    "embedded SVG document",
    "<img src=\"data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cimage%20href=%22https://example.invalid/nested.png%22/%3E%3C/svg%3E\">"
  ],
  [
    "SMIL reference mutation",
    "<svg><image id=\"target\"/><animate href=\"#target\" attributeName=\"href\" values=\"https://example.invalid/animated.png\" dur=\"1s\" /></svg>"
  ]
];

describe('Markdown automatic-resource privacy', () => {
  it.each(resourceCases)('neutralizes %s before preview insertion', (_, markdown) => {
    const html = renderMarkdown(markdown);
    expect(html).not.toContain('example.invalid');
    expect(html).not.toContain('/sensitive-input/');
    const template = document.createElement('template'); template.innerHTML = html;
    expect(template.content.querySelector('style, [style], [srcset], animate, set')).toBeNull();
  });
  it('preserves ordinary Markdown, explicit links and embedded raster images', () => {
    const raster = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f9sAAAAASUVORK5CYII=';
    const html = renderMarkdown('# Title\n\n**Text** [visit](https://example.invalid/explicit)\n\n![pixel](' + raster + ')');
    expect(html).toContain('<h1>Title</h1>'); expect(html).toContain('<strong>Text</strong>');
    expect(html).toContain('href="https://example.invalid/explicit"');
    expect(html).toContain('src="' + raster + '"');
  });
  it('preserves safe local SVG paint references and nonresource presentation', () => {
    const html = renderMarkdown('<svg><defs><linearGradient id="paint"><stop stop-color="red" /></linearGradient></defs><rect fill="url(#paint)" stroke="currentColor" width="20" height="20" /></svg>');
    expect(html).toContain('fill="url(#paint)"'); expect(html).toContain('stroke="currentColor"');
  });
  it('does not change DOMPurify used by other tools', () => {
    renderMarkdown('<img src="https://example.invalid/blocked.png">');
    expect(DOMPurify.sanitize('<img src="https://example.invalid/unchanged.png">')).toContain('src="https://example.invalid/unchanged.png"');
  });
  it('retains existing XSS protection', () => {
    expect(renderMarkdown('[unsafe](javascript:alert%281%29)')).not.toContain('href="javascript:');
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).not.toContain('onerror');
  });
});

it('escapes HTML when inert parsing fails', () => {
  const create = vi.spyOn(document, 'createElement').mockImplementationOnce(() => { throw new Error('no parser'); });
  try { expect(renderMarkdown('<b>untrusted & text</b>')).toBe('&lt;p&gt;&lt;b&gt;untrusted &amp;amp; text&lt;/b&gt;&lt;/p&gt;\n'); } finally { create.mockRestore(); }
});

it('preserves descriptive attributes containing non-resource URL-like text', () => {
  const html = renderMarkdown('<a href="https://example.com" title="C:\\notes url(example)">visit</a>');
  expect(html).toContain('title="C:\\notes url(example)"');
});

it.each([
  '<img src="&#x68;ttps://example.invalid/encoded.png">',
  '<svg><image href="&#x2f;&#x2f;example.invalid/encoded.svg" /></svg>',
  '<img src=" \nhttps://example.invalid/whitespace.png">',
])('rejects encoded or whitespace-obscured automatic references: %s', markdown => {
  const html = renderMarkdown(markdown);
  expect(html).not.toContain('example.invalid');
  const template = document.createElement('template'); template.innerHTML = html;
  expect(template.content.querySelector('[src], [href], [xlink\\:href]')).toBeNull();
});

it('removes a pasted base override without turning a local SVG reference into an external resource', () => {
  const html = renderMarkdown('<base href="https://example.invalid/"><svg xml:base="https://example.invalid/"><defs><linearGradient id="paint" /></defs><rect fill="url(#paint)" /></svg>');
  expect(html).not.toContain('example.invalid');
  expect(html).not.toContain('xml:base');
  expect(html).not.toContain('<base');
  expect(html).toContain('fill="url(#paint)"');
});

// SVG image fragments load the document as an image rather than referencing paint.
it.each(['href', 'xlink:href'])('removes SVG image fragment %s references', attribute => {
  const html = renderMarkdown(`<svg><image ${attribute}="#pixel" /></svg>`);
  const template = document.createElement('template'); template.innerHTML = html;
  expect(template.content.querySelector('image').hasAttribute(attribute)).toBe(false);
});

// DOMPurify's default data-URI allowlist excludes input, independently of our
// hook. Keep that policy identical for every HTML spelling of the image type.
it.each(['image', 'IMAGE', 'ImAgE'])('keeps image-input resource policy consistent for type %s', type => {
  for (const source of ['data:image/png;base64,iVBORw0KGgo=', 'https://example.invalid/pixel.png']) {
    const template = document.createElement('template');
    template.innerHTML = renderMarkdown(`<input type="${type}" src="${source}">`);
    const input = template.content.querySelector('input');
    expect(input).not.toBeNull();
    expect(input.hasAttribute('src')).toBe(false);
  }
});
