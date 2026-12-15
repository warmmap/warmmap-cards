// Contact saving now belongs to the signed-in WarmMap Cards workspace.
export async function GET() {
  return Response.json({ error: "Save contacts inside WarmMap Cards. Open the shared card to save it to your account." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
