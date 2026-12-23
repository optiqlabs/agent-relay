import { ApprovalStatus, DeliveryStatus } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { claimOf } from '../claims/claims.service.js';
import { deliveries, fileLinks, messages, reservations, threads } from '../database/collections.js';

/** Ends everything that an agent without a key would otherwise hold until it expires. */
export async function endWork(db: Db, agentId: string): Promise<void> {
  const claim = claimOf(agentId);
  await Promise.all([
    fileLinks(db).deleteMany({ ownerId: agentId }),
    reservations(db).deleteMany({ agentId }),
    deliveries(db).updateMany(
      { agentId, status: { $in: [DeliveryStatus.Outstanding, DeliveryStatus.Flagged] } },
      { $set: { status: DeliveryStatus.Closed } },
    ),
    threads(db).updateMany({ [claim]: { $exists: true } }, { $unset: { [claim]: '' } }),
  ]);
}

/** Takes an agent out of its threads. Its messages stay, and nobody can write to it any more. */
export async function leaveThreads(db: Db, agentId: string): Promise<void> {
  await threads(db).updateMany({ memberIds: agentId }, { $pull: { memberIds: agentId } });
  await messages(db).updateMany(
    { senderId: agentId, approval: ApprovalStatus.Pending },
    { $set: { approval: ApprovalStatus.Declined } },
  );
}
