// Tiny app with export fixtures. Listens on $PORT (default 3000). No dependencies.
const http = require('node:http');
const port = Number(process.env.PORT || 3000);

const page = (title, script) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font:16px system-ui;margin:40px}button{font:inherit;padding:8px 16px}#status{color:#0a7}</style>
</head><body>
<nav><a href="/reports">Reports</a> · <a href="/invoices">Invoices</a></nav>
<h1>${title}</h1>
<button id="export">Export</button>
<p id="status" role="status"></p>
<script>${script}</script>
</body></html>`;

const REPORTS_CSV = 'report_id,total_cents\r\nR-1001,12500\r\nR-1002,4200\r\n';

const REPORTS_SCRIPT = `document.getElementById('export').onclick = () => {
  const link = document.createElement('a');
  link.href = '/exports/reports.csv';
  link.download = 'reports.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  document.getElementById('status').textContent = 'Export ready: reports.csv';
};`;

// Deliberately deceptive fixture: the same status text, but no download.
const FALSE_EXPORT_SCRIPT = `document.getElementById('export').onclick = () => {
  document.getElementById('status').textContent = 'Export ready: reports.csv';
};`;

// BUG: exportInvoices is never defined, so the button throws and nothing shows.
const INVOICES_SCRIPT = `document.getElementById('export').onclick = () => exportInvoices();`;

const routes = {
  '/reports': page('Reports', REPORTS_SCRIPT),
  '/invoices': page('Invoices', INVOICES_SCRIPT),
  '/fixtures/false-export': page('Reports', FALSE_EXPORT_SCRIPT),
};

http
  .createServer((req, res) => {
    const p = new URL(req.url, 'http://localhost').pathname;
    if (p === '/exports/reports.csv' && req.method === 'GET') {
      res.writeHead(200, {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="reports.csv"',
        'cache-control': 'no-store',
      });
      return res.end(REPORTS_CSV);
    }
    const html = routes[p === '/' ? '/reports' : p];
    if (!html) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      return res.end('not found');
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  })
  .listen(port, () => console.log(`demo app on http://127.0.0.1:${port}`));
