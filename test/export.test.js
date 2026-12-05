const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:net');
const { once } = require('node:events');
const vm = require('node:vm');

let child, base;
before(async () => {
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise((resolve, reject) => reservation.close(err => err ? reject(err) : resolve()));
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('demo server did not start')), 5000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`demo server exited: ${code}`)); });
    child.stdout.once('data', () => { clearTimeout(timer); resolve(); });
  });
});
after(async () => {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = once(child, 'exit');
    child.kill();
    await exited;
  }
});

// Execute the fixture's inline click handler using a minimal DOM double.
// The HTTP response and CSV content are tested against the real demo server.
async function clickExport(path) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200);
  const html = await response.text();
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const button = {}, status = { textContent: '' }, downloads = [];
  const document = {
    getElementById(id) { return id === 'export' ? button : status; },
    createElement(tag) {
      assert.equal(tag, 'a');
      return { click() { downloads.push({ href: this.href, filename: this.download }); }, remove() {} };
    },
    body: { appendChild() {} },
  };
  vm.runInNewContext(script, { document });
  let error;
  try { button.onclick(); } catch (e) { error = e; }
  return { status: status.textContent, downloads, error };
}

test('working report export requests a real CSV attachment with exact data', async () => {
  const click = await clickExport('/reports');
  assert.equal(click.error, undefined);
  assert.equal(click.status, 'Export ready: reports.csv');
  assert.deepEqual(click.downloads, [{ href: '/exports/reports.csv', filename: 'reports.csv' }]);
  const response = await fetch(base + click.downloads[0].href);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/csv/);
  assert.equal(response.headers.get('content-disposition'), 'attachment; filename="reports.csv"');
  assert.equal(await response.text(), 'report_id,total_cents\r\nR-1001,12500\r\nR-1002,4200\r\n');
});

test('false-success fixture displays identical status but initiates no download', async () => {
  const click = await clickExport('/fixtures/false-export');
  assert.equal(click.error, undefined);
  assert.equal(click.status, 'Export ready: reports.csv');
  assert.deepEqual(click.downloads, []);
});

test('intentional invoice regression remains reproducible', async () => {
  const click = await clickExport('/invoices');
  assert.equal(click.status, '');
  assert.match(String(click.error), /exportInvoices/);
  assert.deepEqual(click.downloads, []);
});

test('unknown export path does not return a successful attachment', async () => {
  const response = await fetch(base + '/exports/invoices.csv');
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('content-disposition'), null);
});
