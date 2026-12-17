import { agentProse } from '../../../utils/agent-prose';
import type { APIRoute } from 'astro';
import { publishedPosts, routeSlug, sidecarFor, slugIndex, themeNamesFor, urlOf, type Post } from '../../../utils/posts';

export async function getStaticPaths() {
  const posts = await publishedPosts();
  const index = slugIndex(posts);
  return posts.map(post => ({
    params: { slug: routeSlug(post) },
    props: {
      post,
      related: sidecarFor(post).related.flatMap(({ slug }) => {
        const target = index.get(slug);
        return target ? [urlOf(target)] : [];
      }),
    },
  }));
}

export const GET: APIRoute<{ post: Post; related: string[] }> = ({ props, site }) => {
  const { post, related } = props;
  const { data } = post;
  const absolute = (path: string) => new URL(path, site).href;
  const fields = {
    title: data.title,
    author: 'Matthew Williamson',
    date: data.pubDate.toISOString().slice(0, 10),
    url: absolute(urlOf(post)),
    description: data.description,
    type: data.contentType ?? 'reflection',
    categories: data.categories,
    tags: data.tags,
    series: data.series,
    seriesOrder: data.seriesOrder,
    themes: themeNamesFor(post),
    related: related.map(path => absolute(path + 'index.md')),
  };
  // JSON strings and arrays are YAML-safe even for quotes and multiline titles.
  const metadata = Object.entries(fields)
    .filter(([, value]) => value != null)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n');
  return new Response(`---\n${metadata}\n---\n\n# ${data.title}\n\n${agentProse(post)}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
