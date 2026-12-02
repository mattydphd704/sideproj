// Inside a group: Sections 2–4 as PREVIEW screens (UI_INTERACTION_MAPS §2.0, UI_TASK_MAP §5).
// The frame (group switcher, Invite, People, tabs) is real; the items and claims are sample data kept in
// this browser (src/web/preview/store.ts) so the TPM can walk every mapped step and comment on it.
import * as React from "react";
import { toast } from "sonner";
import { Camera, ChevronDown, Gift, ImageIcon, Link2, Plus, Receipt, RotateCcw, Share2, Star, Trash2, Users, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import { FieldError, toastUnexpected } from "../components/common";
import { t, type CopyId } from "../copy";
import { api, type Me, type Members } from "../lib/api";
import { groupPath, lastGroup, navigate, type GroupSheet, type GroupTab } from "../lib/router";
import { cn } from "../lib/utils";
import { canSee, fairShare, newId, possessive, shrinkPhoto, usePreview, type Person, type PItem, type PreviewState, type PurchaseDetails } from "../preview/store";

type Ctx = {
  groupId: string; tab: GroupTab; people: Person[]; me: Person; byId: Map<string, Person>; currency: string;
  s: PreviewState; update: (fn: (s: PreviewState) => PreviewState) => void;
  open: (sheet: GroupSheet, itemId?: string) => void; close: () => void;
};
/**
 * "Last season" on My list (T-29) is hidden for now (TPM comment P4-4): it comes back with archive and
 * restore (Section 4, MVP-Q1 / B-021). The sample data and the Re-add logic below are kept for then.
 */
const SHOW_LAST_SEASON = false;
const C = React.createContext<Ctx | null>(null);
const useG = () => React.useContext(C)!;
const nameOf = (ctx: Ctx, id: string) => ctx.byId.get(id)?.displayName ?? "?";
const whoseOf = (ctx: Ctx, id: string) => possessive(nameOf(ctx, id));
const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const listNames = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

export function Group({ groupId, tab, sheet, itemId }: { groupId: string; tab: GroupTab; sheet: GroupSheet | null; itemId: string | null }) {
  const [me, setMe] = React.useState<Me | null>(null);
  const [members, setMembers] = React.useState<Members | null>(null);
  React.useEffect(() => {
    let cancelled = false; // a screen that has closed must not navigate (BUG-005)
    (async () => {
      try {
        const m = await api.me();
        if (cancelled) return;
        if (!m.groups.some((g) => g.id === groupId)) { navigate("/", true); return; }
        lastGroup.set(groupId);
        const mem = await api.members(groupId);
        if (cancelled) return;
        setMe(m); setMembers(mem);
      } catch (e) { if (!cancelled) toastUnexpected(e); }
    })();
    return () => { cancelled = true; };
  }, [groupId]);
  const people = React.useMemo(() => members?.members ?? null, [members]);
  const { state, update, reset } = usePreview(groupId, people);
  React.useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);

  const g = me?.groups.find((x) => x.id === groupId);
  const mePerson = people?.find((p) => p.me);
  if (!g || !members || !people || !mePerson || !state) {
    return <main className="mx-auto w-full max-w-[560px] px-5 py-6"><Card aria-busy="true"><CardContent><div className="bg-muted h-24 animate-pulse rounded-md" /></CardContent></Card></main>;
  }
  const ctx: Ctx = {
    groupId, tab, people, me: mePerson, byId: new Map(people.map((p) => [p.id, p])), currency: members.group.currency, s: state, update,
    open: (sh, id) => navigate(groupPath(groupId, tab, sh, id)),
    close: () => navigate(groupPath(groupId, tab)),
  };
  return (
    <C.Provider value={ctx}>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-5 pt-4 pb-28">
        <TopBar me={me!} groupName={g.name} memberName={g.member.displayName} count={people.length} />
        <div role="note" className="preview-banner flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-sm">
          <span>{t("C-PREV-01")}</span>
          <Button size="sm" variant="outline" onClick={() => { reset(); toast(t("C-PREV-03")); }}><RotateCcw />{t("C-PREV-02")}</Button>
        </div>
        {tab === "list" && <ListTab />}
        {tab === "everyone" && <EveryoneTab />}
        {tab === "claims" && <ClaimsTab />}
      </main>
      <TabBar />
      {sheet === "add" && <ItemForm />}
      {sheet === "edit" && itemId && <ItemForm itemId={itemId} />}
      {sheet === "item" && itemId && <ItemDetails itemId={itemId} />}
      {sheet === "invite" && <InviteSheet groupName={g.name} url={members.group.inviteUrl} />}
      {sheet === "people" && <PeopleSheet groupName={g.name} />}
    </C.Provider>
  );
}

// ---------- Frame: group switcher, Invite, People, tabs (T-10 to T-13) ----------

