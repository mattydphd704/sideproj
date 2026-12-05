// Dev comment tool (docs/DEV_REVIEW.md §3, G40): the prototype's flagging, inside the real app.
// Shown only when the server says it's switched on (dev, never prod). Its wording is a review tool's,
// not the product's, so it isn't in copy.ts.
import * as React from "react";
import { toast } from "sonner";
import { Check, Eye, Globe, MessageSquarePlus, Monitor, Moon, MousePointerClick, RotateCcw, Sun, Trash2, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";
import { reviewApi, type ReviewComment, type ReviewKind, type ReviewScope } from "../lib/api";
import { currentPath, navigate, screenKey } from "../lib/router";
import { identify, screenName } from "./identify";

const KIND_LABEL: Record<ReviewKind, string> = { change: "Change", question: "Question", bug: "Doesn't work" };
const STATE_LABEL = { open: "Open", recheck: "Please re-check", confirmed: "Confirmed" } as const;
const SCREEN_LABEL: Record<string, string> = {
  home: "Home", join: "Join", new: "Start a group", group: "Inside the group",
  list: "My list", "list-add": "Add item", "list-edit": "Edit item", everyone: "Everyone", "everyone-item": "Item details",
  claims: "My claims", "claims-item": "Item details", "list-invite": "Invite", "everyone-invite": "Invite", "claims-invite": "Invite",
  "list-people": "People", "everyone-people": "People", "claims-people": "People",
};
const TOOL = "[data-review-tool]";

type Selected = { element: string; copyId: string | null; screen: string; screenKey: string; path: string };
type Mode = "closed" | "menu" | "picking" | "form" | "review";

const appRoot = () => document.getElementById("root") ?? document.body;
const appVersion = () => (typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "unknown");

export function ReviewTool() {
  const [enabled, setEnabled] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    reviewApi.config().then((c) => alive && setEnabled(c.enabled), () => {});
    return () => { alive = false; };
  }, []);
  React.useEffect(() => {
    if (!enabled) return;
    document.body.classList.add("review-on");
    return () => document.body.classList.remove("review-on");
  }, [enabled]);
  return enabled ? <ReviewPanel /> : null;
}

// Dev comment C5 (TPM, 2026-12-05): testers switch light/dark here. Dev only: it lives in the review tool,
// which never runs on prod. "Device" follows the phone or computer setting (the app's normal behaviour).
type Theme = "device" | "light" | "dark";
const THEME_KEY = "gl-review-theme";
const NEXT: Record<Theme, Theme> = { device: "light", light: "dark", dark: "device" };
function applyTheme(th: Theme) {
  if (th === "device") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = th;
}
function ThemeSwitch() {
  const [theme, setTheme] = React.useState<Theme>(() => {
    try { const v = localStorage.getItem(THEME_KEY); return v === "light" || v === "dark" ? v : "device"; } catch { return "device"; }
  });
  React.useEffect(() => { applyTheme(theme); try { localStorage.setItem(THEME_KEY, theme); } catch {} }, [theme]);
  React.useEffect(() => () => applyTheme("device"), []);
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const label = { device: "Device", light: "Light", dark: "Dark" };
  return (
    <Button variant="outline" className="review-theme fixed bottom-3 z-[60] size-12 rounded-full p-0 shadow-lg"
      onClick={() => setTheme(NEXT[theme])} aria-label={`Theme: ${label[theme]}. Switch to ${label[NEXT[theme]]}`} title={`Theme: ${label[theme]}`}>
      <Icon />
    </Button>
  );
}

