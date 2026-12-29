import { expect, test } from 'vitest';
import { onRequest } from '../functions/_middleware';
import routes from '../public/_routes.json';

function read(path: string, accept = '*/*', method = 'GET', missing = false) {
  return onRequest({
    request: new Request('https://hologramthoughts.com/blog/test/' + path, { headers: { accept }, method }),
    env: { ASSETS: { fetch: async request => new Response(new URL(request.url).pathname, { status: missing ? 404 : 200 }) } },
    next: async () => new Response(path === 'index.md' ? '# Test' : '<article>'),
  });
}

test('HTML and Markdown vary by Accept, with explicit format override', async () => {
  for (const accept of ['*/*', 'text/markdown;q=0', 'text/html, text/markdown;q=0.5']) {
    const html = await read('', accept);
    expect(await html.text()).toBe('<article>');
    expect(html.headers.get('vary')).toContain('Accept');
  }
  for (const md of [await read('', 'text/markdown'), await read('?format=md')]) {
    expect(md.headers.get('vary')).toContain('Accept');
    expect(md.headers.get('content-type')).toContain('text/markdown');
    expect(await md.text()).toBe('/blog/test/index.md');
  }
  expect(await (await read('', 'text/markdown', 'GET', true)).text()).toBe('<article>');
});

test('direct Markdown gets correct media type and HEAD returns no body', async () => {
  expect((await read('index.md')).headers.get('content-type')).toContain('text/markdown');
  expect((await read('', 'text/markdown', 'HEAD')).body).toBeNull();
});

test('unrelated paths and non-read methods pass through untouched', async () => {
  const passthrough = new Response('next');
  const call = (path: string, method = 'GET') => onRequest({
    request: new Request('https://hologramthoughts.com' + path, { headers: { accept: 'text/markdown' }, method }),
    env: { ASSETS: { fetch: async () => { throw new Error('unexpected asset fetch'); } } },
    next: async () => passthrough,
  });
  expect(await call('/themes/?format=md')).toBe(passthrough);
  expect(await call('/blog/test/', 'POST')).toBe(passthrough);
});

test('_routes.json invokes the Function for every path it handles, and not for assets', () => {
  const invoked = (path: string) => routes.include.some(rule =>
    rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : path === rule);
  for (const path of ['/blog/test', '/blog/test/', '/blog/test/index.md', '/agent-index.md']) expect(invoked(path)).toBe(true);
  for (const path of ['/', '/_astro/page.css', '/themes/', '/og-image.png']) expect(invoked(path)).toBe(false);
});

test('timeline entries survive MDX conversion without changing plain Markdown', async () => {
  const { agentProse } = await import('../src/utils/agent-prose');
  const body = 'import Timeline from "chart";\n\n<PantheonTimeline client:visible />';
  expect(agentProse({ filePath: 'example.md', body })).toBe(body);
  const text = agentProse({ filePath: 'example.mdx', body });
  expect(text).toContain('### Indra');
  expect(text).toContain('Rigveda');
  expect(text).not.toContain('import Timeline');
});