function TopBar({ me, groupName, memberName, count }: { me: Me; groupName: string; memberName: string; count: number }) {
  const ctx = useG();
  return (
    <header className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Label htmlFor="group-switch" className="text-muted-foreground text-xs">{t("C-GRP-02")}</Label>
          <NativeSelect id="group-switch" value={ctx.groupId} className="font-semibold"
            onChange={(e) => navigate(e.target.value === "__join__" ? "/?add=1" : `/g/${e.target.value}`)}>
            {me.groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            <option value="__join__">{t("C-GRP-03")}</option>
          </NativeSelect>
        </div>
        <Button variant="outline" onClick={() => ctx.open("invite")}><Share2 />{t("C-GRP-04")}</Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">{t("C-GRP-01", { name: memberName })}</p>
        <Button size="sm" variant="ghost" onClick={() => ctx.open("people")} aria-label={`${t("C-GRP-05", { n: count })}: ${groupName}`}><Users />{t("C-GRP-05", { n: count })}</Button>
      </div>
    </header>
  );
}

function TabBar() {
  const ctx = useG();
  const tabs: [GroupTab, CopyId][] = [["everyone", "C-NAV-01"], ["list", "C-NAV-02"], ["claims", "C-NAV-03"]];
  return (
    <nav aria-label="Group" className="bg-card/90 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md">
      <div className="mx-auto grid max-w-[560px] grid-cols-3">
        {tabs.map(([k, id]) => (
          <button key={k} type="button" aria-current={ctx.tab === k ? "page" : undefined} onClick={() => navigate(groupPath(ctx.groupId, k))}
            className={cn("relative h-14 text-sm", ctx.tab === k ? "text-primary font-bold before:bg-primary before:absolute before:top-0 before:left-1/2 before:h-[3px] before:w-10 before:-translate-x-1/2 before:rounded-b-full" : "text-muted-foreground font-medium")}>
            {t(id)}
          </button>
        ))}
      </div>
    </nav>
  );
}

/** A panel that slides up from the bottom (shadcn Sheet stand-in). Its h2 names the screen for comments. */
function Sheet({ title, children, onClose, centered }: { title: string; children: React.ReactNode; onClose: () => void; centered?: boolean }) {
  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className={cn("fixed inset-0 z-50 flex justify-center bg-black/40", centered ? "items-center p-4" : "items-end")} onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={title} data-screen-sheet=""
        className={cn("bg-card text-card-foreground flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto p-5 shadow-2xl",
          centered ? "max-w-[440px] rounded-2xl" : "max-w-[560px] rounded-t-2xl pb-8")}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-[1.375rem] leading-tight font-semibold">{title}</h2>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label={t("C-SHEET-01")}><X /></Button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Confirm({ title, body, action, cancel, destructive, onConfirm, onCancel }: {
  title: string; body: string; action: string; cancel?: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/40 p-4">
      <section role="alertdialog" aria-modal="true" aria-label={title} data-screen-sheet="" className="bg-card flex w-full max-w-[400px] flex-col gap-3 rounded-2xl p-5 shadow-2xl">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{body}</p>
        <div className={cn("flex gap-2", cancel ? "flex-col" : "justify-end")}>
          {cancel && <Button className="h-auto min-h-11 whitespace-normal" variant={destructive ? "destructive" : "default"} onClick={onConfirm}>{action}</Button>}
          <Button className={cn(cancel && "h-auto min-h-11 whitespace-normal")} variant={cancel ? "outline" : "ghost"} onClick={onCancel} autoFocus={!!cancel}>{cancel ?? t("C-LIST-19")}</Button>
          {!cancel && <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm} autoFocus>{action}</Button>}
        </div>
      </section>
    </div>
  );
}

/** Picture spot (TPM comment): a real picture comes from the link once auto-fill is built (PR-002). */
function Thumb({ it, size = "sm" }: { it: PItem; size?: "sm" | "lg" }) {
  if (it.photo) {
    return <img src={it.photo} alt={t("C-ITEM-30", { title: it.title })} className={cn("shrink-0 rounded-md object-cover", size === "lg" ? "h-48 w-full" : "size-16")} />;
  }
  // Item pop-up with no photo: a present with a bow (TPM comment, round P4), decorative only.
  if (size === "lg") {
    return (
      <div aria-hidden="true" className="bg-surface text-primary flex h-40 w-full shrink-0 items-center justify-center rounded-md">
        <Gift className="size-14" strokeWidth={1.5} />
      </div>
    );
  }
  return (
    <div role="img" aria-label={t("C-ITEM-27")} title={t("C-ITEM-27")}
      className="bg-surface text-muted-foreground flex size-16 shrink-0 flex-col items-center justify-center rounded-md">
      <ImageIcon className="size-5" aria-hidden />
    </div>
  );
}

/**
 * One person's section (TPM comment): a prominent name, a summary beside it, and a control that
 * collapses only the items. The header and anything in `footer` stay visible.
 */