function ReviewPanel() {
  const [mode, setMode] = React.useState<Mode>("closed");
  const [selected, setSelected] = React.useState<Selected | null>(null);
  const [comments, setComments] = React.useState<ReviewComment[]>([]);
  const refresh = React.useCallback(() => reviewApi.list().then((r) => setComments(r.comments), () => {}), []);
  React.useEffect(() => {
    void refresh();
    const id = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 60_000);
    return () => clearInterval(id);
  }, [refresh]);
  const recheck = comments.filter((c) => c.state === "recheck").length;

  const where = (): Omit<Selected, "element" | "copyId"> => {
    // A sheet or dialog open over the screen names it; otherwise the screen's own title does.
    const sheet = document.querySelector<HTMLElement>("[data-screen-sheet] h2");
    return { screen: sheet?.innerText.trim() || screenName(appRoot()), screenKey: screenKey(), path: currentPath() };
  };
  const wholeScreen = () => { setSelected({ ...where(), element: "(whole screen)", copyId: null }); setMode("form"); };

  // Picking: the next tap on the app chooses an element instead of using it (as in the prototype).
  React.useEffect(() => {
    if (mode !== "picking") return;
    document.body.classList.add("review-picking");
    let hovered: Element | null = null;
    const inTool = (e: Event) => !!(e.target as Element | null)?.closest?.(TOOL);
    const over = (e: MouseEvent) => {
      if (inTool(e)) return;
      hovered?.classList.remove("review-hover");
      hovered = e.target as Element;
      hovered.classList.add("review-hover");
    };
    const pick = (e: MouseEvent) => {
      if (inTool(e)) return;
      e.preventDefault(); e.stopPropagation();
      const t = e.target as Element;
      document.querySelectorAll(".review-picked").forEach((n) => n.classList.remove("review-picked"));
      t.classList.add("review-picked");
      setSelected({ ...where(), ...identify(t, appRoot()) });
      setMode("form");
    };
    const block = (e: Event) => { if (!inTool(e)) { e.preventDefault(); e.stopPropagation(); } };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMode("menu"); };
    document.addEventListener("mouseover", over, true);
    document.addEventListener("click", pick, true);
    document.addEventListener("pointerdown", block, true);
    document.addEventListener("mousedown", block, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.body.classList.remove("review-picking");
      hovered?.classList.remove("review-hover");
      document.removeEventListener("mouseover", over, true);
      document.removeEventListener("click", pick, true);
      document.removeEventListener("pointerdown", block, true);
      document.removeEventListener("mousedown", block, true);
      document.removeEventListener("keydown", esc);
    };
  }, [mode]);

  const close = () => {
    document.querySelectorAll(".review-picked").forEach((n) => n.classList.remove("review-picked"));
    clearTarget();
    setSelected(null); setMode("closed");
  };
  // "Review changes": the comments waiting for a re-check, one at a time (TPM request, round P3).
  const [queue, setQueue] = React.useState<string[]>([]);
  const startReview = (ids?: string[]) => { setQueue(ids ?? comments.filter((c) => c.state === "recheck").map((c) => c.id)); setMode("review"); };

  return (
    <div data-review-tool="">
      {mode === "picking" && (
        <div role="status" className="review-banner fixed inset-x-0 top-0 z-[60] flex flex-wrap items-center justify-center gap-2 px-3 py-2 text-sm font-medium shadow-md">
          <MousePointerClick className="size-4" aria-hidden />Tap the part you want to comment on
          <Button size="sm" variant="outline" onClick={wholeScreen}>Whole screen</Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("menu")}>Cancel</Button>
        </div>
      )}

      {mode === "closed" && <ThemeSwitch />}
      {mode === "closed" && (
        <Button className="review-fab fixed right-3 bottom-3 z-[60] h-12 rounded-full px-4 shadow-lg" onClick={() => { setMode("menu"); void refresh(); }}
          aria-label={recheck ? `Comments, ${recheck} to re-check` : "Comments"}>
          <MessageSquarePlus />Comment
          {recheck > 0 && <span className="review-count" aria-hidden>{recheck}</span>}
        </Button>
      )}

      {(mode === "menu" || mode === "form") && (
        <section role="dialog" aria-label="Review comments"
          className="review-panel bg-card text-card-foreground fixed inset-x-0 bottom-0 z-[60] mx-auto flex max-h-[80vh] max-w-[440px] flex-col gap-3 overflow-y-auto rounded-t-xl border p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">{mode === "form" ? "New comment" : "Review comments"}</h2>
            <Button size="icon" variant="ghost" onClick={close} aria-label="Close"><X /></Button>
          </div>
          {mode === "form" && selected
            ? <CommentForm selected={selected} onCancel={() => { setSelected(null); setMode("menu"); }}
                onSent={() => { setSelected(null); setMode("menu"); void refresh(); }} />
            : (
              <>
                <p className="text-muted-foreground text-sm">Tap the part of the screen you mean, or comment on the whole screen. Works like the prototype's flags.</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setMode("picking")}><MousePointerClick />Tap something</Button>
                  <Button size="sm" variant="outline" onClick={wholeScreen}>Whole screen</Button>
                </div>
                {recheck > 0 && (
                  <div className="review-callout flex flex-wrap items-center justify-between gap-2 rounded-md p-3 text-sm">
                    <span><strong>{recheck}</strong> {recheck === 1 ? "change is" : "changes are"} ready for you to check.</span>
                    <Button size="sm" onClick={() => startReview()}><Eye />Review changes</Button>
                  </div>
                )}
                <MyComments comments={comments} onChanged={refresh} onShow={(id) => startReview([id])} />
              </>
            )}
        </section>
      )}
      {mode === "review" && (
        <ReviewWalkthrough queue={queue} comments={comments} onChanged={refresh}
          onDone={() => { clearTarget(); setMode("menu"); void refresh(); }} />
      )}
    </div>
  );
}

