import { createServer, type Server } from 'node:http';

import { afterEach, describe, expect, it } from 'vitest';

import { safeFetch } from './fetcher';

// One of the few ports the URL guard lets through.
const PORT = 8080;
let server: Server | undefined;

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

describe('safeFetch', () => {
  it('gives up on a body that arrives drop by drop', async () => {
    server = createServer((_request, response) => {
      response.writeHead(200, { 'content-type': 'text/html' });
      const drip = setInterval(() => response.write('.'), 20);
      response.on('close', () => clearInterval(drip));
    });
    await new Promise<void>((resolve) => server!.listen(PORT, '127.0.0.1', resolve));

    const url = `http://127.0.0.1:${PORT}/`;
    await expect(
      safeFetch(url, { allowPrivateAddresses: true, timeoutMs: 300 }),
    ).rejects.toMatchObject({ type: 'timeout' });
  });
});
