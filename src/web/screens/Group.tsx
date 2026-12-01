// Inside a group: Sections 2–4 as PREVIEW screens (UI_INTERACTION_MAPS §2.0, UI_TASK_MAP §5).
// The frame (group switcher, Invite, People, tabs) is real; the items and claims are sample data kept in
// this browser (src/web/preview/store.ts) so the TPM can walk every mapped step and comment on it.
import * as React from "react";
import { toast } from "sonner";
import { Gift, Link2, Plus, RotateCcw, Share2, Star, Trash2, Users, X } from "lucide-react";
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
import { canSee, daysLeft, fairShare, newId, usePreview, type Person, type PItem, type PreviewState } from "../preview/store";

type Ctx = {
  groupId: string; tab: GroupTab; people: Person[]; me: Person; byId: Map<string, Person>;
  s: PreviewState; update: (fn: (s: PreviewState) => PreviewState) => void;
  open: (sheet: GroupSheet, itemId?: string) => void; close: () => void;
};
const C = React.createContext<Ctx | null>(null);
const useG = () => React.useContext(C)!;
const nameOf = (ctx: Ctx, id: string) => ctx.byId.get(id)?.displayName ?? "?";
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
    return <main className="mx-auto w-full max-w-[560px] px-4 py-6"><Card aria-busy="true"><CardContent><div className="bg-muted h-24 animate-pulse rounded-md" /></CardContent></Card></main>;
  }
  const ctx: Ctx = {
    groupId, tab, people, me: mePerson, byId: new Map(people.map((p) => [p.id, p])), s: state, update,
    open: (sh, id) => navigate(groupPath(groupId, tab, sh, id)),
    close: () => navigate(groupPath(groupId, tab)),
  };
  return (
    <C.Provider value={ctx}>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-4 pb-28">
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
    <nav aria-label="Group" className="bg-card fixed inset-x-0 bottom-0 z-40 border-t">
      <div className="mx-auto grid max-w-[560px] grid-cols-3">
        {tabs.map(([k, id]) => (
          <button key={k} type="button" aria-current={ctx.tab === k ? "page" : undefined} onClick={() => navigate(groupPath(ctx.groupId, k))}
            className={cn("h-14 text-sm font-medium", ctx.tab === k ? "text-foreground border-t-2 border-[var(--brand)]" : "text-muted-foreground")}>
            {t(id)}
          </button>
        ))}
      </div>
    </nav>
  );
}

