import { connect, type Socket } from 'node:net';
import { request } from 'node:http';

/**
 * Returns true when a TCP connection to `host:port` can be established.
 * This is the most version-robust readiness signal for the DSH web server:
 * the server binds and listens before any HTTP route is fully registered.
 */
export function tcpProbe(host: string, port: number, timeoutMs = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket: Socket = connect({ host, port, timeout: timeoutMs });
    let done = false;
    const finish = (ok: boolean): void => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(ok);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

/**
 * Optional deeper probe: returns true when the server answers any HTTP
 * response with a status < 500 (a 404 still means "server is up").
 */
export function httpProbe(url: string, timeoutMs = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const req = request(url, { method: 'GET', timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(typeof res.statusCode === 'number' && res.statusCode < 500);
    });
    req.once('error', () => resolve(false));
    req.once('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}
