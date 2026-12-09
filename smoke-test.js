'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createPdf } = require('./pdf-writer');
const { createTransport } = require('./mailer');

const pdf = createPdf([
  { text: 'Invoice INV-1001', bold: true, size: 18 },
  { text: 'Total 1250.00 USD' },
]);

assert.strictEqual(pdf.subarray(0, 8).toString('latin1'), '%PDF-1.4', 'PDF header');
const body = pdf.toString('latin1');
assert.ok(body.includes('INV-1001'), 'invoice number is in the page content');
assert.ok(body.includes('startxref'), 'cross-reference trailer is present');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-demo-'));
try {
  const transport = createTransport({ mode: 'mock', outbox: dir });
  const attachment = path.join(dir, 'INV-1001.pdf');
  fs.writeFileSync(attachment, pdf);

  const sent = transport.send({
    from: 'billing@example.invalid',
    to: 'layla@example.invalid',
    subject: 'Invoice INV-1001',
    text: 'Attached.',
    attachmentPath: attachment,
  });

  assert.ok(sent.id.startsWith('mock-'), 'mock transport returns an id');
  const eml = fs.readFileSync(path.join(dir, 'INV-1001.eml'), 'utf8');
  assert.ok(eml.includes('To: layla@example.invalid'), 'recipient header written');
  assert.ok(eml.includes('Subject: Invoice INV-1001'), 'subject header written');

  assert.throws(() => createTransport({ mode: 'live' }), /refusing to run/, 'live mode is refused');
  console.log('smoke test passed');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
