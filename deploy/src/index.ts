import { Container } from '@cloudflare/containers';

export { ContainerProxy } from '@cloudflare/containers';

const KEYS_HOST = 'keys.internal';
const INSTANCE = 'main';

interface Env {
  ASSETS: Fetcher;
  KEYS: DurableObjectNamespace<KeysContainer>;
  MARKING: DurableObjectNamespace<MarkingContainer>;
}

function keysInstance(env: Env): DurableObjectStub<KeysContainer> {
  return env.KEYS.get(env.KEYS.idFromName(INSTANCE));
}

function markingInstance(env: Env): DurableObjectStub<MarkingContainer> {
  return env.MARKING.get(env.MARKING.idFromName(INSTANCE));
}

export class KeysContainer extends Container<Env> {
  defaultPort = 8093;
  sleepAfter = '15m';
  enableInternet = false;
}

export class MarkingContainer extends Container<Env> {
  defaultPort = 8094;
  sleepAfter = '15m';
  enableInternet = false;
  envVars = { KEYS_BASE_URL: `http://${KEYS_HOST}` };
}

// Assigned after the class so the library's static setter registers it.
// A `static outboundByHost = ...` class field would shadow the setter instead.
MarkingContainer.outboundByHost = {
  [KEYS_HOST]: (request: Request, env: Env) => keysInstance(env).fetch(request),
};

function withoutApiPrefix(request: Request): Request {
  const url = new URL(request.url);
  url.pathname = url.pathname.replace(/^\/api/, '');
  return new Request(url, request);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/keys' || pathname.startsWith('/api/keys/')) {
      return keysInstance(env).fetch(withoutApiPrefix(request));
    }
    if (pathname === '/api/markings' || pathname.startsWith('/api/markings/')) {
      return markingInstance(env).fetch(withoutApiPrefix(request));
    }
    if (pathname.startsWith('/api/')) {
      return new Response('Not found', { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
