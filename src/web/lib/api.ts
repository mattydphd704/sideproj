// Thin API client. Adds the CSRF header (architecture §6.1) and turns errors into ApiError.
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public retryAfterSec = 0, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: {
        ...(method !== "GET" ? { "x-giftlist-client": "1" } : {}),
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "offline", "offline");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string } & Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? "server_error", data.message ?? "", Number(res.headers.get("retry-after") ?? 0), data);
  }
  return data as T;
}

export type Lookup = { group: { id: string; name: string }; members: { displayName: string; pending: boolean }[] };
export type Me = { groups: { id: string; name: string; member: { id: string; displayName: string } }[] };
export type JoinResult = { group: { id: string; name: string }; member: { id: string; displayName: string }; pinWasReset?: boolean };
export type RequestStatus = { status: "pending" | "approved" | "declined"; groupName: string; code?: string; group?: { id: string; name: string } };

export const api = {
  me: () => request<Me>("GET", "/api/me"),
  lookup: (code: string) => request<Lookup>("POST", "/api/groups/lookup", { code }),
  join: (code: string, displayName: string, pin: string, pinHint?: string) => request<JoinResult>("POST", "/api/join", { code, displayName, pin, pinHint }),
  hint: (code: string, displayName: string) => request<{ hint: string | null }>("POST", "/api/groups/hint", { code, displayName }),
  recover: (code: string, displayName: string, pin: string, pinHint?: string) => request<JoinResult>("POST", "/api/recover", { code, displayName, pin, pinHint }),
  requestGroup: (b: { groupName: string; currency: string; displayName: string; pin: string; pinHint?: string }) =>
    request<{ request: { id: string; status: string; groupName: string; code: string } }>("POST", "/api/group-requests", b),
  currentRequest: () => request<RequestStatus>("GET", "/api/group-requests/current"),
  members: (groupId: string) => request<Members>("GET", `/api/groups/${encodeURIComponent(groupId)}/members`),
};