function PersonSection({ id, name, meta, children, footer }: { id: string; name: string; meta?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const [open, setOpen] = React.useState(true);
  const bodyId = `person-${id}-items`;
  return (
    <Card className="gap-3 py-4"><CardContent className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-primary text-xl font-bold leading-tight">{name}</h2>
          {meta && <p className="text-muted-foreground text-sm">{meta}</p>}
        </div>
        <Button size="icon" variant="ghost" aria-expanded={open} aria-controls={bodyId} aria-label={`${t(open ? "C-GRP-06" : "C-GRP-07")}: ${name}`} title={t(open ? "C-GRP-06" : "C-GRP-07")} onClick={() => setOpen(!open)}>
          <ChevronDown className={cn("transition-transform", !open && "-rotate-90")} />
        </Button>
      </div>
      <div id={bodyId} hidden={!open}>{children}</div>
      {footer}
    </CardContent></Card>
  );
}

/** One item, clearly separated (TPM comment): a prominent name, details, then its actions in their own strip. */
function ItemBlock({ title, onOpen, starred, badges, meta, actions, dim, thumb, motionId }: {
  title: string; onOpen?: () => void; starred?: boolean; badges?: React.ReactNode; meta?: React.ReactNode;
  actions?: React.ReactNode; dim?: boolean; thumb?: React.ReactNode; motionId?: string;
}) {
  const name = (
    <span className="text-base font-bold leading-snug break-words">
      {starred && <Star className="mr-1 inline size-4 fill-[var(--brand)] align-[-2px] text-[var(--brand)]" aria-label={t("C-LIST-05")} />}{title}
    </span>
  );
  return (
    <li className={cn("item-block bg-card rounded-lg border", dim && "opacity-60")}
      data-motion-id={motionId}>
      <div className="flex items-start gap-3.5 px-4 py-3.5">
        {thumb}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3>{onOpen ? <button type="button" className="text-left underline-offset-2 hover:underline" onClick={onOpen}>{name}</button> : name}</h3>
          {badges && <div className="flex flex-wrap gap-1.5">{badges}</div>}
          {meta}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 rounded-b-lg border-t px-3 py-2">{actions}</div>}
    </li>
  );
}

function InviteSheet({ groupName, url }: { groupName: string; url: string }) {
  const ctx = useG();
  const canShare = typeof navigator.share === "function";
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast(t("C-INV-05")); } catch { toast(url); } };
  return (
    <Sheet title={t("C-INV-01")} onClose={ctx.close}>
      <p className="text-sm">{t("C-INV-02", { groupName })}</p>
      <p className="bg-muted rounded-md px-3 py-2 font-mono text-sm break-all">{url}</p>
      <div className="flex flex-col gap-2">
        {canShare && <Button onClick={() => void navigator.share({ title: groupName, url }).catch(() => {})}><Share2 />{t("C-INV-03")}</Button>}
        <Button variant={canShare ? "outline" : "default"} onClick={() => void copy()}><Link2 />{t("C-INV-04")}</Button>
      </div>
    </Sheet>
  );
}

