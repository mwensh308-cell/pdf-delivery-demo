'use strict';

const fs = require('fs');
const path = require('path');

// The interface the demo is written against:
//   transport.send({ from, to, subject, text, attachmentPath }) -> { id }
//
// Only the mock transport ships here. It writes a .eml file into the outbox
// folder and never opens a connection. A production build adds one more
// transport that talks to a mail API with an authenticated key; the rest of
// the pipeline stays the same.

function mockTransport({ outbox }) {
  return {
    name: 'mock',
    send({ from, to, subject, text, attachmentPath }) {
      const id = `mock-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      const message = [
        `From: ${from}`,
        `To: ${to}`,
        `Subject: ${subject}`,
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: <${id}@example.invalid>`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        '',
        text,
        '',
        `[mock mode: attachment not transmitted, ${path.basename(attachmentPath)} stayed on disk]`,
        '',
      ].join('\r\n');

      const name = path.basename(attachmentPath, '.pdf');
      fs.writeFileSync(path.join(outbox, `${name}.eml`), message, 'utf8');
      return { id };
    },
  };
}

function createTransport(config) {
  if (config.mode !== 'mock') {
    throw new Error(
      `refusing to run: config.mode is "${config.mode}". This demo only delivers in "mock" mode.`
    );
  }
  return mockTransport(config);
}

module.exports = { createTransport, mockTransport };
