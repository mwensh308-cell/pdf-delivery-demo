'use strict';

// Minimal, dependency-free PDF writer: PDF 1.4, one A4 page, Helvetica.
// The document is assembled by hand and the xref offsets are measured while
// building it, so there is no install step and no library to trust.

const PAGE_WIDTH = 595; // A4 at 72 dpi
const PAGE_HEIGHT = 842;
const MARGIN = 56;

function escapeText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

// lines: [{ text, size = 11, bold = false, gap, x }]
function buildContentStream(lines) {
  const parts = ['BT'];
  let y = PAGE_HEIGHT - MARGIN;

  for (const line of lines) {
    const size = line.size || 11;
    const font = line.bold ? '/F2' : '/F1';
    const x = MARGIN + (line.x || 0);
    y -= line.gap === undefined ? size + 6 : line.gap;
    parts.push(`${font} ${size} Tf`);
    parts.push(`1 0 0 1 ${x} ${y} Tm`);
    parts.push(`(${escapeText(line.text)}) Tj`);
  }

  parts.push('ET');
  return parts.join('\n');
}

function createPdf(lines) {
  const content = buildContentStream(lines);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [];

  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
}

module.exports = { createPdf, buildContentStream };
