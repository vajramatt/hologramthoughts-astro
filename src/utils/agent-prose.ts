import { GROUPS } from '../data/pantheon';
import type { Post } from './posts';

function timeline() {
  return GROUPS.map(group => [
    `## ${group.name}`,
    group.sub,
    ...group.deities.map(d => `### ${d.n} (${d.s})\n\n${d.first}\n\n${d.note}`),
  ].join('\n\n')).join('\n\n');
}

export function agentProse({ filePath, body = '' }: Pick<Post, 'filePath' | 'body'>) {
  if (!filePath?.endsWith('.mdx')) return body.trim();
  return body
    .replace(/^(import|export)\s.*$/gm, '')
    .replace(/<PantheonTimeline\b[^>]*\/>/g, timeline)
    .replace(/<([A-Z][\w.]*)\b[^>]*\/>/gs, '')
    .replace(/<\/?[A-Z][\w.]*\b[^>]*>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
