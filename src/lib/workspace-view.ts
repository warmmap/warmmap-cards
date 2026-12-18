export const workspaceViews = ["overview", "edit", "share", "guide", "contacts", "events"] as const;
export type WorkspaceView = typeof workspaceViews[number];

export function workspaceView(search: string): WorkspaceView {
  const value = new URLSearchParams(search).get("view");
  return workspaceViews.find(view => view === value) ?? "overview";
}