// My list, Everyone and My claims (UI_INTERACTION_MAPS §3–§6). The server decides what each person may see.
export type ItemBase = { id: string; title: string; mode: "exact" | "choice"; links: string[]; notes: string | null; starred: boolean; createdAt: number; updatedAt: number };
export type MyItem = ItemBase & { visibility: "everyone" | "some"; visibleTo: string[]; nobodyElse: boolean; removedAt: number | null };
export type MyItems = { version: number; items: MyItem[]; removed: MyItem[] };
export type EveryoneItem = ItemBase & { offList: boolean; state: "available" | "mine" | "taken" | "removed"; by?: string };
export type Everyone = { version: number; people: { id: string; displayName: string; items: EveryoneItem[] }[] };
export type ClaimItem = ItemBase & { claimId: string; bought: boolean; offList: boolean; removed: boolean; updated: boolean };
export type MyClaims = {
  version: number;
  people: { id: string; displayName: string; items: ClaimItem[]; count: number; bought: number; reminder: { mine: number; total: number } | null }[];
  notes: { id: string; name: string; title: string }[];
};
export type ItemInput = { title: string; mode: "exact" | "choice"; links: string[]; notes: string; visibility: "everyone" | "some"; visibleTo: string[]; starred: boolean; expectedUpdatedAt?: number };
const g = (id: string) => `/api/groups/${encodeURIComponent(id)}`;
const i = (id: string) => `/api/items/${encodeURIComponent(id)}`;
// prod-push1 additions (UI_INTERACTION_MAPS §7).
export const accountApi = {
  addPeople: (gid: string, names: string[]) => request<{ added: number }>("POST", `${g(gid)}/people`, { names }),
  signOut: (gid: string) => request<{ ok: true }>("POST", `${g(gid)}/sign-out`, {}),
  setPin: (gid: string, pin: string, pinHint?: string) => request<{ ok: true }>("POST", `${g(gid)}/pin`, { pin, pinHint }),
  askReset: (code: string, displayName: string) => request<{ status: "sent" | "already"; fromThisDevice?: boolean }>("POST", "/api/pin-reset-requests", { code, displayName }),
  resetStatus: (code: string, displayName: string) => request<{ status: "none" | "pending" | "approved" | "declined" }>("POST", "/api/pin-reset-requests/status", { code, displayName }),
};
export const listsApi = {
  version: (gid: string) => request<{ version: number }>("GET", `${g(gid)}/version`),
  myItems: (gid: string) => request<MyItems>("GET", `${g(gid)}/my-items`),
  everyone: (gid: string) => request<Everyone>("GET", `${g(gid)}/everyone`),
  myClaims: (gid: string) => request<MyClaims>("GET", `${g(gid)}/my-claims`),
  add: (gid: string, b: ItemInput) => request<{ item: { id: string } }>("POST", `${g(gid)}/items`, b),
  edit: (id: string, b: ItemInput) => request<{ ok: true }>("PATCH", i(id), b),
  star: (id: string, starred: boolean) => request<{ ok: true }>("PATCH", i(id), { starred }),
  remove: (id: string) => request<{ ok: true }>("POST", `${i(id)}/remove`, {}),
  restore: (id: string) => request<{ ok: true }>("POST", `${i(id)}/restore`, {}),
  deleteForever: (id: string) => request<{ ok: true }>("DELETE", i(id)),
  claim: (id: string, acknowledgeFairShare = false) => request<{ ok: true }>("POST", `${i(id)}/claim`, { acknowledgeFairShare }),
  release: (id: string) => request<{ ok: true }>("DELETE", `${i(id)}/claim`),
  setClaim: (claimId: string, b: { bought?: boolean; seenUpdate?: boolean }) => request<{ ok: true }>("PATCH", `/api/claims/${encodeURIComponent(claimId)}`, b),
  offList: (gid: string, b: { recipientId: string; title: string; link?: string; notes?: string }) => request<{ item: { id: string } }>("POST", `${g(gid)}/offlist`, b),
  editOffList: (id: string, b: { title: string; link?: string; notes?: string }) => request<{ item: { id: string } }>("PATCH", `/api/offlist/${id}`, b),
  dismissNote: (id: string) => request<{ ok: true }>("DELETE", `/api/tombstones/${encodeURIComponent(id)}`),
};
export type Members = {
  group: { id: string; name: string; currency: string; code: string; inviteUrl: string }; me: string; iAmCreator: boolean;
  members: { id: string; displayName: string; joined: boolean; me: boolean }[];
};

// Dev comment tool (docs/DEV_REVIEW.md). These endpoints exist only where the tool is switched on.
export type ReviewKind = "change" | "question" | "bug";
export type ReviewScope = "here" | "screen" | "all";
export type ReviewComment = {
  id: string; kind: ReviewKind; scope: ReviewScope; screenKey: string; screen: string; path: string; element: string;
  copyId: string | null; note: string; status: "open" | "done" | "wontfix"; state: "open" | "recheck" | "confirmed";
  resolution: string | null; author: string | null; reopened: number; createdAt: string; updatedAt: string;
};
export type NewReviewComment = {
  kind: ReviewKind; scope: ReviewScope; screenKey: string; screenLabel: string; path: string; element: string;
  copyId: string | null; note: string; viewport: string; appVersion: string;
};
export const reviewApi = {
  config: () => request<{ enabled: boolean; noteMax: number }>("GET", "/api/review/config"),
  list: () => request<{ comments: ReviewComment[] }>("GET", "/api/review/comments"),
  add: (c: NewReviewComment) => request<{ comment: ReviewComment }>("POST", "/api/review/comments", c),
  confirm: (id: string) => request<{ comment: ReviewComment }>("POST", `/api/review/comments/${encodeURIComponent(id)}/confirm`, {}),
  reopen: (id: string, note: string) => request<{ comment: ReviewComment }>("POST", `/api/review/comments/${encodeURIComponent(id)}/reopen`, { note }),
  remove: (id: string) => request<{ deleted: boolean }>("DELETE", `/api/review/comments/${encodeURIComponent(id)}`),
};
