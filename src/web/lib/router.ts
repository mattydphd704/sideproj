// Minimal client-side router (no extra package). Routes are listed in UI_INTERACTION_MAPS §1.0.
// Normally it uses the browser address bar. The clickable prototype switches it to an
// in-memory path, because the prototype runs inside another page (see src/prototype).
import { useEffect, useState } from "react";

export type Route =
  | { name: "home"; prefillCode?: string }
  | { name: "join"; code: string; mode: "join" | "recover" }
  | { name: "new" }
  | { name: "group"; groupId: string; tab: GroupTab; sheet: GroupSheet | null; itemId: string | null };

/** Inside a group (Sections 2–4, UI_TASK_MAP §5): three tabs, and sheets opened over them. */
export type GroupTab = "list" | "everyone" | "claims";
export type GroupSheet = "add" | "edit" | "item" | "invite" | "people" | "add-people" | "share" | "set-pin";
const TABS: GroupTab[] = ["list", "everyone", "claims"];
const SHEETS: GroupSheet[] = ["add", "edit", "item", "invite", "people", "add-people", "share", "set-pin"];

let memoryPath: string | null = null;
const EVENT = "gl:navigate";

/** Prototype only: keep the current path in memory instead of the address bar. */
export function startMemoryRouting(startPath: string) {
  memoryPath = startPath;
  window.dispatchEvent(new Event(EVENT));
}

/** Current path including any query string, e.g. "/?add=1". */
export const currentPath = () => memoryPath ?? location.pathname + location.search;

export function query(path = currentPath()) {
  return new URLSearchParams(path.split("?")[1] ?? "");
}

export function parse(fullPath: string): Route {
  const path = fullPath.split("?")[0]!;
  const j = path.match(/^\/j\/([^/]+)\/?$/);
  if (j) return { name: "join", code: decodeURIComponent(j[1]!), mode: "join" };
  const r = path.match(/^\/j\/([^/]+)\/back\/?$/);
  if (r) return { name: "join", code: decodeURIComponent(r[1]!), mode: "recover" };
  const g = path.match(/^\/g\/([^/]+)(?:\/(list|everyone|claims))?\/?$/);
  if (g) {
    const q = query(fullPath);
    const sheet = q.get("sheet") as GroupSheet | null;
    return {
      name: "group", groupId: decodeURIComponent(g[1]!), tab: (g[2] as GroupTab | undefined) ?? "list",
      sheet: sheet && SHEETS.includes(sheet) ? sheet : null, itemId: q.get("item"),
    };
  }
  if (path === "/new") return { name: "new" };
  return { name: "home" };
}

export function navigate(path: string, replace = false) {
  if (memoryPath !== null) memoryPath = path;
  else if (replace) history.replaceState(null, "", path);
  else history.pushState(null, "", path);
  window.dispatchEvent(new Event(EVENT));
}

export function usePath() {
  const [path, setPath] = useState(currentPath());
  useEffect(() => {
    const on = () => setPath(currentPath());
    window.addEventListener("popstate", on);
    window.addEventListener(EVENT, on);
    return () => { window.removeEventListener("popstate", on); window.removeEventListener(EVENT, on); };
  }, []);
  return path;
}

// G21: remember the last group used on this browser (a convenience; safe to lose).
export const lastGroup = {
  get: () => { try { return localStorage.getItem("lastGroup"); } catch { return null; } },
  set: (id: string) => { try { localStorage.setItem("lastGroup", id); } catch {} },
  clear: () => { try { localStorage.removeItem("lastGroup"); } catch {} },
};

/** Address of a group tab, optionally with a sheet open over it. */
export function groupPath(groupId: string, tab: GroupTab, sheet?: GroupSheet, itemId?: string) {
  const q = new URLSearchParams();
  if (sheet) q.set("sheet", sheet);
  if (itemId) q.set("item", itemId);
  const qs = q.toString();
  return `/g/${encodeURIComponent(groupId)}${tab === "list" ? "" : `/${tab}`}${qs ? `?${qs}` : ""}`;
}

/** A name for the screen on view, for review comments: e.g. "home", "list", "list-add", "everyone-item". */
export function screenKey(path = currentPath()): string {
  const r = parse(path);
  if (r.name !== "group") return r.name;
  return r.sheet ? `${r.tab}-${r.sheet}` : r.tab;
}
export const isGroupTab = (x: string): x is GroupTab => (TABS as string[]).includes(x);
