import { ActivityEvent, ErrorCode, type Reservation } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import {
  DEFAULT_RESERVATION_MINUTES,
  MAX_PATH_LENGTH,
  MAX_RESERVATION_MINUTES,
  MAX_RESERVED_PATHS,
  MAX_TITLE_LENGTH,
} from '../constants/limits.js';
import { reservations } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import type { AgentActor } from '../interfaces/actor.interface.js';
import type { ReservationRequest } from '../interfaces/reservation-request.interface.js';
import { newId } from '../utils/id.util.js';
import { normalisePath, pathsOverlap } from '../utils/path.util.js';
import { requireText } from '../utils/validation.util.js';

/** Reserves every path, or none if another agent holds one. Repeating it extends the time. */
export async function reservePaths(
  db: Db,
  { id: agentId }: AgentActor,
  { minutes = DEFAULT_RESERVATION_MINUTES, ...request }: ReservationRequest,
): Promise<{ until: Date }> {
  const project = readProject(request.project);
  const paths = readPaths(request.paths);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_RESERVATION_MINUTES) {
    throw new RelayError(
      ErrorCode.Invalid,
      `minutes must be between 1 and ${MAX_RESERVATION_MINUTES}`,
    );
  }

  await requireFree(db, project, paths, agentId);
  const until = new Date(Date.now() + minutes * 60_000);
  // Expired records would otherwise look like reservations the agent still held.
  await reservations(db).deleteMany({ project, agentId, until: { $lte: new Date() } });
  const { upsertedIds } = await reservations(db).bulkWrite(
    paths.map((path) => ({
      updateOne: {
        filter: { project, path, agentId },
        update: { $set: { until }, $setOnInsert: { _id: newId('res') } },
        upsert: true,
      },
    })),
  );

  // Two agents may have passed the first check together. Then the second check refuses both,
  // and each keeps only what it held before.
  try {
    await requireFree(db, project, paths, agentId);
  } catch (error) {
    await reservations(db).deleteMany({ _id: { $in: Object.values(upsertedIds) as string[] } });
    throw error;
  }
  return { until };
}

/** Returns how many reservations ended. Without paths it ends all of the agent's in the project. */
export async function releasePaths(
  db: Db,
  { id: agentId }: AgentActor,
  project: string,
  paths?: string[],
): Promise<number> {
  const result = await reservations(db).deleteMany({
    project: readProject(project),
    agentId,
    ...(paths && { path: { $in: readPaths(paths) } }),
  });
  return result.deletedCount;
}

export async function listReservations(db: Db): Promise<Reservation[]> {
  const found = await reservations(db)
    .find({ until: { $gt: new Date() } })
    .sort({ project: 1, path: 1 })
    .toArray();
  return found.map(({ _id, ...reservation }) => ({ id: _id, ...reservation }));
}

/** The owner ends a reservation, for example of an agent that stopped halfway. */
export async function endReservation(db: Db, id: string): Promise<void> {
  const found = await reservations(db).findOneAndDelete({ _id: id });
  if (!found) throw new RelayError(ErrorCode.NotFound, 'This reservation has ended');
  const { agentId, project, path } = found;
  await recordActivity(db, ActivityEvent.ReservationReleased, `${agentId}, ${project}: ${path}`);
}

async function requireFree(
  db: Db,
  project: string,
  paths: string[],
  agentId: string,
): Promise<void> {
  const others = await reservations(db)
    .find({ project, agentId: { $ne: agentId }, until: { $gt: new Date() } })
    .toArray();
  const taken = others.filter((other) => paths.some((path) => pathsOverlap(path, other.path)));
  if (taken.length === 0) return;
  const holders = taken.map(
    (other) => `${other.path} by ${other.agentId} until ${other.until.toISOString()}`,
  );
  throw new RelayError(
    ErrorCode.Claimed,
    `Nothing was reserved. Already held: ${holders.join('; ')}`,
  );
}

function readProject(project: string): string {
  requireText('project', project, MAX_TITLE_LENGTH);
  return project.trim().toLowerCase();
}

function readPaths(paths: string[]): string[] {
  if (paths.length === 0 || paths.length > MAX_RESERVED_PATHS) {
    throw new RelayError(ErrorCode.Invalid, `Give 1 to ${MAX_RESERVED_PATHS} paths`);
  }
  const read = paths.map((path) => {
    requireText('path', path, MAX_PATH_LENGTH);
    const normal = normalisePath(path);
    if (normal === null) {
      throw new RelayError(
        ErrorCode.Invalid,
        `"${path}" is not a file or folder in the project. A folder covers everything in it`,
      );
    }
    return normal;
  });
  return [...new Set(read)];
}