// ---------- Review changes: go to each resolved comment, see it, confirm or re-open ----------

const cleanText = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
function clearTarget() { document.querySelectorAll(".review-target").forEach((n) => n.classList.remove("review-target")); }

/** Finds the element a comment was about, by its text, preferring the most specific match. */
export function findCommentTarget(element: string): HTMLElement | null {
  const want = cleanText(element);
  if (!want || want === "(whole screen)") return null;
  const scope = [...document.querySelectorAll<HTMLElement>("[data-screen-sheet]")].at(-1) ?? document.getElementById("root") ?? document.body;
  let best: HTMLElement | null = null;
  for (const el of scope.querySelectorAll<HTMLElement>("*")) {
    if (el.closest(TOOL)) continue;
    const txt = cleanText(el.innerText ?? el.textContent).slice(0, 140);
    const placeholder = cleanText(el.getAttribute("placeholder") ?? el.getAttribute("aria-label"));
    if (txt === want || placeholder === want || (want.length >= 40 && txt.startsWith(want.slice(0, 60)))) {
      if (!best || best.contains(el)) best = el; // a deeper match is more specific
    }
  }
  return best;
}

function ReviewWalkthrough({ queue, comments, onChanged, onDone }: {
  queue: string[]; comments: ReviewComment[]; onChanged: () => Promise<void>; onDone: () => void;
}) {
  const [i, setI] = React.useState(0);
  const [found, setFound] = React.useState<boolean | null>(null);
  const [reopening, setReopening] = React.useState(false);
  const [more, setMore] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const c = comments.find((x) => x.id === queue[i]);
  const show = React.useCallback(() => {
    if (!c) return;
    clearTarget(); setFound(null);
    const canGo = !c.path.includes("<code>");
    if (canGo && currentPath() !== c.path) navigate(c.path);
    // Give the screen (and any pop-up) a moment to open, then point at the element.
    window.setTimeout(() => {
      const el = findCommentTarget(c.element);
      if (el) {
        el.classList.add("review-target");
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top - window.innerHeight * 0.2), behavior: "smooth" });
      }
      setFound(c.element === "(whole screen)" ? null : !!el);
    }, 450);
  }, [c]);
  React.useEffect(() => { show(); setReopening(false); setMore(""); }, [show]);
  React.useEffect(() => clearTarget, []);
  if (!c) {
    return (
      <section role="dialog" aria-label="Review changes" className="review-sheet">
        <h2 className="text-base font-semibold">All reviewed</h2>
        <p className="text-muted-foreground text-sm">Nothing left to check for now. Thanks!</p>
        <Button onClick={onDone}>Back to my comments</Button>
      </section>
    );
  }
  const next = () => setI((n) => n + 1);
  const act = async (p: Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await p; toast(msg); await onChanged(); next(); } catch (e) { toast((e as Error).message || "Couldn't save. Try again."); } finally { setBusy(false); }
  };
  return (
    <section role="dialog" aria-label="Review changes" className="review-sheet">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Review changes · {Math.min(i + 1, queue.length)} of {queue.length}</h2>
        <Button size="icon" variant="ghost" onClick={onDone} aria-label="Close"><X /></Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className={cn("review-pill", c.kind === "bug" ? "is-bug" : c.kind === "question" ? "is-q" : "is-change")}>{KIND_LABEL[c.kind]}</span>
        <span className="text-muted-foreground">{c.screen}</span>
        {c.copyId && <span className="text-muted-foreground font-mono">{c.copyId}</span>}
      </div>
      <p className="text-muted-foreground text-xs">You tapped: "{c.element}"</p>
      {found === false && <p className="text-xs">That exact text isn't on the screen any more: the change may have renamed or moved it. Look at the screen behind this panel.</p>}
      {c.path.includes("<code>") && <p className="text-xs">This was on the Join screen. Open your invite link to see it.</p>}
      <div className="max-h-28 overflow-y-auto rounded-md border p-2 text-sm whitespace-pre-wrap"><strong>Your comment:</strong> {c.note}</div>
      <p className="text-sm"><strong>{c.status === "wontfix" ? "Won't fix" : "Done"}:</strong> {c.resolution}</p>
      {reopening ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="review-more" className="text-sm font-medium">What's still not right?</label>
          <textarea id="review-more" rows={3} maxLength={1000} autoFocus value={more} onChange={(e) => setMore(e.target.value)}
            className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-base" />
          <div className="flex gap-2">
            <Button size="sm" disabled={!more.trim() || busy} onClick={() => void act(reviewApi.reopen(c.id, more.trim()), "Comment re-opened")}>Re-open</Button>
            <Button size="sm" variant="ghost" onClick={() => setReopening(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={busy} onClick={() => void act(reviewApi.confirm(c.id), "Confirmed")}><Check />Confirmed</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setReopening(true)}><RotateCcw />Still not right</Button>
          <Button size="sm" variant="ghost" onClick={show}><Eye />Show me again</Button>
          <Button size="sm" variant="ghost" onClick={next}>Skip</Button>
        </div>
      )}
    </section>
  );
}

