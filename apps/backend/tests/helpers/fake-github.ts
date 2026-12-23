import { createHash } from 'node:crypto';

interface Commit {
  message: string;
  tree: string;
}

/** A GitHub repository that keeps its files in memory, behind the part of the API we use. */
export class FakeGithub {
  isPrivate = true;
  /** When set, every request gets this status. */
  failWith: number | undefined;
  readonly commits: Commit[] = [];
  private readonly trees = new Map<string, Record<string, string>>();

  get files(): Record<string, string> {
    return this.trees.get(this.commits.at(-1)?.tree ?? '') ?? {};
  }

  readonly fetch: typeof fetch = (url, init) =>
    Promise.resolve(
      this.answer(
        `${init?.method} ${(url as string).replace('https://api.github.com/repos/octo/log', '')}`,
        typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {},
      ),
    );

  private answer(call: string, body: Record<string, unknown>): Response {
    if (this.failWith) return new Response('{}', { status: this.failWith });
    const head = String(this.commits.length);
    switch (call) {
      case 'GET ':
        return Response.json({ private: this.isPrivate, default_branch: 'main' });
      case 'GET /git/ref/heads/main':
        if (this.commits.length === 0) return new Response('{}', { status: 409 });
        return Response.json({ object: { sha: head } });
      case 'PUT /contents/README.md': {
        const text = Buffer.from(body.content as string, 'base64').toString();
        this.commits.push({ message: 'start', tree: this.save({ 'README.md': text }) });
        return Response.json({});
      }
      case `GET /git/commits/${head}`:
        return Response.json({ tree: { sha: this.commits.at(-1)?.tree } });
      case 'POST /git/trees': {
        const added = body.tree as { path: string; content: string }[];
        const base = this.trees.get(body.base_tree as string);
        const files = Object.fromEntries(added.map(({ path, content }) => [path, content]));
        return Response.json({ sha: this.save({ ...base, ...files }) });
      }
      case 'POST /git/commits':
        this.commits.push({ message: body.message as string, tree: body.tree as string });
        return Response.json({ sha: String(this.commits.length) });
      case 'PATCH /git/refs/heads/main':
        return Response.json({});
      default:
        return new Response('{}', { status: 500 });
    }
  }

  private save(files: Record<string, string>): string {
    const sha = createHash('sha1').update(JSON.stringify(files)).digest('hex');
    this.trees.set(sha, files);
    return sha;
  }
}
