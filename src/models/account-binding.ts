import { collections } from "@/config/collections";
import { database } from "@/lib/mongodb";

export type AccountBinding = { _id: string; workspaceId: string };

export async function workspaceIdFor(subject: string) {
  const binding = await (await database()).collection<AccountBinding>(collections.accountBindings).findOne({ _id: subject });
  return binding?.workspaceId ?? subject;
}
