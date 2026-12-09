# PDF delivery demo

A small pipeline for the job I keep running into: someone fills in a form, the
server builds a PDF for them, and the PDF is mailed back. This demo builds the
document and hands it to a mailer interface.

Everything in it is synthetic. There is no customer data, no credentials, no
mail server, and no deployment URL. Delivery is mocked: the mailer writes `.eml`
files into a local `outbox/` folder instead of opening a connection.

## What it shows

- `pdf-writer.js`: a dependency-free PDF 1.4 writer. Page setup, two fonts, text
  positioning, and a cross-reference table whose offsets are measured while the
  file is assembled.
- `run-demo.js`: reads sample invoice data, renders one PDF per invoice, and
  delivers it through the transport.
- `mailer.js`: the transport interface the rest of the code is written against,
  plus the mock implementation. A production build adds one more transport that
  talks to a mail API with an authenticated key; nothing else changes.
- `smoke-test.js`: end-to-end check of the PDF output and the mailer, including
  a check that a non-mock config is refused.

## Run it

Node 18 or newer. No dependencies, no install step.

```bash
node run-demo.js    # writes outbox/INV-1001.pdf, outbox/INV-1001.eml, ...
node smoke-test.js  # prints "smoke test passed"
```

## Files

| file | purpose |
| --- | --- |
| `run-demo.js` | config, invoice rendering, delivery loop |
| `pdf-writer.js` | minimal PDF writer |
| `mailer.js` | mock transport and the interface a real one implements |
| `config.example.json` | placeholder configuration, `mode` is `mock` |
| `sample-invoices.json` | synthetic invoice data |
| `smoke-test.js` | assertions over the generated PDF and outbox |

## Design notes

- The guard in `createTransport` refuses to run unless `config.mode` is `mock`,
  so this code cannot send real mail by accident.
- Real configuration is read from `config.json` when it exists; that file and
  `outbox/` are git-ignored.
- The PDF writer handles ASCII text only. Non-Latin text would need an embedded
  font and a different encoding, which is out of scope here.