function PeopleSheet({ groupName }: { groupName: string }) {
  const ctx = useG();
  return (
    <Sheet title={t("C-PPL-01", { groupName })} onClose={ctx.close}>
      <ul className="flex flex-col divide-y">
        {ctx.people.map((p) => (
          <li key={p.id} className="flex items-center justify-between py-2 text-sm">
            <span>{p.displayName} {p.me && <span className="text-muted-foreground">{t("C-PPL-02")}</span>}</span>
            {!p.joined && <Badge variant="outline">{t("C-PPL-03")}</Badge>}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

// ---------- My list (T-20 to T-29) ----------

function ListTab() {
  const ctx = useG();
  const mine = ctx.s.items.filter((i) => i.ownerId === ctx.me.id && !i.privateFor);
  const active = mine.filter((i) => i.status === "active");
  const removed = mine.filter((i) => i.status === "removed");
  const lastSeason = mine.filter((i) => i.status === "lastseason");
  const [confirm, setConfirm] = React.useState<{ kind: "remove" | "forever"; item: PItem } | null>(null);
  const set = (id: string, patch: Partial<PItem>) => ctx.update((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-LIST-01")}</h1>
        <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
      </div>
      {active.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-2 py-6 text-center">
          <Gift className="text-primary size-8" aria-hidden />
          <h2 className="font-semibold">{t("C-LIST-03")}</h2>
          <p className="text-muted-foreground text-sm">{t("C-LIST-04")}</p>
          <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
        </CardContent></Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {active.map((it) => (
            <ItemBlock key={it.id} title={it.title} thumb={<Thumb it={it} />}
              meta={<>
                <p className="text-muted-foreground text-xs">{t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")} · {it.visibility === "everyone" ? t("C-LIST-06") : t("C-LIST-07", { names: listNames(it.visibleTo.map((id) => nameOf(ctx, id))) })}</p>
                {it.notes && <p className="text-sm">{it.notes}</p>}
              </>}
              actions={<>
                <Button size="sm" variant="outline" onClick={() => ctx.open("edit", it.id)}>{t("C-LIST-08")}</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "remove", item: it })}><Trash2 />{t("C-LIST-09")}</Button>
                <Button size="sm" variant="ghost" className="ml-auto" aria-pressed={it.starred} aria-label={t("C-LIST-05")} title={t("C-LIST-05")} onClick={() => set(it.id, { starred: !it.starred })}>
                  <Star className={cn(it.starred && "fill-[var(--brand)] text-[var(--brand)]")} />{t("C-LIST-05")}
                </Button>
              </>} />
          ))}
        </ul>
      )}
      {removed.length > 0 && (
        <details className="bg-surface rounded-lg p-4" open>
          <summary className="cursor-pointer text-sm font-bold">{t("C-LIST-10")}</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {removed.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 opacity-70">
                <span className="text-sm">{it.title}</span>
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { set(it.id, { status: "active", removedAt: null }); toast(t("C-LIST-21")); }}>{t("C-LIST-11")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "forever", item: it })}>{t("C-LIST-12")}</Button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {SHOW_LAST_SEASON && lastSeason.length > 0 && (
        <details className="bg-surface rounded-lg p-4">
          <summary className="cursor-pointer text-sm font-bold">{t("C-LIST-13")}</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {lastSeason.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm opacity-70">{it.title}</span>
                <Button size="sm" variant="outline" onClick={() => {
                  ctx.update((s) => ({ ...s, items: [...s.items, { ...it, id: newId(), status: "active", updatedAt: Date.now(), sample: it.sample }] }));
                  toast(t("C-LIST-23"));
                }}>{t("C-LIST-14")}</Button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {confirm?.kind === "remove" && (
        <Confirm title={t("C-LIST-15", { title: confirm.item.title })} body={t("C-LIST-16")} action={t("C-LIST-09")} destructive onCancel={() => setConfirm(null)}
          onConfirm={() => { set(confirm.item.id, { status: "removed", removedAt: Date.now() }); setConfirm(null); toast(t("C-LIST-20")); }} />
      )}
      {confirm?.kind === "forever" && (
        <Confirm title={t("C-LIST-17", { title: confirm.item.title })} body={t("C-LIST-18")} action={t("C-LIST-12")} destructive onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const it = confirm.item;
            ctx.update((s) => ({
              ...s,
              items: s.items.filter((i) => i.id !== it.id),
              claims: s.claims.filter((c) => c.itemId !== it.id),
              tombstones: [...s.tombstones, ...s.claims.filter((c) => c.itemId === it.id).map((c) => ({ id: newId(), claimerId: c.claimerId, recipientName: ctx.me.displayName, title: it.title }))],
            }));
            setConfirm(null); toast(t("C-LIST-22"));
          }} />
      )}
    </section>
  );
}

/**
 * Add a photo (PR-010), shared by Add/Edit item and the off-list form (TPM comment P3-1) so the same
 * rules apply everywhere: pictures only, shrunk before keeping, change or remove. No heading (P3-2).
 */
function PhotoField({ id, photo, title, onChange }: { id: string; photo: string | null; title: string; onChange: (p: string | null) => void }) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { toast(t("C-ITEM-31")); return; }
    try { onChange(await shrinkPhoto(f)); } catch { toast(t("C-ITEM-31")); }
  };
  return (
    <div className="flex flex-col gap-1.5">
      {photo && <img src={photo} alt={t("C-ITEM-30", { title: title || t("C-ITEM-04") })} className="h-40 w-full rounded-md border object-cover" />}
      <input ref={fileRef} id={id} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Camera />{t(photo ? "C-ITEM-32" : "C-ITEM-28")}</Button>
        {photo && <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}><Trash2 />{t("C-ITEM-33")}</Button>}
      </div>
      <p className="text-muted-foreground text-xs">{t("C-ITEM-29")}</p>
    </div>
  );
}

function ItemForm({ itemId }: { itemId?: string }) {
  const ctx = useG();
  const existing = itemId ? ctx.s.items.find((i) => i.id === itemId && i.ownerId === ctx.me.id) : undefined;
  const [title, setTitle] = React.useState(existing?.title ?? "");
  const [mode, setMode] = React.useState(existing?.mode ?? "exact");
  const [links, setLinks] = React.useState<string[]>(existing?.links.length ? existing.links : [""]);
  const [description, setDescription] = React.useState(existing?.description ?? "");
  const [notes, setNotes] = React.useState(existing?.notes ?? "");
  const [visibility, setVisibility] = React.useState(existing?.visibility ?? "everyone");
  const [visibleTo, setVisibleTo] = React.useState<string[]>(existing?.visibleTo ?? []);
  const [starred, setStarred] = React.useState(existing?.starred ?? false);
  const [photo, setPhoto] = React.useState<string | null>(existing?.photo ?? null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const others = ctx.people.filter((p) => !p.me && p.joined); // only joined people can be chosen (FR-5.8)
  const maxLinks = mode === "exact" ? 1 : 5;
  const shownLinks = links.slice(0, maxLinks);
  const save = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = t("C-ITEM-23");
    const cleanLinks = shownLinks.map((l) => l.trim()).filter(Boolean);
    if (!cleanLinks.length && !description.trim()) e.links = t("C-ITEM-26");
    if (visibility === "some" && !visibleTo.length) e.people = t("C-ITEM-24");
    setErrors(e);
    if (Object.keys(e).length) { document.getElementById(Object.keys(e)[0] === "title" ? "item-title" : Object.keys(e)[0] === "links" ? "item-link-0" : "item-vis-some")?.focus(); return; }
    const data = { title: title.trim(), mode, links: cleanLinks, description: description.trim(), notes: notes.trim(), visibility, visibleTo: visibility === "some" ? visibleTo : [], starred, photo, updatedAt: Date.now() } as const;
    ctx.update((s) => existing
      ? { ...s, items: s.items.map((i) => (i.id === existing.id ? { ...i, ...data, visibleTo: [...data.visibleTo] } : i)) }
      : { ...s, items: [...s.items, { ...data, visibleTo: [...data.visibleTo], links: [...data.links], id: newId(), ownerId: ctx.me.id, status: "active", removedAt: null, sample: false }] });
    toast(t(existing ? "C-ITEM-21" : "C-ITEM-20"));
    navigate(groupPath(ctx.groupId, "list"));
  };
  return (
    <Sheet title={t(existing ? "C-ITEM-02" : "C-ITEM-01")} onClose={ctx.close}>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">{t("C-ITEM-05")} / {t("C-ITEM-06")}</legend>
        {(["exact", "choice"] as const).map((m) => (
          <label key={m} className={cn("flex cursor-pointer flex-col gap-1 rounded-md border p-3 text-sm", mode === m && "border-primary bg-accent ring-1 ring-primary")}>
            <span className="flex items-center gap-2 font-medium"><input type="radio" name="item-mode" checked={mode === m} onChange={() => setMode(m)} className="accent-primary" />{t(m === "exact" ? "C-ITEM-05" : "C-ITEM-06")}</span>
            <span className="text-muted-foreground text-xs">{t(m === "exact" ? "C-ITEM-07" : "C-ITEM-08")}</span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-title">{t("C-ITEM-03")}</Label>
        <Input id="item-title" value={title} maxLength={100} placeholder={t("C-ITEM-04")} aria-invalid={!!errors.title} aria-describedby="item-title-err"
          onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: "" })); }} />
        <FieldError id="item-title-err">{errors.title}</FieldError>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-link-0">{t(mode === "exact" ? "C-ITEM-09" : "C-ITEM-10")}</Label>
        {shownLinks.map((l, i) => (
          <Input key={i} id={`item-link-${i}`} type="url" inputMode="url" value={l} placeholder="https://" aria-invalid={!!errors.links} aria-describedby="item-links-err"
            onChange={(e) => { const next = [...links]; next[i] = e.target.value; setLinks(next); setErrors((x) => ({ ...x, links: "" })); }} />
        ))}
        {mode === "choice" && shownLinks.length < 5 && (
          <Button size="sm" variant="ghost" className="self-start" onClick={() => setLinks([...shownLinks, ""])}><Plus />{t("C-ITEM-11")}</Button>
        )}
        <p className="text-muted-foreground text-xs">{t("C-ITEM-22")}</p>
        <Label htmlFor="item-desc" className="mt-1">{t("C-ITEM-12")}</Label>
        <Input id="item-desc" value={description} maxLength={500} onChange={(e) => { setDescription(e.target.value); setErrors((x) => ({ ...x, links: "" })); }} />
        <FieldError id="item-links-err">{errors.links}</FieldError>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-notes">{t("C-ITEM-13")}</Label>
        <textarea id="item-notes" rows={2} maxLength={500} value={notes} placeholder={t("C-ITEM-14")} onChange={(e) => setNotes(e.target.value)}
          className="border-input bg-muted w-full rounded-md border px-3.5 py-2 text-base" />
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">{t("C-ITEM-15")}</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="item-vis" checked={visibility === "everyone"} onChange={() => setVisibility("everyone")} className="accent-primary" />{t("C-ITEM-16")}</label>
        <label className="flex items-center gap-2 text-sm"><input id="item-vis-some" type="radio" name="item-vis" checked={visibility === "some"} onChange={() => setVisibility("some")} className="accent-primary" />{t("C-ITEM-17")}</label>
        {visibility === "some" && (
          <div className="ml-6 grid grid-cols-2 gap-1.5" aria-describedby="item-people-err">
            {others.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-primary" checked={visibleTo.includes(p.id)}
                  onChange={(e) => { setVisibleTo(e.target.checked ? [...visibleTo, p.id] : visibleTo.filter((x) => x !== p.id)); setErrors((x) => ({ ...x, people: "" })); }} />
                {p.displayName}
              </label>
            ))}
          </div>
        )}
        <FieldError id="item-people-err">{errors.people}</FieldError>
      </fieldset>
      <PhotoField id="item-photo" photo={photo} title={title} onChange={setPhoto} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={starred} onChange={(e) => setStarred(e.target.checked)} /><Star className="size-4" aria-hidden />{t("C-ITEM-18")}</label>
      {existing && <p className="text-muted-foreground text-xs">{t("C-ITEM-25")}</p>}
      <Button onClick={save}>{t("C-ITEM-19")}</Button>
    </Sheet>
  );
}

