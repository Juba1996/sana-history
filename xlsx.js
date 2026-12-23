'use strict';

/* Makes an .xlsx file in the browser, with no library and no server: the names and results stay on the teacher's computer.
   build(sheets) → Uint8Array. A sheet: {name, rows, cols: [widths], freeze: [columns, rows], filter: row number, merge: ['A1:F1'],
   heights: {row number: points}}. A cell: a value, or {v, s: style name, f: formula}; text is always written as text, so a
   student called «=1+1» cannot become a formula. */
(() => {
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
    .replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', MAIN = `xmlns="${NS}spreadsheetml/2006/main"`;

  /* the looks a cell can have; a caller adds its own with styles: {name: {bold, size, color, fill, fmt, wrap, center, line}} */
  const STYLES = {
    title: {bold: true, size: 16}, note: {color: '595959'}, head: {bold: true, color: 'FFFFFF', fill: '1C2D44', wrap: true, center: true, line: true},
    text: {line: true}, wrap: {line: true, wrap: true}, center: {line: true, center: true}, bold: {bold: true, line: true}, date: {fmt: 'dd.mm.yyyy', line: true, center: true},
    pct: {fmt: '0%', line: true, center: true}, low: {fmt: '0%', fill: 'F9D9D4', line: true, center: true}, average: {fmt: '0%', bold: true, fill: 'EDEDED', line: true, center: true}
  };
  function stylesXml(styles) {
    const fonts = ['<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>'], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], fmts = [];
    const put = (list, xml) => { const i = list.indexOf(xml); return i < 0 ? list.push(xml) - 1 : i; };
    const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], ids = {};
    for (const [name, s] of Object.entries(styles)) {
      const font = put(fonts, `<font>${s.bold ? '<b/>' : ''}<sz val="${s.size || 11}"/>${s.color ? `<color rgb="FF${s.color}"/>` : ''}<name val="Calibri"/><family val="2"/></font>`);
      const fill = s.fill ? put(fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${s.fill}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
      const fmt = s.fmt ? 164 + put(fmts, s.fmt) : 0;
      ids[name] = xfs.push(`<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${s.line ? 1 : 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">` +
        `<alignment vertical="${s.line ? 'center' : 'bottom'}"${s.center ? ' horizontal="center"' : ''}${s.wrap ? ' wrapText="1"' : ''}/></xf>`) - 1;
    }
    const side = n => `<${n} style="thin"><color rgb="FFBFBFBF"/></${n}>`, list = (tag, items) => `<${tag} count="${items.length}">${items.join('')}</${tag}>`;
    return {ids, xml: `${HEAD}<styleSheet ${MAIN}>${fmts.length ? list('numFmts', fmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(f)}"/>`)) : ''}${list('fonts', fonts)}${list('fills', fills)}` +
      `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(side).join('')}<diagonal/></border></borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${list('cellXfs', xfs)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`};
  }

  const letter = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const ref = (col, row) => letter(col) + (row + 1);
  function cellXml(cell, at, ids) {
    const {v, s, f} = cell && typeof cell === 'object' ? cell : {v: cell}, style = ids[s] ? ` s="${ids[s]}"` : '';
    const empty = v === null || v === undefined || v === '';
    if (empty && !f) return style ? `<c r="${at}"${style}/>` : '';
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${at}"${style}>${f ? `<f>${esc(f)}</f>` : ''}<v>${v}</v></c>`;
    return `<c r="${at}"${style} t="inlineStr"><is><t xml:space="preserve">${esc(v ?? '')}</t></is></c>`;
  }
  function sheetXml({rows, cols = [], freeze, filter, merge = [], heights = {}}, ids, first) {
    const [fx, fy] = freeze || [0, 0], width = Math.max(1, ...rows.map(r => r.length));
    const pane = fx || fy ? `<pane${fx ? ` xSplit="${fx}"` : ''}${fy ? ` ySplit="${fy}"` : ''} topLeftCell="${ref(fx, fy)}" activePane="${fx && fy ? 'bottomRight' : fx ? 'topRight' : 'bottomLeft'}" state="frozen"/>` : '';
    return `${HEAD}<worksheet ${MAIN}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"${first ? ' tabSelected="1"' : ''}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>` +
      (cols.length ? `<cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '') +
      `<sheetData>${rows.map((r, y) => `<row r="${y + 1}"${heights[y + 1] ? ` ht="${heights[y + 1]}" customHeight="1"` : ''}>${r.map((c, x) => cellXml(c, ref(x, y), ids)).join('')}</row>`).join('')}</sheetData>` +
      (filter ? `<autoFilter ref="A${filter[0]}:${letter(width - 1)}${filter[1]}"/>` : '') + (merge.length ? `<mergeCells count="${merge.length}">${merge.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  }
  /* Excel refuses a name with these signs, over 31 letters, or used twice */
  function sheetNames(sheets) {
    const seen = new Set();
    return sheets.map(({name}, i) => {
      let n = String(name).replace(/[[\]*?:/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || String(i + 1);
      while (seen.has(n.toLowerCase())) n = n.slice(0, 27) + ' ' + (i + 1);
      seen.add(n.toLowerCase()); return n;
    });
  }

  /* a zip without compression: a class report is a few dozen kilobytes */
  const TABLE = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = bytes => { let c = 0xffffffff; for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const parts = [], central = []; let at = 0;
    const block = (size, fill) => { const u = new Uint8Array(size), d = new DataView(u.buffer); fill((o, v) => d.setUint16(o, v, true), (o, v) => d.setUint32(o, v, true)); return u; };
    for (const [name, text] of files) {
      const n = new TextEncoder().encode(name), body = new TextEncoder().encode(text), sum = crc(body);
      /* 0x21 is 1 January 1980, the earliest day a zip can hold; 0x800 says the names are UTF-8 */
      const local = block(30, (w, l) => { l(0, 0x04034b50); w(4, 20); w(6, 0x800); w(12, 0x21); l(14, sum); l(18, body.length); l(22, body.length); w(26, n.length); });
      central.push(block(46, (w, l) => { l(0, 0x02014b50); w(4, 20); w(6, 20); w(8, 0x800); w(14, 0x21); l(16, sum); l(20, body.length); l(24, body.length); w(28, n.length); l(42, at); }), n);
      parts.push(local, n, body); at += 30 + n.length + body.length;
    }
    const size = central.reduce((s, u) => s + u.length, 0);
    const all = [...parts, ...central, block(22, (w, l) => { l(0, 0x06054b50); w(8, files.length); w(10, files.length); l(12, size); l(16, at); })];
    const out = new Uint8Array(all.reduce((s, u) => s + u.length, 0)); let i = 0;
    for (const u of all) { out.set(u, i); i += u.length; }
    return out;
  }

  function build(sheets, styles = {}) {
    const {ids, xml} = stylesXml({...STYLES, ...styles}), names = sheetNames(sheets), type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const rel = (id, kind, target) => `<Relationship Id="${id}" Type="${NS}officeDocument/2006/relationships/${kind}" Target="${target}"/>`, rels = list => `${HEAD}<Relationships xmlns="${NS}package/2006/relationships">${list.join('')}</Relationships>`;
    return zip([
      ['[Content_Types].xml', `${HEAD}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', rels([rel('rId1', 'officeDocument', 'xl/workbook.xml')])],
      ['xl/workbook.xml', `${HEAD}<workbook ${MAIN} xmlns:r="${NS}officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', rels([...sheets.map((_, i) => rel('rId' + (i + 1), 'worksheet', `worksheets/sheet${i + 1}.xml`)), rel('rId' + (sheets.length + 1), 'styles', 'styles.xml')])],
      ['xl/styles.xml', xml],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, ids, !i)])]);
  }
  /* a moment as Excel's day number, in Kazakhstan time (UTC+5) */
  const day = t => Math.floor((t + 5 * 3600e3) / 86400e3) + 25569;

  /* a file name in Latin letters: some browsers and mail systems turn a Cyrillic name into «download» */
  const LATIN = {а:'a',ә:'a',б:'b',в:'v',г:'g',ғ:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',қ:'q',л:'l',м:'m',н:'n',ң:'n',о:'o',ө:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ұ:'u',ү:'u',ф:'f',х:'h',һ:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',і:'i',ь:'',э:'e',ю:'iu',я:'ia'};
  const latin = (name, max) => [...String(name).toLowerCase()].map(c => LATIN[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max);

  window.SANA_XLSX = {build, day, letter, latin};
})();
