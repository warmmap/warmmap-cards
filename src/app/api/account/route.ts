import { z } from "zod";
import { googleAuth } from "@/auth";
import { apiFailure, ApiError, checkOrigin, readJson } from "@/lib/api";
import { workspaceIdFor } from "@/models/account-binding";
import { acceptTransfer, cancelTransfer, createTransfer, deleteWorkspace } from "@/models/account";

const accountAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("transfer"), email: z.email().max(254) }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("accept"), code: z.string().trim().regex(/^[a-zA-Z0-9_-]{32}$/) }),
  z.object({ action: z.literal("delete"), confirm: z.literal("DELETE") }),
]);

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const session = await googleAuth();
    if (!session?.user?.id) throw new ApiError("Sign in with Google.", 401);
    const parsed = accountAction.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Check the email, transfer code, or deletion confirmation.");
    const subject = session.user.id;
    const input = parsed.data;
    if (input.action === "accept") {
      await acceptTransfer(subject, session.verifiedEmail, input.code);
    } else {
      const workspaceId = await workspaceIdFor(subject);
      if (input.action === "transfer") {
        const email = input.email.toLowerCase();
        if (email === session.user.email?.toLowerCase()) throw new ApiError("Enter a different Google account.");
        return Response.json(await createTransfer(subject, workspaceId, email), { headers: { "Cache-Control": "no-store" } });
      }
      if (input.action === "cancel") await cancelTransfer(workspaceId);
      if (input.action === "delete") await deleteWorkspace(subject, workspaceId);
    }
    return Response.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiFailure(error);
  }
}