// ---------- Everyone (T-30 to T-34) ----------

function ClaimLine({ it }: { it: PItem }) {
  const ctx = useG();
  const claim = ctx.s.claims.find((c) => c.itemId === it.id);
  const owner = nameOf(ctx, it.ownerId);
  const [warn, setWarn] = React.useState<ReturnType<typeof fairShare> | null>(null);
  const doClaim = () => {
    ctx.update((s) => ({ ...s, claims: [...s.claims, { itemId: it.id, claimerId: ctx.me.id, bought: false, seenUpdateAt: Date.now() }] }));
    setWarn(null); toast(t("C-ALL-13"));
  };
  const tryClaim = () => {
    if (it.race) {
      // T-34: someone was faster. Give the item to another member and refresh.
      const other = ctx.people.find((p) => !p.me && p.joined && p.id !== it.ownerId);
      ctx.update((s) => ({ ...s, items: s.items.map((i) => (i.id === it.id ? { ...i, race: false } : i)), claims: other ? [...s.claims, { itemId: it.id, claimerId: other.id, bought: false, seenUpdateAt: Date.now() }] : s.claims }));
      toast(t("C-ALL-12"));
      return;
    }
    const fs = fairShare(ctx.s, it.ownerId, ctx.me.id, 1); // the claim about to be made (G45)
    if (fs.breach) setWarn(fs); else doClaim();
  };
  if (it.status === "removed") return <p className="text-muted-foreground text-sm">{t("C-ALL-06", { name: owner })}</p>;
  if (claim) return <p className="text-muted-foreground text-sm">{claim.claimerId === ctx.me.id ? t("C-ALL-05") : t("C-ALL-04", { name: nameOf(ctx, claim.claimerId) })}</p>;
  return (
    <>
      <Button size="sm" onClick={tryClaim}>{t("C-ALL-03")}</Button>
      {warn && (
        <Confirm title={t("C-ALL-08")} body={t("C-ALL-09", { mine: warn.mine, whose: possessive(owner), total: warn.total })}
          action={t("C-ALL-10")} onCancel={() => setWarn(null)} onConfirm={doClaim} />
      )}
    </>
  );
}

