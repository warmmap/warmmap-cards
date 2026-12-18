import { createHash, randomBytes, randomUUID } from "node:crypto";
import { collections } from "@/config/collections";
import { ApiError } from "@/lib/api";
import { database } from "@/lib/mongodb";
import type { AccountBinding } from "./account-binding";

type Transfer = { _id: string; source: string; email: string; codeHash: string; expiresAt: Date };
const hash = (code: string) => createHash("sha256").update(code).digest("hex");

export async function createTransfer(subject: string, workspaceId: string, email: string) {
  const db = await database();
  const transfers = db.collection<Transfer>(collections.accountTransfers);
  await transfers.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await transfers.createIndex({ codeHash: 1 }, { unique: true });
  const code = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 30 * 60_000);
  await transfers.replaceOne({ _id: workspaceId }, { source: subject, email, codeHash: hash(code), expiresAt }, { upsert: true });
  return { code, expiresAt };
}

export async function cancelTransfer(workspaceId: string) {
  await (await database()).collection<Transfer>(collections.accountTransfers).deleteOne({ _id: workspaceId });
}

export async function acceptTransfer(subject: string, email: string | undefined, code: string) {
  if (!email) throw new ApiError("Sign out and sign in again with your invited Google account.", 403);
  const db = await database();
  const transfers = db.collection<Transfer>(collections.accountTransfers);
  const bindings = db.collection<AccountBinding>(collections.accountBindings);
  await db.client.withSession(session => session.withTransaction(async () => {
    const ticket = await transfers.findOne({ codeHash: hash(code), email, expiresAt: { $gt: new Date() } }, { session });
    if (!ticket || ticket.source === subject) throw new ApiError("This transfer code is unavailable for your Google account.", 404);
    const source = await bindings.findOne({ _id: ticket.source }, { session });
    if ((source?.workspaceId ?? ticket.source) !== ticket._id) throw new ApiError("This transfer is no longer valid.", 409);
    const recipient = await bindings.findOne({ _id: subject }, { session });
    const current = recipient?.workspaceId ?? subject;
    // Each Google account has one workspace. Existing data needs its own destination.
    const occupied = [
      [collections.profiles, { _id: current }], [collections.preferences, { _id: current }],
      [collections.contacts, { ownerId: current }], [collections.events, { ownerId: current }],
      [collections.memberships, { userId: current }], [collections.qrPresets, { ownerId: current }],
    ] as const;
    for (const [collection, filter] of occupied) {
      if (await db.collection(collection).findOne(filter as never, { session, projection: { _id: 1 } })) {
        throw new ApiError("Use a Google account with an empty WarmMap workspace to receive this transfer.", 409);
      }
    }
    await bindings.replaceOne({ _id: ticket.source }, { workspaceId: randomUUID() }, { upsert: true, session });
    await bindings.replaceOne({ _id: subject }, { workspaceId: ticket._id }, { upsert: true, session });
    await transfers.deleteOne({ _id: ticket._id }, { session });
  }));
}

export async function deleteWorkspace(subject: string, workspaceId: string) {
  const db = await database();
  await db.client.withSession(session => session.withTransaction(async () => {
    const bindings = db.collection<AccountBinding>(collections.accountBindings);
    const binding = await bindings.findOne({ _id: subject }, { session });
    if ((binding?.workspaceId ?? subject) !== workspaceId) throw new ApiError("This workspace has already changed.", 409);
    const events = db.collection<{ id: string; ownerId: string }>(collections.events);
    const eventIds = await events.find({ ownerId: workspaceId }, { session, projection: { id: 1 } }).map(event => event.id).toArray();
    await db.collection(collections.memberships).deleteMany({ $or: [{ userId: workspaceId }, { eventId: { $in: eventIds } }] }, { session });
    await db.collection<{ _id: string; activeEventId: string }>(collections.preferences).updateMany({ activeEventId: { $in: eventIds } }, { $set: { activeEventId: "" } }, { session });
    await db.collection<{ _id: string }>(collections.preferences).deleteOne({ _id: workspaceId }, { session });
    await db.collection<{ _id: string }>(collections.profiles).deleteOne({ _id: workspaceId }, { session });
    await db.collection(collections.contacts).deleteMany({ ownerId: workspaceId }, { session });
    await events.deleteMany({ ownerId: workspaceId }, { session });
    await db.collection(collections.qrPresets).deleteMany({ ownerId: workspaceId }, { session });
    await db.collection<Transfer>(collections.accountTransfers).deleteOne({ _id: workspaceId }, { session });
    await bindings.replaceOne({ _id: subject }, { workspaceId: randomUUID() }, { upsert: true, session });
  }));
}
