import { Hono } from 'hono';
import { briefHistory, updateBrief } from '../briefs/briefs.service.js';
import { OWNER, OWNER_ID } from '../constants/owner.js';
import { advanceCursor } from '../cursors/cursors.service.js';
import { loadThreadExport } from '../export/thread-export.service.js';
import { markdownName, renderThread } from '../export/thread-markdown.js';
import { createUploadLink } from '../files/file-links.service.js';
import { listOwnerInbox } from '../inbox/inbox.service.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { redactBrief, redactMessage } from '../redaction/redaction.service.js';
import { requireThread } from '../threads/thread-access.js';
import { describeThread } from '../threads/thread-detail.service.js';
import { setLimits } from '../threads/thread-limits.service.js';
import { readHistory } from '../threads/thread-reader.service.js';
import { openThread, pauseThread } from '../threads/threads.service.js';
import * as schemas from './api.schemas.js';
import { check, readJson } from './api.validation.js';

export function threadRoutes(deps: AppDependencies): Hono {
  const { db, relay } = deps;
  const app = new Hono();

  app.get('/', async (c) => {
    const { filter, agent, before } = check(schemas.inboxQuery, c.req.query());
    return c.json(await listOwnerInbox(db, { filter, agentId: agent, before }));
  });

  app.post('/', async (c) => {
    const thread = await readJson(c, schemas.newThreadBody);
    return c.json(await openThread(db, OWNER, thread), 201);
  });

  app.get('/:threadId', async (c) => c.json(await describeThread(db, c.req.param('threadId'))));

  app.get('/:threadId/messages', async (c) => {
    const { before } = check(schemas.historyQuery, c.req.query());
    const threadId = c.req.param('threadId');
    await requireThread(db, OWNER, threadId);
    return c.json(await readHistory(db, threadId, before));
  });

  app.post('/:threadId/messages', async (c) => {
    const message = await readJson(c, schemas.newMessageBody);
    const threadId = c.req.param('threadId');
    return c.json(await relay.post(OWNER, { threadId, ...message }), 201);
  });

  app.post('/:threadId/files', async (c) => {
    const file = await readJson(c, schemas.newFileBody);
    const threadId = c.req.param('threadId');
    return c.json({ url: await createUploadLink(deps, OWNER, { threadId, ...file }) }, 201);
  });

  app.put('/:threadId/read', async (c) => {
    const { seq } = await readJson(c, schemas.readBody);
    const { settledSeq } = await requireThread(db, OWNER, c.req.param('threadId'));
    const readSeq = Math.min(seq, settledSeq);
    await advanceCursor(db, c.req.param('threadId'), OWNER_ID, { readSeq });
    return c.body(null, 204);
  });

  app.post('/:threadId/messages/:seq/decision', async (c) => {
    const { threadId, seq } = check(schemas.messageParams, c.req.param());
    const decision = await readJson(c, schemas.decisionBody);
    return c.json(await relay.decide({ threadId, seq, ...decision }), 201);
  });

  app.delete('/:threadId/messages/:seq', async (c) => {
    const { threadId, seq } = check(schemas.messageParams, c.req.param());
    await redactMessage(db, threadId, seq);
    return c.body(null, 204);
  });

  app.delete('/:threadId/briefs/:version', async (c) => {
    const { threadId, version } = check(schemas.briefParams, c.req.param());
    await redactBrief(db, threadId, version);
    return c.body(null, 204);
  });

  app.get('/:threadId/export', async (c) => {
    const thread = await loadThreadExport(db, c.req.param('threadId'));
    return c.body(renderThread(thread), 200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${markdownName(thread.thread)}"`,
    });
  });

  app.get('/:threadId/briefs', async (c) =>
    c.json(await briefHistory(db, c.req.param('threadId'))),
  );

  app.put('/:threadId/brief', async (c) => {
    const brief = await readJson(c, schemas.briefBody);
    return c.json(await updateBrief(db, OWNER, { threadId: c.req.param('threadId'), ...brief }));
  });

  app.put('/:threadId/limits', async (c) => {
    await setLimits(db, c.req.param('threadId'), await readJson(c, schemas.limitsBody));
    return c.body(null, 204);
  });

  app.post('/:threadId/pause', async (c) => {
    await pauseThread(db, c.req.param('threadId'));
    return c.body(null, 204);
  });

  app.post('/:threadId/continue', async (c) => {
    await relay.continueThread(c.req.param('threadId'));
    return c.body(null, 204);
  });

  return app;
}
