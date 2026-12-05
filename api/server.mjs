import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const probeScript = fileURLToPath(new URL('./check-sql.ps1', import.meta.url));
const page = await readFile(new URL('../docs/index.html', import.meta.url));
const execFileAsync = promisify(execFile);
const allowedOrigin = process.env.PAGES_ORIGIN;

function sendJson(response, status, message) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify({ ok: status === 200, message }));
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return sendJson(response, 405, 'Допустим только запрос GET.');
  }

  if (request.url === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return response.end(page);
  }

  if (request.url !== '/api/health') {
    return sendJson(response, 404, 'Адрес не найден.');
  }

  const origin = request.headers.origin;
  response.setHeader('Vary', 'Origin');
  if (origin && origin !== allowedOrigin) {
    return sendJson(response, 403, 'Источник запроса не разрешён.');
  }
  if (origin) {
    response.setHeader('Access-Control-Allow-Origin', origin);
  }

  if (!process.env.SQL_CONNECTION_STRING?.trim()) {
    return sendJson(response, 503, 'На компьютере с API нужно задать SQL_CONNECTION_STRING.');
  }

  try {
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', probeScript], {
      timeout: 12_000,
      windowsHide: true,
    });
    return sendJson(response, 200, 'SQL Server подключён. Запрос SELECT 1 выполнен.');
  } catch (error) {
    console.error(error.stderr?.trim() || 'Не удалось запустить проверку SQL Server.');
    return sendJson(response, 503, 'SQL Server не ответил. Подробности в терминале API.');
  }
});

server.listen(8787, '127.0.0.1', () => {
  console.log('Локальная проверка доступна по адресу http://127.0.0.1:8787');
});
