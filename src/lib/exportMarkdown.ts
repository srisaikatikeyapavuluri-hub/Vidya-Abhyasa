import { COPY, WORKING_TITLE } from '../data/catalog';
import type { ReflectionEntry } from '../types';
import { formatEntryDate } from './validation';

function cleanBlock(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : '_Not added._';
}

export function buildReflectionsMarkdown(entries: ReflectionEntry[]): string {
  const exportedOn = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const lines: string[] = [
    `# ${WORKING_TITLE} — Saved Reflections`,
    '',
    `Exported on: ${exportedOn}`,
    `Total saved entries: ${entries.length}`,
    '',
    '---',
    '',
  ];

  if (entries.length === 0) {
    lines.push('No saved drafts or reflections yet.', '');
    return lines.join('\n');
  }

  entries.forEach((entry, index) => {
    const statusLabel = entry.status === 'completed' ? 'Completed' : 'Draft';
    lines.push(
      `## ${index + 1}. ${entry.activityTitleSnapshot}`,
      '',
      `- **Path:** ${entry.pathTitleSnapshot}`,
      `- **Status:** ${statusLabel}`,
      `- **Saved:** ${formatEntryDate(entry.createdAt)}`,
      `- **Last updated:** ${formatEntryDate(entry.updatedAt)}`,
      '',
      `### ${COPY.reflection.whatITriedLabel}`,
      cleanBlock(entry.whatITried),
      '',
      `### ${COPY.reflection.whatFeltLabel}`,
      cleanBlock(entry.whatFeltClearOrTricky),
      '',
      `### ${COPY.reflection.nextLabel}`,
      cleanBlock(entry.nextCuriosity),
      '',
      '---',
      '',
    );
  });

  return lines.join('\n');
}

export function downloadReflectionsMarkdown(entries: ReflectionEntry[]): void {
  const content = buildReflectionsMarkdown(entries);
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `exploration-notes-reflections-${dateStamp}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