function EveryoneTab() {
  const ctx = useG();
  const others = ctx.people.filter((p) => !p.me && p.joined);
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-ALL-01")}</h1>
      {others.map((p) => {
        const items = ctx.s.items
          .filter((i) => i.ownerId === p.id && (i.status === "active" || i.status === "removed") && canSee(i, ctx.me.id))
          .sort((a, b) => Number(b.starred) - Number(a.starred));
        return (
          <PersonSection key={p.id} id={p.id} name={p.displayName}>
            {items.length === 0 ? <p className="text-muted-foreground text-sm">{t("C-ALL-02", { whose: possessive(p.displayName) })}</p> : (
              <ul className="flex flex-col gap-2">
                {items.map((it) => {
                  const taken = it.status === "removed" || ctx.s.claims.some((c) => c.itemId === it.id && c.claimerId !== ctx.me.id);
                  return (
                    <ItemBlock key={it.id} title={it.title} starred={it.starred} dim={taken} onOpen={() => ctx.open("item", it.id)}
                      badges={it.privateFor ? <Badge variant="outline">{t("C-ALL-16")}</Badge> : undefined}
                      actions={<ClaimLine it={it} />} />
                  );
                })}
              </ul>
            )}
          </PersonSection>
        );
      })}
    </section>
  );
}

/** Off-list gift (PR-008): tracked by the giver only; the person it's for never sees it. */
function OffListForm({ recipientId, onClose }: { recipientId: string; onClose: () => void }) {
  const ctx = useG();
  const name = nameOf(ctx, recipientId);
  const [title, setTitle] = React.useState("");
  const [link, setLink] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [photo, setPhoto] = React.useState<string | null>(null);
  const [err, setErr] = React.useState("");
  const save = () => {
    if (!title.trim()) { setErr(t("C-ITEM-23")); document.getElementById("off-title")?.focus(); return; }
    const id = newId();
    ctx.update((s) => ({
      ...s,
      items: [...s.items, {
        id, ownerId: recipientId, title: title.trim(), mode: "exact", links: link.trim() ? [link.trim()] : [], description: "", notes: notes.trim(),
        visibility: "some", visibleTo: [], starred: false, status: "active", removedAt: null, updatedAt: Date.now(), sample: false, privateFor: ctx.me.id, photo,
      }],
      claims: [...s.claims, { itemId: id, claimerId: ctx.me.id, bought: false, seenUpdateAt: Date.now() }],
    }));
    toast(t("C-OFF-03")); onClose();
  };
  return (
    <Sheet centered title={t("C-OFF-01", { whose: possessive(name) })} onClose={onClose}>
      <p className="preview-nudge rounded-md p-3 text-sm">{t("C-OFF-02", { name })}</p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-title">{t("C-ITEM-03")}</Label>
        <Input id="off-title" value={title} maxLength={100} placeholder={t("C-ITEM-04")} aria-invalid={!!err} aria-describedby="off-title-err" onChange={(e) => { setTitle(e.target.value); setErr(""); }} />
        <FieldError id="off-title-err">{err}</FieldError>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-link">{t("C-ITEM-09")}</Label>
        <Input id="off-link" type="url" inputMode="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-notes">{t("C-ITEM-13")}</Label>
        <textarea id="off-notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className="border-input bg-muted w-full rounded-md border px-3.5 py-2 text-base" />
      </div>
      <PhotoField id="off-photo" photo={photo} title={title} onChange={setPhoto} />
      <Button onClick={save}>{t("C-ITEM-19")}</Button>
    </Sheet>
  );
}

