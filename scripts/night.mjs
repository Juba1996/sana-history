/* The old styles were drawn in dark teal. The build turns that family of colours into the night blue of the home page,
   so that every page belongs to one site and the old style files stay as they are. Greens, reds and golds keep their meaning. */
const HUE = 214;
const hsl = (r, g, b) => {
  const [x, y, z] = [r / 255, g / 255, b / 255], max = Math.max(x, y, z), min = Math.min(x, y, z), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  return [60 * (max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4), d / (1 - Math.abs(2 * l - 1)), l];
};
const rgb = (h, s, l) => {
  const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
};
export function night(r, g, b) {
  const [h, s, l] = hsl(r, g, b), cool = h >= 160 && h <= 226;
  if (s < .04) return [r, g, b];
  if (cool && l < .42 && s < .75) return rgb(HUE, Math.min(.55, Math.max(.36, s + .15)), l < .2 ? l * 1.25 + .004 : l);
  if (h >= 28 && h < 130 && l < .22 && s < .3) return rgb(HUE, .42, l * 1.25); // olive and brown shades of the same panels
  if (cool && l < .9 && s < .3) return rgb(HUE, Math.max(.24, s), l); // grey text on them
  return [r, g, b];
}

/* On the cream paper of theme.css the same parts need their light pair: a dark field becomes a pale one, pale words become dark. */
const kind = (h, s) => s < .2 || (h > 158 && h < 330) || (h >= 28 && h < 85 && s < .32) ? 'plain' : h >= 28 && h < 85 ? 'gold' : 'sign'; // a sign: green for right, red for wrong
export function paper(prop, r, g, b) {
  const [h, s, l] = hsl(r, g, b), k = kind(h, s);
  if (prop === 'text') {
    if (l < .5) return [r, g, b];
    return k === 'gold' && s > .45 ? rgb(38, .77, .27) : k === 'sign' ? rgb(h, .6, .26) : rgb(212, .24, Math.max(.13, .62 - l * .52));
  }
  if (prop === 'line') return l > .75 ? [r, g, b] : k === 'sign' ? rgb(h, .4, .45) : rgb(44, .3, k === 'gold' ? .6 : .74);
  if (l > .45) return [r, g, b];
  return k === 'sign' ? rgb(h, .5, .88) : rgb(43, .75, l < .17 ? .985 : Math.max(.86, .985 - (l - .17))) /* a chosen one is a little darker */;
}
const hex = v => v.toString(16).padStart(2, '0');
const colours = (css, change) => css
  .replace(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])/gi, (all, code) => {
    const full = code.length < 6 ? [...code].map(c => c + c).join('') : code;
    const from = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16)), to = change(...from);
    return to.every((v, i) => v === from[i]) ? all : '#' + to.map(hex).join('') + full.slice(6);
  })
  .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g, (all, r, g, b) => all.replace(/\(.*/, '(') + change(+r, +g, +b).join(','));
/* small headings in capitals become ordinary words; codes one types and the certificate keep theirs */
const lower = css => css.replace(/([^{}]*)\{([^{}]*text-transform:\s*uppercase[^{}]*)\}/g, (all, head, body) => /input|cert-/.test(head) ? all
  : `${head}{${body.replace(/text-transform:\s*uppercase;?/, '').replace(/letter-spacing:[^;]*;?/, '')}}`);
export const nightCss = css => lower(colours(css, night));

/* the rules of a (minified) style file that set a colour, once more, for what lies on the paper */
const PROP = p => /^(color|fill|-webkit-text-fill-color|text-decoration-color|caret-color)$/.test(p) ? 'text' : /^(border|outline)/.test(p) || p === 'stroke' ? 'line' : /^background/.test(p) ? 'field' : '';
const split = (text, by) => { const out = ['']; let depth = 0; for (const c of text) { if (c === '(' || c === '[') depth++; if (c === ')' || c === ']') depth--; if (c === by && !depth) out.push(''); else out[out.length - 1] += c; } return out; };
export function paperCss(css, on) {
  let out = '', i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    let end = open + 1, depth = 1; while (depth) { const c = css[end++]; if (c === '{') depth++; else if (c === '}') depth--; }
    const head = css.slice(i, open).trim().replace(/^.*;/s, ''), body = css.slice(open + 1, end - 1); i = end;
    if (/^@(media|supports)/.test(head)) { const inner = paperCss(body, on); if (inner) out += `${head}{${inner}}`; continue; }
    if (head[0] === '@' || /\.(btn|unit-cover|book-cover)\b/.test(head)) continue; // a gold button and the words on pictures stay as they are
    const kept = split(body, ';').map(d => { const at = d.indexOf(':'), name = d.slice(0, at).trim(), prop = PROP(name); if (!prop || !/#|rgb/.test(d) || /url\(/.test(d)) return '';
      const light = `${name}:${colours(d.slice(at + 1), (...c) => paper(prop, ...c))}`; return light === nightCss(d) ? '' : light; }).filter(Boolean);
    if (!kept.length) continue;
    /* the condition goes to the last part of the selector, before ::before and the like */
    out += split(head, ',').map(s => s.trim().replace(/(::?(before|after|marker|placeholder|selection|-webkit-[a-z-]+|-moz-[a-z-]+))?$/, end => on + end)).join(',') + `{${kept.join(';')}}`;
  }
  return out;
}
