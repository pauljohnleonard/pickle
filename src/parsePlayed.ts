import fs from 'node:fs';
import { halifaxConfig } from './config.js';
import { parsePlayedLine } from './parsePlayedLine.js';
import type { SessionRecord } from './types.js';

export function loadPlayedSessions(filePath: string): SessionRecord[] {
  const text = fs.readFileSync(filePath, 'utf-8');
  const sessions: SessionRecord[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\uFEFF/g, '').trim();
    if (!line || line.startsWith('#')) continue;
    sessions.push(parsePlayedLine(line));
  }

  return sessions.sort((a, b) => a.date.localeCompare(b.date));
}

export function resolvePlayedPath(): string {
  const path = halifaxConfig.playedFile;
  if (!fs.existsSync(path)) {
    throw new Error(
      `Missing ${path} — \`wed 25 nov\` or \`wells 2 dec 8\` per line`
    );
  }
  const stat = fs.statSync(path);
  if (stat.size === 0) {
    throw new Error(`${path} is empty — add your session dates`);
  }
  return path;
}

export { parsePlayedLine } from './parsePlayedLine.js';