function ItemDetails({ itemId }: { itemId: string }) {
  const ctx = useG();
  const it = ctx.s.items.find((i) => i.id === itemId && canSee(i, ctx.me.id));
  const { close } = ctx;
  React.useEffect(() => { if (!it) close(); }, [it, close]);
  if (!it) return null;
  return (
    <Sheet centered title={it.title} onClose={ctx.close}>
      <Thumb it={it} size="lg" />
      <p className="text-muted-foreground text-sm">{t("C-ALL-14", { whose: whoseOf(ctx, it.ownerId) })}{it.starred ? ` · ★ ${t("C-LIST-05")}` : ""}</p>
      {it.privateFor
        ? <p className="preview-nudge rounded-md p-3 text-sm">{t("C-OFF-02", { name: nameOf(ctx, it.ownerId) })}</p>
        : <p className="text-sm"><span className="font-medium">{t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")}</span> · {t(it.mode === "exact" ? "C-ITEM-07" : "C-ITEM-08")}</p>}
      {it.description && <p className="text-sm">{it.description}</p>}
      {it.notes && <p className="text-sm whitespace-pre-wrap">{it.notes}</p>}
      <div className="flex flex-col gap-2">
        {it.links.map((l, i) => <Button key={i} variant="outline" asChild><a href={l} target="_blank" rel="noopener noreferrer"><Link2 />{t("C-ALL-07")}{hostOf(l) ? ` · ${hostOf(l)}` : ""}</a></Button>)}
      </div>
      <p className="text-muted-foreground text-xs">{t("C-ALL-17")}</p>
      {it.ownerId !== ctx.me.id && <div className="flex items-center gap-2"><ClaimLine it={it} /></div>}
    </Sheet>
  );
}

// ---------- My claims (T-35 to T-40) ----------

function ClaimsTab() {
  const ctx = useG();
  const mine = ctx.s.claims.filter((c) => c.claimerId === ctx.me.id)
    .map((c) => ({ c, it: ctx.s.items.find((i) => i.id === c.itemId)! })).filter((x) => x.it);
  // Every person gets a section (TPM, P2), so an off-list gift can be added for anyone; sorted by name (FR-5.3).
  const people = ctx.people.filter((p) => !p.me && p.joined).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const tombs = ctx.s.tombstones.filter((tb) => tb.claimerId === ctx.me.id);
  /**
   * Bought moves an item between "still to buy" and "Bought" (P3-3). The move glides instead of jumping
   * (TPM, P3-3 re-opened), using FLIP: note where every tile is, update straight away (so the switch
   * responds instantly), then animate each tile from its old place to its new one. Devices that ask for
   * reduced motion get the instant move.
   */
  const flipFrom = React.useRef<Map<string, DOMRect> | null>(null);
  const setBought = (itemId: string, bought: boolean) => {
    const before = new Map<string, DOMRect>();
    document.querySelectorAll<HTMLElement>("[data-motion-id]").forEach((el) => before.set(el.dataset.motionId!, el.getBoundingClientRect()));
    flipFrom.current = before;
    setClaim(itemId, { bought });
  };
  React.useLayoutEffect(() => {
    const before = flipFrom.current;
    if (!before) return;
    flipFrom.current = null;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll<HTMLElement>("[data-motion-id]").forEach((el) => {
      const was = before.get(el.dataset.motionId!);
      if (!was || typeof el.animate !== "function") return;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left, dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    });
  });
  const setClaim = (itemId: string, patch: Partial<{ bought: boolean; seenUpdateAt: number; details: PurchaseDetails }>) =>
    ctx.update((s) => ({ ...s, claims: s.claims.map((c) => (c.itemId === itemId && c.claimerId === ctx.me.id ? { ...c, ...patch } : c)) }));
  /** Stop getting it. An off-list gift exists only as my claim, so it's deleted with it (PR-008). */
  const release = (it: PItem) => {
    ctx.update((s) => ({
      ...s,
      claims: s.claims.filter((c) => !(c.itemId === it.id && c.claimerId === ctx.me.id)),
      items: it.privateFor ? s.items.filter((i) => i.id !== it.id) : s.items,
    }));
    toast(t("C-CLM-15"));
  };
  const [confirmRelease, setConfirmRelease] = React.useState<PItem | null>(null);
  const [detailsFor, setDetailsFor] = React.useState<PItem | null>(null);
  const [offFor, setOffFor] = React.useState<string | null>(null);
  const money = (amount: string) => {
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency: ctx.currency }).format(Number(amount)); } catch { return amount; }
  };
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-CLM-01")}</h1>
      {!mine.length && !tombs.length && <p className="text-muted-foreground text-sm">{t("C-CLM-02")}</p>}
      {people.map((person) => {
        const name = person.displayName;
        const entries = mine.filter((x) => x.it.ownerId === person.id);
        const bought = entries.filter((x) => x.c.bought).length;
        const fs = fairShare(ctx.s, person.id, ctx.me.id); // G45: 5+ items, and 3+ and 60%+ of them mine
        return (
          <PersonSection key={person.id} id={`claims-${person.id}`} name={t("C-CLM-03", { name })}
            meta={`${t(entries.length === 1 ? "C-CLM-16" : "C-CLM-17", { n: entries.length })} · ${t("C-CLM-18", { n: bought })}`}
            footer={<>
              <Button size="sm" variant="ghost" className="self-start" onClick={() => setOffFor(person.id)}><Plus />{t("C-CLM-22", { whose: possessive(name) })}</Button>
              {fs.breach && (
                <p role="status" className="preview-nudge rounded-md px-3 py-1.5 text-xs">
                  <span className="font-semibold">{t("C-CLM-13")}</span> · {t("C-CLM-14", { mine: fs.mine, total: fs.total })}
                </p>
              )}
            </>}>
            {entries.length === 0 ? <p className="text-muted-foreground text-sm">{t("C-CLM-23")}</p> : (() => {
              // Claimed first, bought grouped below (TPM comment P3-3); ticking Bought moves an item down.
              const render = ({ c, it }: (typeof entries)[number]) => {
                  const updated = it.updatedAt > c.seenUpdateAt && it.status === "active" && !it.privateFor;
                  const d = c.details;
                  return (
                    <ItemBlock key={it.id} motionId={it.id} title={it.title} starred={it.starred} dim={it.status === "removed"} onOpen={() => ctx.open("item", it.id)}
                      badges={(it.privateFor || updated || it.status === "removed") ? <>
                        {it.privateFor && <Badge variant="outline">{t("C-ALL-16")}</Badge>}
                        {updated && <Badge>{t("C-CLM-06")}</Badge>}
                        {it.status === "removed" && <Badge variant="outline">{t("C-CLM-09", { name })}</Badge>}
                      </> : undefined}
                      meta={<>
                        {updated && <p className="text-sm">{t("C-CLM-07", { name })} <Button size="sm" variant="ghost" onClick={() => setClaim(it.id, { seenUpdateAt: Date.now() })}>{t("C-CLM-08")}</Button></p>}
                        {it.status === "removed" && <p className="text-muted-foreground text-sm">{t("C-CLM-10", { name })}</p>}
                        {c.bought && d && (d.store || d.amount || d.order || d.url) && (
                          <p className="text-muted-foreground text-sm">
                            {[d.store && t("C-BUY-12", { store: d.store }), d.amount && money(d.amount), d.order && t("C-BUY-13", { order: d.order })].filter(Boolean).join(" · ")}
                            {d.url && <> · <a className="underline" href={d.url} target="_blank" rel="noopener noreferrer">{hostOf(d.url) || d.url}</a></>}
                          </p>
                        )}
                      </>}
                      actions={<>
                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" role="switch" className="accent-primary" checked={c.bought} onChange={(e) => setBought(it.id, e.target.checked)} />{t("C-CLM-04")}</label>
                        {c.bought && <Button size="sm" variant="outline" onClick={() => setDetailsFor(it)}><Receipt />{t(d ? "C-BUY-02" : "C-BUY-01")}</Button>}
                        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => (c.bought || it.privateFor ? setConfirmRelease(it) : release(it))}>{t("C-CLM-05")}</Button>
                      </>} />
                  );
              };
              const toBuy = entries.filter((x) => !x.c.bought);
              const done = entries.filter((x) => x.c.bought);
              return (
                <div className="flex flex-col gap-2">
                  {toBuy.length > 0 && <ul className="flex flex-col gap-2" aria-label={t("C-CLM-29")}>{toBuy.map(render)}</ul>}
                  {done.length > 0 && <>
                    <h3 className="text-muted-foreground mt-1 text-xs font-semibold tracking-wide uppercase">{t("C-CLM-28", { n: done.length })}</h3>
                    <ul className="flex flex-col gap-2" aria-label={t("C-CLM-28", { n: done.length })}>{done.map(render)}</ul>
                  </>}
                </div>
              );
            })()}
          </PersonSection>
        );
      })}
      {tombs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {tombs.map((tb) => (
            <ItemBlock key={tb.id} title={tb.title} dim meta={<p className="text-muted-foreground text-sm">{t("C-CLM-11", { whose: possessive(tb.recipientName) })}</p>}
              actions={<Button size="sm" variant="ghost" onClick={() => ctx.update((s) => ({ ...s, tombstones: s.tombstones.filter((x) => x.id !== tb.id) }))}>{t("C-CLM-12")}</Button>} />
          ))}
        </ul>
      )}
      {confirmRelease && (() => {
        const name = nameOf(ctx, confirmRelease.ownerId);
        return (
          <Confirm title={t("C-CLM-19")}
            body={t(confirmRelease.privateFor ? "C-CLM-21" : "C-CLM-20", { whose: possessive(name) })}
            action={t("C-CLM-26", { name })} cancel={t("C-CLM-27", { name })} destructive
            onCancel={() => setConfirmRelease(null)} onConfirm={() => { release(confirmRelease); setConfirmRelease(null); }} />
        );
      })()}
      {detailsFor && (
        <PurchaseForm it={detailsFor} initial={ctx.s.claims.find((c) => c.itemId === detailsFor.id && c.claimerId === ctx.me.id)?.details}
          onClose={() => setDetailsFor(null)} onSave={(details) => { setClaim(detailsFor.id, { details }); setDetailsFor(null); toast(t("C-BUY-10")); }} />
      )}
      {offFor && <OffListForm recipientId={offFor} onClose={() => setOffFor(null)} />}
    </section>
  );
}

