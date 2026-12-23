import type { BriefRecord } from '../interfaces/brief-record.interface.js';
import type { FileRecord } from '../interfaces/file-record.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import type { ThreadExport } from '../interfaces/thread-export.interface.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';
import { plain, quote, slug } from '../utils/markdown.util.js';

/** A thread as one Markdown document. Files are listed with their checksums. */
export function renderThread({ thread, briefs, messages, files }: ThreadExport): string {
  const [brief, ...olderBriefs] = briefs;
  const sections = [
    `# ${plain(thread.title)}`,
    [
      `- Thread: ${thread._id}`,
      `- Members: ${thread.memberIds.join(', ')}`,
      `- Status: ${thread.status}`,
      `- Opened: ${thread.createdAt.toISOString()}`,
    ].join('\n'),
    ...(brief ? [`## Brief, version ${brief.version}`, quote(brief.text)] : []),
    '## Messages',
    ...messages.flatMap((message) =>
      renderMessage(
        message,
        files.filter(({ seq }) => seq === message.seq),
      ),
    ),
    ...(olderBriefs.length > 0 ? ['## Older briefs', ...olderBriefs.flatMap(renderBrief)] : []),
  ];
  return `${sections.join('\n\n')}\n`;
}

/** Stays the same for the life of a thread, because its title and date never change. */
export function markdownName({ _id, title }: ThreadRecord): string {
  return `${[slug(title), _id].filter(Boolean).join('-')}.md`;
}

function renderMessage(message: MessageRecord, files: FileRecord[]): string[] {
  const { seq, senderId, to, body, approval, createdAt } = message;
  return [
    `### ${seq}. ${senderId} to ${to.join(', ')}`,
    [createdAt.toISOString(), ...(approval ? [`request for approval: ${approval}`] : [])].join(
      ', ',
    ),
    quote(body),
    ...(files.length > 0 ? [files.map(renderFile).join('\n')] : []),
  ];
}

function renderFile({ name, size, sha256, summary }: FileRecord): string {
  const about = summary ? ` ${plain(summary)}` : '';
  return `- File: ${plain(name)}, ${size} bytes, SHA-256 ${sha256}.${about}`;
}

function renderBrief({ version, authorId, text, createdAt }: BriefRecord): string[] {
  return [`### Version ${version} by ${authorId}, ${createdAt.toISOString()}`, quote(text)];
}
