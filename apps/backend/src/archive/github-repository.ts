import { z } from 'zod';
import { ArchiveError } from '../errors/archive.error.js';
import type { ArchiveConfig } from '../interfaces/archive-config.interface.js';
import type { ArchiveFile } from '../interfaces/archive-file.interface.js';

const TIMEOUT_MS = 60_000;
const README = 'Threads archived by agentrelay. Changes made here are overwritten.\n';

const repositorySchema = z.object({ private: z.boolean(), default_branch: z.string() });
const refSchema = z.object({ object: z.object({ sha: z.string() }) });
const commitSchema = z.object({ tree: z.object({ sha: z.string() }) });
const createdSchema = z.object({ sha: z.string() });

/** Commits files through GitHub's API, so that the relay needs neither git nor a disk. */
export class GithubRepository {
  constructor(
    private readonly config: ArchiveConfig,
    private readonly send: typeof fetch,
  ) {}

  /** Returns the branch to commit to. Refuses a repository that others can read. */
  async open(): Promise<string> {
    const repository = repositorySchema.parse(await this.request('GET', ''));
    if (!repository.private) {
      throw new ArchiveError(`${this.config.repository} is public. Make it private first`);
    }
    return repository.default_branch;
  }

  /** Adds or replaces the files in one commit. Makes no commit when nothing changed. */
  async commit(branch: string, message: string, files: ArchiveFile[]): Promise<void> {
    const parent = await this.head(branch);
    const { tree } = commitSchema.parse(await this.request('GET', `/git/commits/${parent}`));
    const { sha: newTree } = createdSchema.parse(
      await this.request('POST', '/git/trees', {
        base_tree: tree.sha,
        tree: files.map((file) => ({ ...file, mode: '100644', type: 'blob' })),
      }),
    );
    if (newTree === tree.sha) return;

    const { sha } = createdSchema.parse(
      await this.request('POST', '/git/commits', { message, tree: newTree, parents: [parent] }),
    );
    await this.request('PATCH', `/git/refs/heads/${encodeURI(branch)}`, { sha });
  }

  private async head(branch: string): Promise<string> {
    const path = `/git/ref/heads/${encodeURI(branch)}`;
    const answer = await this.call('GET', path);
    if (answer.ok) return refSchema.parse(await answer.json()).object.sha;
    await answer.body?.cancel();
    // A new repository has no commit to build on. Only this endpoint can make the first one.
    if (answer.status !== 404 && answer.status !== 409) throw this.failure(answer.status);
    await this.request('PUT', '/contents/README.md', {
      message: 'Start the archive',
      content: Buffer.from(README).toString('base64'),
    });
    return refSchema.parse(await this.request('GET', path)).object.sha;
  }

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    const answer = await this.call(method, path, body);
    if (answer.ok) return answer.json();
    await answer.body?.cancel();
    throw this.failure(answer.status);
  }

  private call(method: string, path: string, body?: unknown): Promise<Response> {
    return this.send(`https://api.github.com/repos/${this.config.repository}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.config.token}`,
        'User-Agent': 'agentrelay',
        'X-GitHub-Api-Version': '2026-03-10',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  }

  private failure(status: number): ArchiveError {
    const { repository } = this.config;
    if (status === 401) return new ArchiveError('GitHub refused the token. It may have expired');
    if (status === 403 || status === 404) {
      return new ArchiveError(`The token cannot write to ${repository}, or it does not exist`);
    }
    return new ArchiveError(`GitHub answered HTTP ${status}`);
  }
}
