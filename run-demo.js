'use strict';

const fs = require('fs');
const path = require('path');
const { createPdf } = require('./pdf-writer');
const { createTransport } = require('./mailer');

const root = __dirname;

function loadConfig() {
  const local = path.join(root, 'config.json');
  const configPath = fs.existsSync(local) ? local : path.join(root, 'config.example.json');
  return { config: JSON.parse(fs.readFileSync(configPath, 'utf8')), configPath };
}

function fill(template, invoice, company) {
  return template
    .replace(/\{\{invoiceNumber\}\}/g, invoice.number)
    .replace(/\{\{company\}\}/g, company.name);
}

function money(amount, currency) {
  return `${amount.toFixed(2)} ${currency}`;
}

function invoiceLines(invoice, company, currency) {
  const lines = [
    { text: company.name, bold: true, size: 16 },
    { text: company.address, size: 10 },
    { text: `Tax ID ${company.taxId}`, size: 10 },
    { text: '', gap: 14 },
    { text: `Invoice ${invoice.number}`, bold: true, size: 14 },
    { text: `Issued ${invoice.issued}`, size: 10 },
    { text: `Due ${invoice.due}`, size: 10 },
    { text: '', gap: 14 },
    { text: 'Bill to', bold: true, size: 11 },
    { text: invoice.customer.name, size: 10 },
    { text: invoice.customer.email, size: 10 },
    { text: invoice.customer.address, size: 10 },
    { text: '', gap: 18 },
    { text: 'Description', bold: true, size: 10, x: 0 },
    { text: 'Qty', bold: true, size: 10, x: 330, gap: 0 },
    { text: 'Unit', bold: true, size: 10, x: 380, gap: 0 },
    { text: 'Amount', bold: true, size: 10, x: 440, gap: 0 },
  ];

  let total = 0;
  for (const item of invoice.items) {
    const amount = item.quantity * item.unitPrice;
    total += amount;
    lines.push({ text: item.description, size: 10, x: 0 });
    lines.push({ text: String(item.quantity), size: 10, x: 330, gap: 0 });
    lines.push({ text: money(item.unitPrice, currency), size: 10, x: 380, gap: 0 });
    lines.push({ text: money(amount, currency), size: 10, x: 440, gap: 0 });
  }

  lines.push({ text: '', gap: 14 });
  lines.push({ text: `Total due: ${money(total, currency)}`, bold: true, size: 12 });
  lines.push({ text: `Payment terms: ${invoice.terms}`, size: 10 });
  return lines;
}

function bodyText(invoice, company, currency) {
  return [
    `Hello ${invoice.customer.name},`,
    '',
    `Attached is invoice ${invoice.number} (${company.name}).`,
    `Amount due: ${money(invoice.total, currency)}, due ${invoice.due}.`,
    '',
    'This message was produced by a demo pipeline; no mail was actually sent.',
  ].join('\n');
}

function main() {
  const { config, configPath } = loadConfig();
  const invoices = JSON.parse(fs.readFileSync(path.join(root, 'sample-invoices.json'), 'utf8'));
  const outbox = path.join(root, config.outbox);
  fs.mkdirSync(outbox, { recursive: true });

  const transport = createTransport(config);
  console.log(`config ${path.basename(configPath)} | mode ${config.mode} | transport ${transport.name}`);

  let grandTotal = 0;
  for (const invoice of invoices) {
    const pdf = createPdf(invoiceLines(invoice, config.company, config.currency));
    const pdfPath = path.join(outbox, `${invoice.number}.pdf`);
    fs.writeFileSync(pdfPath, pdf);

    const result = transport.send({
      from: config.mailer.from,
      to: invoice.customer.email,
      subject: fill(config.mailer.subjectTemplate, invoice, config.company),
      text: bodyText(invoice, config.company, config.currency),
      attachmentPath: pdfPath,
    });

    grandTotal += invoice.total;
    console.log(`delivered ${invoice.number} -> ${invoice.customer.email} (${pdf.length} bytes, ${result.id})`);
  }

  console.log(`${invoices.length} document(s) written to ${config.outbox}/, total ${money(grandTotal, config.currency)}`);
}

if (require.main === module) {
  main();
}

module.exports = { loadConfig, invoiceLines, bodyText, money, main };
