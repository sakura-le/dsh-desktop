import { createServer } from 'node:net';

/**
 * Returns true when `host:port` is already accepting connections. Used to
 * detect a port conflict before spawning DSH.
 */
export function isPortInUse(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(true));
    server.once('listening', () => {
      server.close(() => resolve(false));
    });
    server.listen(port, host);
  });
}
