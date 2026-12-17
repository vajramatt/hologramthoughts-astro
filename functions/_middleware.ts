interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

type PagesFunction = (context: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}) => Promise<Response>;

function prefersMarkdown(accept: string) {
  let html = 0, markdown = 0;
  for (const range of accept.toLowerCase().split(',')) {
    const [type, ...params] = range.split(';').map(part => part.trim());
    const q = Number(params.find(param => param.startsWith('q='))?.slice(2) ?? 1);
    if (type === 'text/markdown') markdown = Math.max(markdown, q);
    if (type === 'text/html') html = Math.max(html, q);
  }
  return markdown > 0 && markdown >= html;
}

export const onRequest: PagesFunction = async ({ request, env, next }) => {
  const url = new URL(request.url);
  const post = url.pathname.match(/^\/blog\/([A-Za-z0-9._~-]+)\/?$/);
  const direct = url.pathname === '/agent-index.md' || /^\/blog\/[A-Za-z0-9._~-]+\/index\.md$/.test(url.pathname);
  if ((!post && !direct) || !['GET', 'HEAD'].includes(request.method)) return next();

  let markdown: Response | undefined;
  if (post && (url.searchParams.get('format') === 'md' || prefersMarkdown(request.headers.get('Accept') ?? ''))) {
    const asset = new URL(`/blog/${post[1]}/index.md`, url);
    try {
      const result = await env.ASSETS.fetch(new Request(asset));
      if (result.ok && !result.headers.get('Content-Type')?.includes('text/html')) markdown = result;
    } catch {
      // Keep the HTML page available if the Markdown asset is missing.
    }
  }
  const response = markdown ?? await next();
  const headers = new Headers(response.headers);
  if (post) headers.append('Vary', 'Accept');
  let body: BodyInit | null = response.body;
  if ((direct || markdown) && response.status === 200) {
    headers.set('Content-Type', 'text/markdown; charset=utf-8');
    headers.set('Content-Signal', 'ai-input=yes, search=yes');
    headers.set('Cache-Control', 'public, max-age=3600');
    if (request.method === 'GET') {
      body = await response.text();
      headers.set('x-markdown-tokens', String(Math.ceil(body.length / 4)));
    }
  }
  return new Response(request.method === 'HEAD' ? null : body, { status: response.status, headers });
};
