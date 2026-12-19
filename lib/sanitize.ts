import sanitizeHtml from "sanitize-html";

const options: sanitizeHtml.IOptions = {
  allowedTags: ["h2", "h3", "h4", "p", "strong", "em", "u", "ul", "ol", "li", "a", "img", "blockquote", "code", "pre", "br", "hr"],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    img: ["src", "alt"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  transformTags: {
    a: (tagName, attribs) => {
      const next: Record<string, string> = { rel: "noopener noreferrer" };
      if (attribs.href) {
        next.href = attribs.href;
      }
      if (attribs.target) {
        next.target = attribs.target;
      }
      return { tagName, attribs: next };
    },
  },
};

export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, options);
}