function CommentForm({ selected, onCancel, onSent }: { selected: Selected; onCancel: () => void; onSent: () => void }) {
  const [kind, setKind] = React.useState<ReviewKind>("change");
  const [scope, setScope] = React.useState<ReviewScope>(selected.element === "(whole screen)" ? "screen" : "here");
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const screenWord = SCREEN_LABEL[selected.screenKey] ?? selected.screen;
  const send = async () => {
    if (!note.trim()) return;
    setBusy(true);
    try {
      await reviewApi.add({
        kind, scope, note: note.trim(), screenKey: selected.screenKey, screenLabel: selected.screen, path: selected.path,
        element: selected.element, copyId: selected.copyId, viewport: `${innerWidth}x${innerHeight}`, appVersion: appVersion(),
      });
      document.querySelectorAll(".review-picked").forEach((n) => n.classList.remove("review-picked"));
      toast("Comment sent");
      onSent();
    } catch (e) {
      toast((e as Error).message || "Couldn't send the comment. Try again.");
    } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col gap-3">
      <dl className="review-dl text-sm">
        <dt>Screen</dt><dd>{selected.screen} <span className="text-muted-foreground">({screenWord})</span></dd>
        <dt>Element</dt><dd>"{selected.element}"{selected.copyId && <> · <span className="font-mono text-xs">{selected.copyId}</span></>}</dd>
      </dl>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Kind of comment</legend>
        {(Object.keys(KIND_LABEL) as ReviewKind[]).map((k) => (
          <Button key={k} size="sm" type="button" variant={kind === k ? "default" : "outline"} aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</Button>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">Applies to</legend>
        {([
          ["here", "Only here (this screen, in this situation)"],
          ["screen", `Global: everywhere the ${screenWord} screen appears`],
          ["all", "Global: every screen in the app"],
        ] as const).map(([v, label]) => (
          <label key={v} className="flex items-start gap-2 text-sm">
            <input type="radio" name="review-scope" className="mt-1 accent-[var(--brand)]" checked={scope === v} onChange={() => setScope(v)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <label htmlFor="review-note" className="text-sm font-medium">What should change?</label>
      <textarea id="review-note" rows={4} maxLength={1000} autoFocus value={note} onChange={(e) => setNote(e.target.value)}
        className="border-input min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-base"
        placeholder={'e.g. Say "Choose your name" instead'} />
      <div className="flex gap-2">
        <Button onClick={() => void send()} disabled={busy || !note.trim()}>{scope === "here" ? "Send comment" : "Send global comment"}</Button>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

function MyComments({ comments, onChanged, onShow }: { comments: ReviewComment[]; onChanged: () => Promise<void>; onShow: (id: string) => void }) {
  if (!comments.length) return <p className="text-muted-foreground text-sm">No comments from you yet.</p>;
  const order = { recheck: 0, open: 1, confirmed: 2 } as const;
  const sorted = [...comments].sort((a, b) => order[a.state] - order[b.state]);
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">My comments</h3>
      <ul className="flex flex-col gap-2">{sorted.map((c) => <CommentRow key={c.id} c={c} onChanged={onChanged} onShow={onShow} />)}</ul>
    </div>
  );
}

function CommentRow({ c, onChanged, onShow }: { c: ReviewComment; onChanged: () => Promise<void>; onShow: (id: string) => void }) {
  const [reopening, setReopening] = React.useState(false);
  const [more, setMore] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const act = (p: Promise<unknown>, done: string) => p.then(() => { toast(done); return onChanged(); }, (e) => toast((e as Error).message || "Couldn't save. Try again."));
  return (
    <li className={cn("review-item rounded-md border p-3", c.state === "recheck" && "is-recheck", c.state === "confirmed" && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className={cn("review-pill", c.kind === "bug" ? "is-bug" : c.kind === "question" ? "is-q" : "is-change")}>{KIND_LABEL[c.kind]}</span>
        {c.scope !== "here" && <span className="review-pill is-global"><Globe className="size-3" aria-hidden />{c.scope === "all" ? "Whole app" : `Every ${SCREEN_LABEL[c.screenKey] ?? c.screen} screen`}</span>}
        <span className={cn("review-pill", c.state === "recheck" ? "is-recheck" : c.state === "confirmed" ? "is-done" : "is-open")}>{STATE_LABEL[c.state]}</span>
        <span className="text-muted-foreground">{c.screen}</span>
        {c.copyId && <span className="text-muted-foreground font-mono">{c.copyId}</span>}
      </div>
      <p className="text-muted-foreground mt-1 text-xs">"{c.element}"</p>
      <p className="mt-1 text-sm whitespace-pre-wrap">{c.note}</p>
      {c.resolution && <p className="mt-1 text-sm"><strong>{c.status === "wontfix" ? "Won't fix" : "Done"}:</strong> {c.resolution}</p>}
      {c.state === "recheck" && !reopening && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => onShow(c.id)}><Eye />Show me</Button>
          <Button size="sm" onClick={() => void act(reviewApi.confirm(c.id), "Confirmed")}><Check />Confirmed</Button>
          <Button size="sm" variant="outline" onClick={() => setReopening(true)}><RotateCcw />Still not right</Button>
        </div>
      )}
      {reopening && (
        <div className="mt-2 flex flex-col gap-2">
          <label htmlFor={`reopen-${c.id}`} className="text-sm font-medium">What's still not right?</label>
          <textarea id={`reopen-${c.id}`} rows={3} maxLength={1000} autoFocus value={more} onChange={(e) => setMore(e.target.value)}
            className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-base" />
          <div className="flex gap-2">
            <Button size="sm" disabled={!more.trim()} onClick={() => void act(reviewApi.reopen(c.id, more.trim()), "Comment re-opened").then(() => { setReopening(false); setMore(""); })}>Re-open</Button>
            <Button size="sm" variant="ghost" onClick={() => setReopening(false)}>Cancel</Button>
          </div>
        </div>
      )}
      {c.state === "open" && (confirmDelete ? (
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="destructive" onClick={() => void act(reviewApi.remove(c.id), "Comment deleted")}>Delete comment</Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</Button>
        </div>
      ) : (
        <div className="mt-1"><Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}><Trash2 />Delete</Button></div>
      ))}
    </li>
  );
}
