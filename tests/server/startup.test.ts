import http from 'node:http';
import { EventEmitter } from 'node:events';
import { expect, it, vi } from 'vitest';
import { exec } from 'node:child_process';

vi.mock('node:child_process', async importOriginal => ({
  ...await importOriginal<typeof import('node:child_process')>(), exec: vi.fn()
}));

it('opens only the bound URL after successive ports are occupied', async () => {
  const events = new EventEmitter();
  const listen = vi.fn((port: number, _host: string, onListen?: () => void) => {
    if (onListen) events.once('listening', onListen);
    queueMicrotask(() => {
      if (port < 4175) events.emit('error', Object.assign(new Error(), {code:'EADDRINUSE'}));
      else events.emit('listening');
    });
  });
  const server = Object.assign(events, { listen, address: () => ({port:4175}) });
  vi.spyOn(http, 'createServer').mockReturnValue(server as unknown as http.Server);
  vi.stubEnv('PORT', '4173');
  vi.stubEnv('GED_NO_BROWSER', '0');
  const ready = new Promise<void>(resolve => events.once('listening', resolve));
  try {
    await import('../../src/server/index.js');
    await ready;
    expect(listen.mock.calls.map(args => args[0])).toEqual([4173, 4174, 4175]);
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec).toHaveBeenCalledWith('cmd /c start http://127.0.0.1:4175/');
  } finally {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  }
});