/** A panel that slides up from the bottom (shadcn Sheet stand-in). Its h2 names the screen for comments. */
function Sheet({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={title} data-screen-sheet=""
        className="bg-card text-card-foreground flex max-h-[90vh] w-full max-w-[560px] flex-col gap-4 overflow-y-auto rounded-t-xl p-4 pb-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label={t("C-SHEET-01")}><X /></Button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Confirm({ title, body, action, destructive, onConfirm, onCancel }: {
  title: string; body: string; action: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/40 p-4">
      <section role="alertdialog" aria-modal="true" aria-label={title} data-screen-sheet="" className="bg-card flex w-full max-w-[400px] flex-col gap-3 rounded-xl p-5 shadow-2xl">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{body}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>{t("C-LIST-19")}</Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm} autoFocus>{action}</Button>
        </div>
      </section>
    </div>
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
  const mine = ctx.s.items.filter((i) => i.ownerId === ctx.me.id);
  const active = mine.filter((i) => i.status === "active");
  const removed = mine.filter((i) => i.status === "removed");
  const lastSeason = mine.filter((i) => i.status === "lastseason");
  const [confirm, setConfirm] = React.useState<{ kind: "remove" | "forever"; item: PItem } | null>(null);
  const set = (id: string, patch: Partial<PItem>) => ctx.update((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t("C-LIST-01")}</h1>
        <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
      </div>
      {active.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-2 py-6 text-center">
          <Gift className="text-brand size-8" aria-hidden />
          <h2 className="font-semibold">{t("C-LIST-03")}</h2>
          <p className="text-muted-foreground text-sm">{t("C-LIST-04")}</p>
          <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
        </CardContent></Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {active.map((it) => (
            <li key={it.id}><Card><CardContent className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-medium break-words">{it.title}</h3>
                  <p className="text-muted-foreground text-xs">{t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")} · {it.visibility === "everyone" ? t("C-LIST-06") : t("C-LIST-07", { names: listNames(it.visibleTo.map((id) => nameOf(ctx, id))) })}</p>
                </div>
                <Button size="icon" variant="ghost" aria-pressed={it.starred} aria-label={t("C-LIST-05")} title={t("C-LIST-05")} onClick={() => set(it.id, { starred: !it.starred })}>
                  <Star className={cn(it.starred && "fill-[var(--brand)] text-[var(--brand)]")} />
                </Button>
              </div>
              {it.notes && <p className="text-sm">{it.notes}</p>}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => ctx.open("edit", it.id)}>{t("C-LIST-08")}</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "remove", item: it })}><Trash2 />{t("C-LIST-09")}</Button>
              </div>
            </CardContent></Card></li>
          ))}
        </ul>
      )}
      {removed.length > 0 && (
        <details className="rounded-md border p-3" open>
          <summary className="cursor-pointer text-sm font-semibold">{t("C-LIST-10")}</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {removed.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 opacity-70">
                <span className="text-sm">{it.title} <span className="text-muted-foreground text-xs">· {t("C-LIST-24", { n: daysLeft(it) })}</span></span>
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { set(it.id, { status: "active", removedAt: null }); toast(t("C-LIST-21")); }}>{t("C-LIST-11")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "forever", item: it })}>{t("C-LIST-12")}</Button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {lastSeason.length > 0 && (
        <details className="rounded-md border p-3">
          <summary className="cursor-pointer text-sm font-semibold">{t("C-LIST-13")}</summary>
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
    const data = { title: title.trim(), mode, links: cleanLinks, description: description.trim(), notes: notes.trim(), visibility, visibleTo: visibility === "some" ? visibleTo : [], starred, updatedAt: Date.now() } as const;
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
          <label key={m} className={cn("flex cursor-pointer flex-col gap-1 rounded-md border p-3 text-sm", mode === m && "border-[var(--brand)] ring-1 ring-[var(--brand)]")}>
            <span className="flex items-center gap-2 font-medium"><input type="radio" name="item-mode" checked={mode === m} onChange={() => setMode(m)} className="accent-[var(--brand)]" />{t(m === "exact" ? "C-ITEM-05" : "C-ITEM-06")}</span>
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
          className="border-input w-full rounded-md border bg-transparent px-3 py-2 text-base" />
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">{t("C-ITEM-15")}</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="item-vis" checked={visibility === "everyone"} onChange={() => setVisibility("everyone")} className="accent-[var(--brand)]" />{t("C-ITEM-16")}</label>
        <label className="flex items-center gap-2 text-sm"><input id="item-vis-some" type="radio" name="item-vis" checked={visibility === "some"} onChange={() => setVisibility("some")} className="accent-[var(--brand)]" />{t("C-ITEM-17")}</label>
        {visibility === "some" && (
          <div className="ml-6 grid grid-cols-2 gap-1.5" aria-describedby="item-people-err">
            {others.map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-[var(--brand)]" checked={visibleTo.includes(p.id)}
                  onChange={(e) => { setVisibleTo(e.target.checked ? [...visibleTo, p.id] : visibleTo.filter((x) => x !== p.id)); setErrors((x) => ({ ...x, people: "" })); }} />
                {p.displayName}
              </label>
            ))}
          </div>
        )}
        <FieldError id="item-people-err">{errors.people}</FieldError>
      </fieldset>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[var(--brand)]" checked={starred} onChange={(e) => setStarred(e.target.checked)} /><Star className="size-4" aria-hidden />{t("C-ITEM-18")}</label>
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
    const fs = fairShare(ctx.s, ctx.people, it, ctx.me.id);
    if (fs.breach) setWarn(fs); else doClaim();
  };
  if (it.status === "removed") return <p className="text-muted-foreground text-sm">{t("C-ALL-06", { name: owner })}</p>;
  if (claim) return <p className="text-muted-foreground text-sm">{claim.claimerId === ctx.me.id ? t("C-ALL-05") : t("C-ALL-04", { name: nameOf(ctx, claim.claimerId) })}</p>;
  return (
    <>
      <Button size="sm" onClick={tryClaim}>{t("C-ALL-03")}</Button>
      {warn && (
        <Confirm title={t("C-ALL-08")} body={t("C-ALL-09", { mine: warn.mine, name: owner, total: warn.total, waiting: warn.waiting })}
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
      <h1 className="text-xl font-semibold">{t("C-ALL-01")}</h1>
      {others.map((p) => {
        const items = ctx.s.items
          .filter((i) => i.ownerId === p.id && (i.status === "active" || i.status === "removed") && canSee(i, ctx.me.id))
          .sort((a, b) => Number(b.starred) - Number(a.starred));
        return (
          <Card key={p.id}><CardContent className="flex flex-col gap-2">
            <h2 className="font-semibold">{p.displayName}</h2>
            {items.length === 0 ? <p className="text-muted-foreground text-sm">{t("C-ALL-02", { name: p.displayName })}</p> : (
              <ul className="flex flex-col divide-y">
                {items.map((it) => {
                  const taken = it.status === "removed" || ctx.s.claims.some((c) => c.itemId === it.id && c.claimerId !== ctx.me.id);
                  return (
                    <li key={it.id} className={cn("flex flex-wrap items-center justify-between gap-2 py-2", taken && "opacity-60")}>
                      <button type="button" className="min-w-0 text-left text-sm underline-offset-2 hover:underline" onClick={() => ctx.open("item", it.id)}>
                        {it.starred && <Star className="mr-1 inline size-3.5 fill-[var(--brand)] text-[var(--brand)]" aria-label={t("C-LIST-05")} />}{it.title}
                      </button>
                      <ClaimLine it={it} />
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent></Card>
        );
      })}
    </section>
  );
}

function ItemDetails({ itemId }: { itemId: string }) {
  const ctx = useG();
  const it = ctx.s.items.find((i) => i.id === itemId && canSee(i, ctx.me.id));
  const { close } = ctx;
  React.useEffect(() => { if (!it) close(); }, [it, close]);
  if (!it) return null;
  return (
    <Sheet title={it.title} onClose={ctx.close}>
      <p className="text-muted-foreground text-sm">{t("C-ALL-14", { name: nameOf(ctx, it.ownerId) })} · {t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")}{it.starred ? ` · ★ ${t("C-LIST-05")}` : ""}</p>
      {it.description && <p className="text-sm">{it.description}</p>}
      {it.notes && <p className="text-sm">{it.notes}</p>}
      <div className="flex flex-col gap-2">
        {it.links.map((l, i) => <Button key={i} variant="outline" asChild><a href={l} target="_blank" rel="noopener noreferrer"><Link2 />{t("C-ALL-07")}{it.links.length > 1 ? ` ${i + 1}` : ""}</a></Button>)}
      </div>
      {it.ownerId !== ctx.me.id && <div className="flex items-center gap-2"><ClaimLine it={it} /></div>}
    </Sheet>
  );
}

// ---------- My claims (T-35 to T-40) ----------

function ClaimsTab() {
  const ctx = useG();
  const mine = ctx.s.claims.filter((c) => c.claimerId === ctx.me.id)
    .map((c) => ({ c, it: ctx.s.items.find((i) => i.id === c.itemId)! })).filter((x) => x.it);
  const byOwner = new Map<string, typeof mine>();
  for (const x of mine) byOwner.set(x.it.ownerId, [...(byOwner.get(x.it.ownerId) ?? []), x]);
  const owners = [...byOwner.keys()].sort((a, b) => nameOf(ctx, a).localeCompare(nameOf(ctx, b))); // sorted by recipient (FR-5.3)
  const tombs = ctx.s.tombstones.filter((tb) => tb.claimerId === ctx.me.id);
  const setClaim = (itemId: string, patch: Partial<{ bought: boolean; seenUpdateAt: number }>) =>
    ctx.update((s) => ({ ...s, claims: s.claims.map((c) => (c.itemId === itemId && c.claimerId === ctx.me.id ? { ...c, ...patch } : c)) }));
  const release = (itemId: string) => { ctx.update((s) => ({ ...s, claims: s.claims.filter((c) => !(c.itemId === itemId && c.claimerId === ctx.me.id)) })); toast(t("C-CLM-15")); };
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold">{t("C-CLM-01")}</h1>
      {!mine.length && !tombs.length && <p className="text-muted-foreground text-sm">{t("C-CLM-02")}</p>}
      {owners.map((ownerId) => {
        const name = nameOf(ctx, ownerId);
        const sample = byOwner.get(ownerId)![0]!.it;
        const recipientItems = ctx.s.items.filter((i) => i.ownerId === ownerId && i.status === "active");
        const claimed = new Set(ctx.s.claims.map((c) => c.itemId));
        const available = recipientItems.filter((i) => !claimed.has(i.id)).length;
        const nudge = fairShare(ctx.s, ctx.people, sample, ctx.me.id);
        const showNudge = available < nudge.waiting && nudge.waiting > 0;
        return (
          <Card key={ownerId}><CardContent className="flex flex-col gap-2">
            <h2 className="font-semibold">{t("C-CLM-03", { name })}</h2>
            {showNudge && (
              <div role="status" className="preview-nudge rounded-md p-3 text-sm">
                <p className="font-semibold">{t("C-CLM-13")}</p>
                <p>{t("C-CLM-14", { name, waiting: nudge.waiting })}</p>
              </div>
            )}
            <ul className="flex flex-col divide-y">
              {byOwner.get(ownerId)!.map(({ c, it }) => {
                const updated = it.updatedAt > c.seenUpdateAt && it.status === "active";
                return (
                  <li key={it.id} className="flex flex-col gap-1.5 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn("text-sm font-medium", it.status === "removed" && "opacity-60")}>{it.title}</span>
                      {updated && <Badge>{t("C-CLM-06")}</Badge>}
                      {it.status === "removed" && <Badge variant="outline">{t("C-CLM-09", { name })}</Badge>}
                    </div>
                    {updated && <p className="text-sm">{t("C-CLM-07", { name })} <Button size="sm" variant="ghost" onClick={() => setClaim(it.id, { seenUpdateAt: Date.now() })}>{t("C-CLM-08")}</Button></p>}
                    {it.status === "removed" && <p className="text-muted-foreground text-sm">{t("C-CLM-10", { name })}</p>}
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" role="switch" className="accent-[var(--brand)]" checked={c.bought} onChange={(e) => setClaim(it.id, { bought: e.target.checked })} />{t("C-CLM-04")}</label>
                      <Button size="sm" variant="ghost" onClick={() => release(it.id)}>{t("C-CLM-05")}</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent></Card>
        );
      })}
      {tombs.map((tb) => (
        <Card key={tb.id}><CardContent className="flex flex-wrap items-center justify-between gap-2 opacity-70">
          <span className="text-sm"><span className="font-medium">{tb.title}</span> · {t("C-CLM-11", { name: tb.recipientName })}</span>
          <Button size="sm" variant="ghost" onClick={() => ctx.update((s) => ({ ...s, tombstones: s.tombstones.filter((x) => x.id !== tb.id) }))}>{t("C-CLM-12")}</Button>
        </CardContent></Card>
      ))}
    </section>
  );
}