/** What I bought, where, for how much (PR-009). Only the claimer ever sees it. */
function PurchaseForm({ it, initial, onClose, onSave }: { it: PItem; initial?: PurchaseDetails; onClose: () => void; onSave: (d: PurchaseDetails) => void }) {
  const ctx = useG();
  // Starts empty, with example text as placeholders only (TPM comment P2: nothing to delete first).
  const [d, setD] = React.useState<PurchaseDetails>(initial ?? { url: "", store: "", order: "", amount: "" });
  const [err, setErr] = React.useState("");
  const field = (k: keyof PurchaseDetails) => ({ value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setD({ ...d, [k]: e.target.value }); if (k === "amount") setErr(""); } });
  const save = () => {
    const amount = d.amount.trim().replace(/^[\s$£€¥]+/, ""); // a typed currency sign is fine; anything else isn't
    if (amount && !/^\d+(\.\d{1,2})?$/.test(amount)) { setErr(t("C-BUY-11")); document.getElementById("buy-amount")?.focus(); return; }
    onSave({ url: d.url.trim(), store: d.store.trim(), order: d.order.trim(), amount });
  };
  return (
    <Sheet centered title={t("C-BUY-03")} onClose={onClose}>
      <p className="text-sm font-medium">{it.title}</p>
      <p className="text-muted-foreground text-xs">{t("C-BUY-09")}</p>
      <div className="flex flex-col gap-1.5"><Label htmlFor="buy-url">{t("C-BUY-04")}</Label><Input id="buy-url" type="url" inputMode="url" placeholder={t("C-BUY-14")} {...field("url")} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="buy-store">{t("C-BUY-05")}</Label><Input id="buy-store" maxLength={80} placeholder={t("C-BUY-06")} {...field("store")} /></div>
      <div className="flex flex-col gap-1.5"><Label htmlFor="buy-order">{t("C-BUY-07")}</Label><Input id="buy-order" maxLength={80} placeholder={t("C-BUY-15")} {...field("order")} /></div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="buy-amount">{t("C-BUY-08", { currency: ctx.currency })}</Label>
        <Input id="buy-amount" inputMode="decimal" placeholder={t("C-BUY-16")} aria-invalid={!!err} aria-describedby="buy-amount-err" {...field("amount")} />
        <FieldError id="buy-amount-err">{err}</FieldError>
      </div>
      <Button onClick={save}>{t("C-ITEM-19")}</Button>
    </Sheet>
  );
}
