// Turns the model's markdown links and bare URLs into React links. Only http(s) URLs become links,
// and nothing is ever inserted as HTML, so a model answer can't inject markup into the page.

const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s)]*[^\s).,;:!?'"])/g;

const anchor = (href, text, key) => (
  <a key={key} href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
);

export function linkify(text) {
  const clean = String(text ?? "").replace(/\*\*(.+?)\*\*/g, "$1");
  const parts = [];
  let last = 0;
  for (const m of clean.matchAll(LINK)) {
    if (m.index > last) parts.push(clean.slice(last, m.index));
    const [, label, href, bare] = m;
    parts.push(bare ? anchor(bare, bare.replace(/^https?:\/\//, ""), m.index) : anchor(href, label, m.index));
    last = m.index + m[0].length;
  }
  if (last < clean.length) parts.push(clean.slice(last));
  return parts;
}
