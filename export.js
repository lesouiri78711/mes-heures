/* Mes Heures — exports : PDF (canvas -> JPEG -> PDF), Excel .xlsx, partage */
(function (global) {
  'use strict';
  const L = global.MHLogic;
  const FONT = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  function xmlEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function safeName(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'Equipe'; }
  function fileBase(model) { return 'Heures_' + safeName(model.exportName) + '_' + model.fileTag; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowFR() { const d = new Date(); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' à ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }

  /* ============================ PDF ============================ */
  const PW = 841.89, PH = 595.28;
  const PDF_TOP = 20, DOC_H = 22, TITLE_BAND = 23, HEADER_H = 29, SPACER = 10, BOTTOM = 28;
  function pdfColumns() {
    const mx = 26, usable = PW - 2 * mx;
    const fixed = [50, 66, 68, 200];
    const dw = (usable - fixed.reduce(function (a, b) { return a + b; }, 0)) / 7;
    const cols = [
      { key: 'semaine', label: 'Semaine', w: fixed[0] }, { key: 'affaire', label: 'Affaire', w: fixed[1] },
      { key: 'heures', label: 'Heures\ntravaillées', w: fixed[2] }, { key: 'intitule', label: 'Intitulé', w: fixed[3] }
    ];
    ['Lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'].forEach(function (lab) { cols.push({ key: 'jour', label: lab, w: dw }); });
    return { mx: mx, usable: usable, cols: cols };
  }
  function setFont(ctx, weight, size) { ctx.font = weight + ' ' + size + 'px ' + FONT; }
  function fitSize(ctx, text, maxW, weight, start, min) { let s = start; while (s > min) { setFont(ctx, weight, s); if (ctx.measureText(text).width <= maxW) break; s -= 0.25; } setFont(ctx, weight, s); return s; }
  function drawFitted(ctx, text, x, y, maxW, weight, size, align, color) {
    setFont(ctx, weight, size); let t = String(text);
    if (ctx.measureText(t).width > maxW) { while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); t = t.replace(/\s+$/, '') + '…'; }
    ctx.fillStyle = color || '#111827'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
  }
  function rowHeight(r) { return r.kind === 'data' ? 22 : 21; }

  function paginate(model) {
    const pageBottom = PH - BOTTOM; const pages = []; let page, cursor;
    function newPage() { page = { sections: [] }; pages.push(page); cursor = PDF_TOP + DOC_H; }
    newPage();
    model.blocks.forEach(function (block) {
      let remaining = block.rows.slice(); let cont = false;
      while (remaining.length) {
        if (cursor + TITLE_BAND + HEADER_H + rowHeight(remaining[0]) > pageBottom) newPage();
        const section = { title: block.titre + (cont ? '  (suite)' : ''), rows: [] };
        cursor += TITLE_BAND + HEADER_H;
        while (remaining.length && cursor + rowHeight(remaining[0]) <= pageBottom) { const r = remaining.shift(); section.rows.push(r); cursor += rowHeight(r); }
        page.sections.push(section); cont = true;
        if (remaining.length) newPage();
      }
      cursor += SPACER;
    });
    return pages;
  }

  async function renderPageCanvas(model, page, pageIndex, pageCount, footerLeft) {
    const scale = 2.5;
    const c = document.createElement('canvas'); c.width = Math.round(PW * scale); c.height = Math.round(PH * scale);
    const ctx = c.getContext('2d'); ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, PW, PH);
    const gc = pdfColumns(); const mx = gc.mx, usable = gc.usable, cols = gc.cols;
    const xs = [mx]; cols.forEach(function (col) { xs.push(xs[xs.length - 1] + col.w); });
    const line = '#2F3A45';
    // Titre du document
    const ds = fitSize(ctx, model.docTitle, usable - 4, 'bold', 14.2, 9);
    ctx.fillStyle = '#0B1F33'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; setFont(ctx, 'bold', ds);
    ctx.fillText(model.docTitle, mx, PDF_TOP + DOC_H / 2 - 1);
    ctx.fillStyle = '#E8730C'; ctx.fillRect(mx, PDF_TOP + DOC_H - 2.5, 34, 2.2);
    let y = PDF_TOP + DOC_H;
    page.sections.forEach(function (section, si) {
      // Bandeau du collaborateur
      ctx.fillStyle = '#E3EDF5'; ctx.fillRect(mx, y, usable, TITLE_BAND);
      ctx.strokeStyle = line; ctx.lineWidth = 0.9; ctx.strokeRect(mx, y, usable, TITLE_BAND);
      drawFitted(ctx, section.title, mx + usable / 2, y + TITLE_BAND / 2, usable - 16, 'bold', 12.2, 'center', '#0B1F33');
      y += TITLE_BAND;
      // En-têtes de colonnes
      ctx.fillStyle = '#F1F4F7'; ctx.fillRect(mx, y, usable, HEADER_H);
      cols.forEach(function (col, i) {
        const cx = xs[i] + col.w / 2; const lines = col.label.split('\n');
        setFont(ctx, 'bold', 9.6); ctx.fillStyle = '#111827'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (lines.length === 1) ctx.fillText(lines[0], cx, y + HEADER_H / 2);
        else { ctx.fillText(lines[0], cx, y + HEADER_H / 2 - 5); ctx.fillText(lines[1], cx, y + HEADER_H / 2 + 5); }
      });
      ctx.strokeStyle = line; ctx.lineWidth = 0.8;
      for (let i = 0; i <= cols.length; i++) { ctx.beginPath(); ctx.moveTo(xs[i], y); ctx.lineTo(xs[i], y + HEADER_H); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx + usable, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx, y + HEADER_H); ctx.lineTo(mx + usable, y + HEADER_H); ctx.stroke();
      y += HEADER_H;
      // Lignes
      section.rows.forEach(function (r) {
        const h = rowHeight(r); const cy = y + h / 2;
        if (r.kind === 'total') { ctx.fillStyle = '#F4CCCC'; ctx.fillRect(mx, y, usable, h); }
        if (r.kind === 'data') {
          drawFitted(ctx, r.semaine, xs[0] + cols[0].w / 2, cy, cols[0].w - 6, 'normal', 10, 'center');
          drawFitted(ctx, r.affaire, xs[1] + cols[1].w / 2, cy, cols[1].w - 6, 'normal', 10, 'center');
          drawFitted(ctx, L.fmtNum(r.heures), xs[2] + cols[2].w / 2, cy, cols[2].w - 6, 'bold', 10, 'center');
          drawFitted(ctx, r.intitule, xs[3] + 6, cy, cols[3].w - 12, 'normal', 10, 'left');
          for (let i = 0; i < 7; i++) { if (r.jours[i] > 0) drawFitted(ctx, L.fmtNum(r.jours[i]), xs[4 + i] + cols[4 + i].w / 2, cy, cols[4 + i].w - 4, 'normal', 10, 'center'); }
        } else if (r.kind === 'total') {
          drawFitted(ctx, r.label, xs[0] + 7, cy, cols[0].w + cols[1].w - 12, 'bold', 10, 'left');
          drawFitted(ctx, L.fmtNum(r.heures), xs[2] + cols[2].w / 2, cy, cols[2].w - 6, 'bold', 10, 'center');
          if (r.jours) for (let i = 0; i < 7; i++) { if (r.jours[i] > 0) drawFitted(ctx, L.fmtNum(r.jours[i]), xs[4 + i] + cols[4 + i].w / 2, cy, cols[4 + i].w - 4, 'bold', 10, 'center'); }
        } else if (r.kind === 'grand') {
          drawFitted(ctx, 'Total', xs[2] - 9, cy, cols[0].w + cols[1].w - 10, 'bold', 10.3, 'right');
          drawFitted(ctx, L.fmtNum(r.heures), xs[2] + cols[2].w / 2, cy, cols[2].w - 6, 'bold', 10.3, 'center');
        }
        ctx.strokeStyle = line; ctx.lineWidth = 0.8;
        for (let i = 0; i <= cols.length; i++) { ctx.beginPath(); ctx.moveTo(xs[i], y); ctx.lineTo(xs[i], y + h); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(mx, y + h); ctx.lineTo(mx + usable, y + h); ctx.stroke();
        y += h;
      });
      y += SPACER;
    });
    // Pied de page
    ctx.fillStyle = '#6B7280'; ctx.textBaseline = 'middle'; ctx.font = 'normal 8px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText('Mes Heures  •  ' + footerLeft, mx, PH - 17);
    ctx.textAlign = 'right'; ctx.fillText('Page ' + (pageIndex + 1) + ' / ' + pageCount, mx + usable, PH - 17);
    return { dataUrl: c.toDataURL('image/jpeg', 0.93), width: c.width, height: c.height };
  }

  function dataUrlToBytes(dataUrl) { const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1); const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function asciiBytes(s) { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function concatBytes(list) { let n = 0; list.forEach(function (b) { n += b.length; }); const out = new Uint8Array(n); let o = 0; list.forEach(function (b) { out.set(b, o); o += b.length; }); return out; }
  function buildPdf(pages, imgW, imgH) {
    const parts = []; let total = 0; function push(b) { parts.push(b); total += b.length; }
    const offsets = []; const N = 2 + pages.length * 3;
    function obj(num, arr) { offsets[num] = total; push(asciiBytes(num + ' 0 obj\n')); arr.forEach(push); push(asciiBytes('\nendobj\n')); }
    push(asciiBytes('%PDF-1.4\n%')); push(new Uint8Array([0xE2, 0xE3, 0xCF, 0xD3])); push(asciiBytes('\n'));
    obj(1, [asciiBytes('<< /Type /Catalog /Pages 2 0 R >>')]);
    obj(2, [asciiBytes('<< /Type /Pages /Kids [' + pages.map(function (_, i) { return (3 + 3 * i) + ' 0 R'; }).join(' ') + '] /Count ' + pages.length + ' >>')]);
    pages.forEach(function (pg, i) {
      const page = 3 + 3 * i, img = 4 + 3 * i, cont = 5 + 3 * i; const bytes = dataUrlToBytes(pg);
      obj(page, [asciiBytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + img + ' 0 R >> >> /Contents ' + cont + ' 0 R >>')]);
      obj(img, [asciiBytes('<< /Type /XObject /Subtype /Image /Width ' + imgW + ' /Height ' + imgH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + bytes.length + ' >>\nstream\n'), bytes, asciiBytes('\nendstream')]);
      const content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
      obj(cont, [asciiBytes('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream')]);
    });
    const xrefStart = total; let xref = 'xref\n0 ' + (N + 1) + '\n0000000000 65535 f \n';
    for (let i = 1; i <= N; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    push(asciiBytes(xref)); push(asciiBytes('trailer\n<< /Size ' + (N + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF'));
    return concatBytes(parts);
  }
  async function makePdf(model, opts) {
    opts = opts || {};
    const footerLeft = opts.footer || ('Généré le ' + nowFR());
    const pages = paginate(model); const dataUrls = []; let imgW = 0, imgH = 0;
    for (let i = 0; i < pages.length; i++) { const pg = await renderPageCanvas(model, pages[i], i, pages.length, footerLeft); dataUrls.push(pg.dataUrl); imgW = pg.width; imgH = pg.height; }
    return { blob: new Blob([buildPdf(dataUrls, imgW, imgH)], { type: 'application/pdf' }), filename: fileBase(model) + '.pdf', pages: pages.length };
  }

  /* ============================ XLSX ============================ */
  const CRC_TABLE = (function () { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    const enc = new TextEncoder(); const d = new Date();
    const dosTime = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() & 63) >> 1);
    const dosDate = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    const local = [], central = []; let offset = 0;
    files.forEach(function (f) {
      const name = enc.encode(f.name); const data = f.data; const crc = crc32(data);
      const lh = new Uint8Array(30 + name.length); const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true); lv.setUint16(10, dosTime, true); lv.setUint16(12, dosDate, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true); lh.set(name, 30);
      local.push(lh, data);
      const ch = new Uint8Array(46 + name.length); const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true); cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true); ch.set(name, 46);
      central.push(ch); offset += lh.length + data.length;
    });
    const cOffset = offset; let cSize = 0; central.forEach(function (c) { cSize += c.length; });
    const end = new Uint8Array(22); const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(4, 0, true); ev.setUint16(6, 0, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cSize, true); ev.setUint32(16, cOffset, true); ev.setUint16(20, 0, true);
    return concatBytes(local.concat(central, [end]));
  }
  const STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="4"><font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="15"/><color rgb="FF0B1F33"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="12"/><color rgb="FF0B1F33"/><name val="Calibri"/><family val="2"/></font></fonts>' +
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4CCCC"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F4F7"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EDF5"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF404040"/></left><right style="thin"><color rgb="FF404040"/></right><top style="thin"><color rgb="FF404040"/></top><bottom style="thin"><color rgb="FF404040"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="11">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>';

  function xlsxBytes(model) {
    const enc = new TextEncoder();
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
    function cellStr(ref, s, style) { return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(s) + '</t></is></c>'; }
    function cellNum(ref, v, style) { return '<c r="' + ref + '" s="' + style + '"><v>' + v + '</v></c>'; }
    function cellEmpty(ref, style) { return '<c r="' + ref + '" s="' + style + '"/>'; }
    const rowsXml = [], merges = []; let r = 1;
    rowsXml.push('<row r="1" ht="26" customHeight="1">' + cellStr('A1', model.docTitle, 1) + '</row>'); merges.push('A1:K1'); r = 3;
    const headers = ['Semaine', 'Affaire', 'Heures travaillées', 'Intitulé', 'Lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    model.blocks.forEach(function (block, bi) {
      // Bandeau collaborateur
      let bt = ''; for (let i = 0; i < 11; i++) bt += i === 0 ? cellStr('A' + r, block.titre, 10) : cellEmpty(letters[i] + r, 10);
      merges.push('A' + r + ':K' + r);
      rowsXml.push('<row r="' + r + '" ht="24" customHeight="1">' + bt + '</row>'); r++;
      rowsXml.push('<row r="' + r + '" ht="32" customHeight="1">' + headers.map(function (h, i) { return cellStr(letters[i] + r, h, 2); }).join('') + '</row>'); r++;
      block.rows.forEach(function (row) {
        if (row.kind === 'data') {
          let cells = cellStr('A' + r, row.semaine, 4) + cellStr('B' + r, row.affaire, 4) + cellNum('C' + r, row.heures, 4) + cellStr('D' + r, row.intitule, 3);
          for (let i = 0; i < 7; i++) { const v = row.jours[i]; cells += v > 0 ? cellNum(letters[4 + i] + r, v, 4) : cellEmpty(letters[4 + i] + r, 4); }
          rowsXml.push('<row r="' + r + '" ht="21" customHeight="1">' + cells + '</row>');
        } else if (row.kind === 'total') {
          let cells = cellStr('A' + r, row.label, 5) + cellEmpty('B' + r, 7) + cellNum('C' + r, row.heures, 6) + cellEmpty('D' + r, 7);
          for (let i = 0; i < 7; i++) { const v = row.jours ? row.jours[i] : 0; cells += v > 0 ? cellNum(letters[4 + i] + r, v, 7) : cellEmpty(letters[4 + i] + r, 7); }
          merges.push('A' + r + ':B' + r); rowsXml.push('<row r="' + r + '" ht="21" customHeight="1">' + cells + '</row>');
        } else if (row.kind === 'grand') {
          let cells = cellStr('A' + r, 'Total', 8) + cellEmpty('B' + r, 4) + cellNum('C' + r, row.heures, 9); for (let i = 3; i < 11; i++) cells += cellEmpty(letters[i] + r, 4);
          merges.push('A' + r + ':B' + r); rowsXml.push('<row r="' + r + '" ht="22" customHeight="1">' + cells + '</row>');
        }
        r++;
      });
      if (bi < model.blocks.length - 1) { rowsXml.push('<row r="' + r + '" ht="9" customHeight="1"/>'); r++; }
    });
    const last = r - 1;
    const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:K' + last + '"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols><col min="1" max="1" width="11.5" customWidth="1"/><col min="2" max="2" width="13.5" customWidth="1"/><col min="3" max="3" width="13.5" customWidth="1"/><col min="4" max="4" width="36" customWidth="1"/><col min="5" max="11" width="9.8" customWidth="1"/></cols><sheetData>' + rowsXml.join('') + '</sheetData><mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Pointage" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const wbrels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    return zipStore([{ name: '[Content_Types].xml', data: enc.encode(ct) }, { name: '_rels/.rels', data: enc.encode(rels) }, { name: 'xl/workbook.xml', data: enc.encode(workbook) }, { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(wbrels) }, { name: 'xl/styles.xml', data: enc.encode(STYLES_XML) }, { name: 'xl/worksheets/sheet1.xml', data: enc.encode(sheet) }]);
  }
  function makeXlsx(model) { return { blob: new Blob([xlsxBytes(model)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename: fileBase(model) + '.xlsx' }; }

  /* ============================ Partage / téléchargement ============================ */
  function downloadBlob(blob, filename) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 8000); }
  function resumeTexte(model) {
    const lines = [model.docTitle, ''];
    model.blocks.forEach(function (b) {
      const parts = [];
      if (model.mode === 'semaine') { b.rows.forEach(function (r) { if (r.kind === 'data' && r.heures > 0) parts.push(r.intitule + ' ' + L.fmtHeures(r.heures)); }); lines.push(b.titre + ' : ' + parts.join(' · ') + ' → ' + L.fmtHeures(b.total)); }
      else lines.push(b.titre + ' : ' + L.fmtHeures(b.total));
    });
    lines.push(''); lines.push('Total équipe : ' + L.fmtHeures(model.grand)); lines.push('Tableau généré avec Mes Heures.');
    return lines.join('\n');
  }
  async function shareFile(blob, filename, text) {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Mes heures', text: text }); return 'file'; }
    if (navigator.share) { await navigator.share({ title: 'Mes heures', text: text }); return 'text'; }
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return 'copied'; }
    return 'unsupported';
  }
  global.MHExport = { makePdf: makePdf, makeXlsx: makeXlsx, downloadBlob: downloadBlob, shareFile: shareFile, resumeTexte: resumeTexte, xlsxBytes: xlsxBytes, safeName: safeName };
})(typeof window !== 'undefined' ? window : globalThis);
