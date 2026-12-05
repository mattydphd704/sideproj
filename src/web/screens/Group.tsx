// Inside a group: My list, Everyone and My claims, for real (UI_INTERACTION_MAPS §3–§6; MVP M5–M12).
// Everything is saved on the server, which decides what each person may see (privacy, glossary Part D).
// Freshness (G50): your own changes show at once; the latest loads on every tab switch; others' changes
// appear within 5 seconds while the screen is open (a one-row "anything changed?" check, ADR-07).
import * as React from "react";
import { toast } from "sonner";
import { ChevronDown, ExternalLink, Gift, ImageIcon, KeyRound, Link2, Lock, LogOut, Pencil, Plus, Share2, Star, Trash2, UserPlus, Users, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { NativeSelect } from "../components/ui/native-select";
import { FieldError, toastUnexpected } from "../components/common";
import { PinBlock, firstPinProblem, type PinValues } from "../components/PinBlock";
import { t, type CopyId } from "../copy";
import {
  accountApi, api, ApiError, listsApi, type ClaimItem, type Everyone, type EveryoneItem, type ItemInput, type Me, type Members, type MyClaims, type MyItem, type MyItems,
} from "../lib/api";
import { groupPath, lastGroup, navigate, type GroupSheet, type GroupTab } from "../lib/router";
import { cn } from "../lib/utils";

type Person = { id: string; displayName: string; joined: boolean; me: boolean };
type Data = { list: MyItems | null; everyone: Everyone | null; claims: MyClaims | null; failed: GroupTab | null };
type Ctx = {
  groupId: string; tab: GroupTab; people: Person[]; me: Person; byId: Map<string, Person>;
  data: Data; reload: () => Promise<void>; setData: React.Dispatch<React.SetStateAction<Data>>;
  open: (sheet: GroupSheet, itemId?: string) => void; close: () => void;
};
const C = React.createContext<Ctx | null>(null);
const useG = () => React.useContext(C)!;
const nameOf = (ctx: Ctx, id: string) => ctx.byId.get(id)?.displayName ?? "?";
/** "Adam's", "Christina & Kids'" (GR-14). */
export const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);
const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const listNames = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const REFRESH_MS = 5000; // G50: others' changes within 5 seconds

export function Group({ groupId, tab, sheet, itemId }: { groupId: string; tab: GroupTab; sheet: GroupSheet | null; itemId: string | null }) {
  const [me, setMe] = React.useState<Me | null>(null);
  const [members, setMembers] = React.useState<Members | null>(null);
  const [data, setData] = React.useState<Data>({ list: null, everyone: null, claims: null, failed: null });
  const version = React.useRef<number | null>(null);
  const tabRef = React.useRef(tab);
  tabRef.current = tab;

  const loadMembers = React.useCallback(async () => { setMembers(await api.members(groupId)); }, [groupId]);
  /** Loads what the current tab shows (and the people, who may have changed). */
  const reload = React.useCallback(async () => {
    const which = tabRef.current;
    try {
      const [, d] = await Promise.all([
        loadMembers(),
        which === "list" ? listsApi.myItems(groupId) : which === "everyone" ? listsApi.everyone(groupId) : listsApi.myClaims(groupId),
      ]);
      version.current = d.version;
      setData((x) => ({ ...x, failed: null, [which === "list" ? "list" : which === "everyone" ? "everyone" : "claims"]: d }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) { navigate("/", true); return; }
      setData((x) => ({ ...x, failed: which }));
    }
  }, [groupId, loadMembers]);

  React.useEffect(() => {
    let cancelled = false; // a screen that has closed must not navigate (BUG-005)
    (async () => {
      try {
        const m = await api.me();
        if (cancelled) return;
        if (!m.groups.some((g) => g.id === groupId)) { navigate("/", true); return; }
        lastGroup.set(groupId);
        setMe(m);
      } catch (e) { if (!cancelled) toastUnexpected(e); }
    })();
    return () => { cancelled = true; };
  }, [groupId]);

  // The latest on every tab switch (G50).
  React.useEffect(() => { if (me) void reload(); }, [me, tab, reload]);

  // Others' changes within 5 seconds while the screen is visible; at once when it becomes visible again.
  React.useEffect(() => {
    if (!me) return;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const v = (await listsApi.version(groupId)).version;
        if (version.current !== null && v !== version.current) await reload();
      } catch { /* a missed check is retried in 5 seconds */ }
    };
    const timer = window.setInterval(() => void check(), REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void reload(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [me, groupId, reload]);

  React.useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);

  const g = me?.groups.find((x) => x.id === groupId);
  const people = members?.members ?? null;
  const mePerson = people?.find((p) => p.me);
  if (!g || !members || !people || !mePerson) {
    return <main className="mx-auto w-full max-w-[560px] px-5 py-6"><Card aria-busy="true"><CardContent><div className="bg-muted h-24 animate-pulse rounded-md" /></CardContent></Card></main>;
  }
  const ctx: Ctx = {
    groupId, tab, people, me: mePerson, byId: new Map(people.map((p) => [p.id, p])), data, reload, setData,
    open: (sh, id) => navigate(groupPath(groupId, tab, sh, id)),
    close: () => navigate(groupPath(groupId, tab)),
  };
  return (
    <C.Provider value={ctx}>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-5 pt-4 pb-28">
        <TopBar me={me!} groupName={g.name} memberName={g.member.displayName} count={people.length} creator={members.iAmCreator} />
        {tab === "list" && <ListTab />}
        {tab === "everyone" && <EveryoneTab />}
        {tab === "claims" && <ClaimsTab />}
      </main>
      <TabBar />
      {sheet === "add" && <ItemForm />}
      {sheet === "edit" && itemId && <ItemForm itemId={itemId} />}
      {sheet === "item" && itemId && <ItemDetails itemId={itemId} />}
      {sheet === "invite" && <InviteSheet groupName={g.name} url={members.group.inviteUrl} />}
      {sheet === "share" && <InviteSheet groupName={g.name} url={members.group.inviteUrl} title={t("C-SET-19")} />}
      {sheet === "people" && <PeopleSheet groupName={g.name} code={members.group.code} />}
      {sheet === "add-people" && members.iAmCreator && <AddPeopleSheet onSaved={() => void reload()} />}
      {sheet === "set-pin" && <SetPinSheet />}
      <FirstAddPrompt creator={members.iAmCreator} alone={people.length === 1} sheetOpen={!!sheet} groupId={groupId} />
    </C.Provider>
  );
}

// ---------- Frame: group switcher, Invite, People, tabs (T-10 to T-13) ----------

function TopBar({ me, groupName, memberName, count, creator }: { me: Me; groupName: string; memberName: string; count: number; creator: boolean }) {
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
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => ctx.open("people")} aria-label={`${t("C-GRP-05", { n: count })}: ${groupName}`}><Users />{t("C-GRP-05", { n: count })}</Button>
          {/* §7.2: only the group's creator adds names. */}
          {creator && <Button size="icon" variant="ghost" onClick={() => ctx.open("add-people")} aria-label={t("C-SET-12")} title={t("C-SET-12")}><UserPlus /></Button>}
        </div>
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

/** A panel that slides up from the bottom, or sits in the middle (GR-10). Its h2 names the screen for comments. */
/**
 * BUG-013 (TPM, 2026-12-02, "lock + confirm"): a form sheet never closes on a tap outside it.
 * Only Save or the X (or Esc) closes it, and if something was typed it asks first (C-SHEET-02 to 05).
 * Read-only sheets (Invite, People, item details) still close on an outside tap.
 */
function Sheet({ title, children, onClose, centered, form, dirty }: {
  title: string; children: React.ReactNode; onClose: () => void; centered?: boolean; form?: boolean; dirty?: boolean;
}) {
  const [asking, setAsking] = React.useState(false);
  const requestClose = React.useCallback(() => { if (form && dirty) setAsking(true); else onClose(); }, [form, dirty, onClose]);
  React.useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (asking) setAsking(false); else requestClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [requestClose, asking]);
  return (
    <div className={cn("fixed inset-0 z-50 flex justify-center bg-black/40", centered ? "items-center p-4" : "items-end")} onClick={form ? undefined : onClose}>
      <section role="dialog" aria-modal="true" aria-label={title} data-screen-sheet=""
        className={cn("bg-card text-card-foreground flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto p-5 shadow-2xl",
          centered ? "max-w-[440px] rounded-2xl" : "max-w-[560px] rounded-t-2xl pb-8")}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-[1.375rem] leading-tight font-semibold">{title}</h2>
          <Button size="icon" variant="ghost" onClick={requestClose} aria-label={t("C-SHEET-01")}><X /></Button>
        </div>
        <SheetClose.Provider value={requestClose}>{children}</SheetClose.Provider>
      </section>
      {asking && (
        <Confirm title={t("C-SHEET-02")} body={t("C-SHEET-03")} action={t("C-SHEET-05")} cancel={t("C-SHEET-04")} destructive
          onConfirm={() => { setAsking(false); onClose(); }} onCancel={() => setAsking(false)} />
      )}
    </div>
  );
}
/** Lets a button inside a form sheet (e.g. "Not now") close it through the same discard check. */
const SheetClose = React.createContext<() => void>(() => {});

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

/** Picture spot on My list (auto-fill later, PR-002). Everyone and My claims show no picture in the list (P4-2). */
function Thumb() {
  return (
    <div role="img" aria-label={t("C-ITEM-27")} title={t("C-ITEM-27")}
      className="bg-surface text-muted-foreground flex size-16 shrink-0 flex-col items-center justify-center rounded-md">
      <ImageIcon className="size-5" aria-hidden />
    </div>
  );
}

/** Each link, shown on every view of the item as its site name, clickable (G51). */
function Links({ links }: { links: string[] }) {
  if (!links.length) return null;
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {links.map((l, i) => (
        <a key={i} href={l} target="_blank" rel="noopener noreferrer" className="text-primary inline-flex items-center gap-1 underline-offset-2 hover:underline">
          {hostOf(l) || l}<ExternalLink className="size-3.5" aria-hidden />
        </a>
      ))}
    </p>
  );
}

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

/** One item, clearly separated (GR-9): a prominent name, details, then its actions in their own strip. */
function ItemBlock({ title, onOpen, starred, badges, meta, actions, dim, thumb, motionId }: {
  title: string; onOpen?: () => void; starred?: boolean; badges?: React.ReactNode; meta?: React.ReactNode;
  actions?: React.ReactNode; dim?: boolean; thumb?: React.ReactNode; motionId?: string;
}) {
  const name = (
    <span className="text-primary text-base font-bold leading-snug break-words">
      {starred && <Star className="mr-1 inline size-4 fill-[var(--brand)] align-[-2px] text-[var(--brand)]" aria-label={t("C-LIST-05")} />}{title}
    </span>
  );
  return (
    // BUG-014: a tap anywhere on the block opens the details, except on its own links and buttons.
    // The title stays a real button, so keyboard and screen-reader users open it the same way as before.
    <li className={cn("item-block bg-card rounded-lg border", dim && "opacity-60", onOpen && "cursor-pointer")} data-motion-id={motionId}
      onClick={onOpen ? (e) => { if (!(e.target as HTMLElement).closest("a, button, input, label, textarea, select, [role=button]")) onOpen(); } : undefined}>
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

/** Dev comment C2 (round P5, re-opened): a secret item says so on the item itself. */
function SecretNote() {
  return <p className="text-muted-foreground flex items-center gap-1 text-xs"><Lock className="size-3.5" aria-hidden />{t("C-ALL-18")}</p>;
}

function Loading() {
  return <ul aria-busy="true" className="flex flex-col gap-2">{[0, 1].map((i) => <li key={i} className="bg-muted h-24 animate-pulse rounded-lg" />)}</ul>;
}
function LoadFailed({ id }: { id: CopyId }) {
  const ctx = useG();
  return (
    <Card><CardContent className="flex flex-col items-center gap-3 py-4 text-center">
      <p className="text-sm">{t(id)}</p>
      <Button variant="outline" onClick={() => void ctx.reload()}>{t("C-LIST-26")}</Button>
    </CardContent></Card>
  );
}

function InviteSheet({ groupName, url, title }: { groupName: string; url: string; title?: string }) {
  const ctx = useG();
  const canShare = typeof navigator.share === "function";
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast(t("C-INV-05")); } catch { toast(url); } };
  return (
    <Sheet title={title ?? t("C-INV-01")} onClose={ctx.close}>
      <p className="text-sm">{t("C-INV-02", { groupName })}</p>
      <p className="bg-muted rounded-md px-3 py-2 font-mono text-sm break-all">{url}</p>
      <div className="flex flex-col gap-2">
        {canShare && <Button onClick={() => void navigator.share({ title: groupName, url }).catch(() => {})}><Share2 />{t("C-INV-03")}</Button>}
        <Button variant={canShare ? "outline" : "default"} onClick={() => void copy()}><Link2 />{t("C-INV-04")}</Button>
      </div>
    </Sheet>
  );
}

function PeopleSheet({ groupName, code }: { groupName: string; code: string }) {
  const ctx = useG();
  const [confirmOut, setConfirmOut] = React.useState(false);
  /** §7.3: sign out of this group on this device only. */
  const signOut = async () => {
    setConfirmOut(false);
    try {
      await accountApi.signOut(ctx.groupId);
      if (lastGroup.get() === ctx.groupId) lastGroup.clear();
      toast(t("C-OUT-05", { groupName }));
      navigate("/", true);
    } catch (e) { toastUnexpected(e); }
  };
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
      <div className="flex flex-col gap-2 border-t pt-3">
        <Button variant="outline" onClick={() => ctx.open("set-pin")}><KeyRound />{t("C-RST-10")}</Button>
        <Button variant="ghost" onClick={() => setConfirmOut(true)}><LogOut />{t("C-OUT-01", { groupName })}</Button>
      </div>
      {confirmOut && (
        <Confirm title={t("C-OUT-02", { groupName })} body={t("C-OUT-03", { code })} action={t("C-OUT-04")}
          onCancel={() => setConfirmOut(false)} onConfirm={() => void signOut()} />
      )}
    </Sheet>
  );
}

/** §7.4 A: a new PIN on a device where you're still signed in; being signed in is the proof. */
function SetPinSheet() {
  const ctx = useG();
  const [values, setValues] = React.useState<PinValues>({ pin: "", pin2: "", hint: "" });
  const [submitted, setSubmitted] = React.useState(false);
  const [serverHint, setServerHint] = React.useState<string | undefined>();
  const [busy, setBusy] = React.useState(false);
  const save = async () => {
    setSubmitted(true);
    const p = firstPinProblem(values);
    if (p) { document.getElementById(p)?.focus(); return; }
    setBusy(true);
    try {
      await accountApi.setPin(ctx.groupId, values.pin, values.hint.trim() || undefined);
      toast(t("C-RST-11")); ctx.close();
    } catch (e) {
      if (e instanceof ApiError && e.code === "validation") setServerHint(e.message); else toastUnexpected(e);
    } finally { setBusy(false); }
  };
  return (
    <Sheet form dirty={!!(values.pin || values.pin2 || values.hint)} title={t("C-RST-10")} onClose={ctx.close}>
      <PinBlock values={values} onChange={setValues} submitted={submitted} serverHintError={serverHint} />
      <Button onClick={() => void save()} disabled={busy}>{t(busy ? "C-ITEM-38" : "C-ITEM-19")}</Button>
    </Sheet>
  );
}

const PROMPT_KEY = (gid: string) => `gl-add-people-asked-${gid}`;

/** §7.2: the first time the creator opens the group while nobody else is in it, ask once on this device. */
function FirstAddPrompt({ creator, alone, sheetOpen, groupId }: { creator: boolean; alone: boolean; sheetOpen: boolean; groupId: string }) {
  const ctx = useG();
  React.useEffect(() => {
    if (!creator || !alone || sheetOpen) return;
    let asked = false;
    try { asked = localStorage.getItem(PROMPT_KEY(groupId)) === "1"; } catch {}
    if (!asked) ctx.open("add-people");
  }, [creator, alone, sheetOpen, groupId]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** §7.2: 5 name boxes, Add more, Next → Share the link. Names are saved "Not joined yet". */
function AddPeopleSheet({ onSaved }: { onSaved: () => void }) {
  const ctx = useG();
  const [names, setNames] = React.useState<string[]>(["", "", "", "", ""]);
  const [errors, setErrors] = React.useState<Record<number, string>>({});
  const [busy, setBusy] = React.useState(false);
  const remember = () => { try { localStorage.setItem(PROMPT_KEY(ctx.groupId), "1"); } catch {} };
  const notNow = () => { remember(); ctx.close(); };
  const next = async () => {
    if (!names.some((n) => n.trim())) { remember(); ctx.open("share"); return; }
    setBusy(true);
    try {
      const r = await accountApi.addPeople(ctx.groupId, names);
      remember();
      toast(t("C-SET-20", { n: r.added }));
      onSaved();
      ctx.open("share");
    } catch (e) {
      const f = e instanceof ApiError && typeof e.data.field === "string" ? /^names\.(\d+)$/.exec(e.data.field) : null;
      if (f) { const i = Number(f[1]); setErrors({ [i]: (e as ApiError).message }); document.getElementById(`person-${i}`)?.focus(); }
      else toastUnexpected(e);
    } finally { setBusy(false); }
  };
  return (
    <Sheet form dirty={names.some((n) => n.trim() !== "")} title={t("C-SET-10")} onClose={notNow}>
      <p className="text-sm">{t("C-SET-11")}</p>
      <div className="flex flex-col gap-2">
        {names.map((n, i) => (
          <div key={i} className="flex flex-col gap-1">
            <Label htmlFor={`person-${i}`} className="sr-only">{t("C-SET-13", { n: i + 1 })}</Label>
            <Input id={`person-${i}`} value={n} maxLength={30} placeholder={t("C-SET-13", { n: i + 1 })} autoComplete="off"
              aria-invalid={!!errors[i]} aria-describedby={`person-${i}-err`}
              onChange={(e) => { const x = [...names]; x[i] = e.target.value; setNames(x); setErrors({}); }} />
            <FieldError id={`person-${i}-err`}>{errors[i]}</FieldError>
          </div>
        ))}
      </div>
      {names.length < 20 && <Button size="sm" variant="ghost" className="self-start" onClick={() => setNames([...names, ...Array(Math.min(5, 20 - names.length)).fill("")])}><Plus />{t("C-SET-14")}</Button>}
      <div className="flex flex-col gap-2">
        <Button onClick={() => void next()} disabled={busy}>{t(busy ? "C-ITEM-38" : "C-SET-15")}</Button>
        <NotNowButton />
      </div>
    </Sheet>
  );
}

function NotNowButton() {
  const close = React.useContext(SheetClose);
  return <Button variant="ghost" onClick={close}>{t("C-SET-16")}</Button>;
}

// ---------- My list (T-20 to T-28) ----------

function ListTab() {
  const ctx = useG();
  const list = ctx.data.list;
  const [confirm, setConfirm] = React.useState<{ kind: "remove" | "forever"; item: MyItem } | null>(null);
  /** GR-13: instant, then saved; undone with a toast if saving fails. */
  const star = async (it: MyItem) => {
    const flip = (on: boolean) => ctx.setData((d) => d.list ? { ...d, list: { ...d.list, items: d.list.items.map((x) => (x.id === it.id ? { ...x, starred: on } : x)) } } : d);
    flip(!it.starred);
    try { await listsApi.star(it.id, !it.starred); await ctx.reload(); } catch (e) { flip(it.starred); toastUnexpected(e); }
  };
  const act = async (fn: () => Promise<unknown>, done: CopyId) => {
    try { await fn(); toast(t(done)); } catch (e) { if (!(e instanceof ApiError && e.status === 409)) toastUnexpected(e); }
    await ctx.reload();
  };
  const head = (
    <div className="flex items-center justify-between">
      <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-LIST-01")}</h1>
      <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
    </div>
  );
  if (!list) return <section className="flex flex-col gap-3">{head}{ctx.data.failed === "list" ? <LoadFailed id="C-LIST-25" /> : <Loading />}</section>;
  return (
    <section className="flex flex-col gap-3">
      {head}
      {list.items.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-2 py-6 text-center">
          <Gift className="text-primary size-8" aria-hidden />
          <h2 className="font-semibold">{t("C-LIST-03")}</h2>
          <p className="text-muted-foreground text-sm">{t("C-LIST-04")}</p>
          <Button onClick={() => ctx.open("add")}><Plus />{t("C-LIST-02")}</Button>
        </CardContent></Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.items.map((it) => (
            <ItemBlock key={it.id} title={it.title} starred={it.starred} thumb={<Thumb />}
              meta={<>
                <p className="text-muted-foreground text-xs">
                  {t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")} · {it.nobodyElse ? t("C-LIST-27")
                    : it.visibility === "everyone" ? t("C-LIST-06") : t("C-LIST-07", { names: listNames(it.visibleTo.map((id) => nameOf(ctx, id)).sort((x, y) => x.localeCompare(y))) })}
                </p>
                {it.notes && <p className="text-sm whitespace-pre-wrap">{it.notes}</p>}
                <Links links={it.links} />
              </>}
              actions={<>
                <Button size="sm" variant="outline" onClick={() => ctx.open("edit", it.id)}>{t("C-LIST-08")}</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "remove", item: it })}><Trash2 />{t("C-LIST-09")}</Button>
                <Button size="sm" variant="ghost" className="ml-auto" aria-pressed={it.starred} aria-label={t("C-LIST-05")} title={t("C-LIST-05")} onClick={() => void star(it)}>
                  <Star className={cn(it.starred && "fill-[var(--brand)] text-[var(--brand)]")} />{t("C-LIST-05")}
                </Button>
              </>} />
          ))}
        </ul>
      )}
      {list.removed.length > 0 && (
        <details className="bg-surface rounded-lg p-4" open>
          <summary className="cursor-pointer text-sm font-bold">{t("C-LIST-10")}</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {list.removed.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm opacity-70">{it.title}</span>
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => void act(() => listsApi.restore(it.id), "C-LIST-21")}>{t("C-LIST-11")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: "forever", item: it })}>{t("C-LIST-12")}</Button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {confirm?.kind === "remove" && (
        <Confirm title={t("C-LIST-15", { title: confirm.item.title })} body={t("C-LIST-16")} action={t("C-LIST-09")} destructive onCancel={() => setConfirm(null)}
          onConfirm={() => { const id = confirm.item.id; setConfirm(null); void act(() => listsApi.remove(id), "C-LIST-20"); }} />
      )}
      {confirm?.kind === "forever" && (
        <Confirm title={t("C-LIST-17", { title: confirm.item.title })} body={t("C-LIST-18")} action={t("C-LIST-12")} destructive onCancel={() => setConfirm(null)}
          onConfirm={() => { const id = confirm.item.id; setConfirm(null); void act(() => listsApi.deleteForever(id), "C-LIST-22"); }} />
      )}
    </section>
  );
}

const FIELD: Record<string, string> = { title: "title", links: "links", notes: "notes", visibleTo: "people" };

function ItemForm({ itemId }: { itemId?: string }) {
  const ctx = useG();
  const existing = itemId ? ctx.data.list?.items.find((i) => i.id === itemId) : undefined;
  const [base, setBase] = React.useState(existing);
  const [title, setTitle] = React.useState(existing?.title ?? "");
  const [mode, setMode] = React.useState<"exact" | "choice">(existing?.mode ?? "exact");
  const [links, setLinks] = React.useState<string[]>(existing?.links.length ? existing.links : [""]);
  const [notes, setNotes] = React.useState(existing?.notes ?? "");
  const [visibility, setVisibility] = React.useState<"everyone" | "some">(existing?.visibility ?? "everyone");
  const [visibleTo, setVisibleTo] = React.useState<string[]>(existing?.visibleTo ?? []);
  const [starred, setStarred] = React.useState(existing?.starred ?? false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const others = ctx.people.filter((p) => !p.me && p.joined); // only joined people can be chosen (FR-5.8)
  const snapshot = () => ({ title, mode, links: links.map((l) => l.trim()).filter(Boolean), notes, visibility, visibleTo, starred });
  const initial = React.useRef(JSON.stringify(snapshot())); // BUG-013: what "nothing typed yet" looks like
  const shownLinks = links.slice(0, mode === "exact" ? 1 : 5);
  const focusFirst = (e: Record<string, string>) => {
    const k = Object.keys(e).find((x) => e[x]);
    document.getElementById(k === "title" ? "item-title" : k === "links" ? "item-link-0" : k === "notes" ? "item-notes" : "item-vis-some")?.focus();
  };
  const fill = (it: MyItem) => {
    initial.current = JSON.stringify({ title: it.title, mode: it.mode, links: it.links, notes: it.notes ?? "", visibility: it.visibility, visibleTo: it.visibleTo, starred: it.starred });
    setBase(it); setTitle(it.title); setMode(it.mode); setLinks(it.links.length ? it.links : [""]); setNotes(it.notes ?? "");
    setVisibility(it.visibility); setVisibleTo(it.visibleTo); setStarred(it.starred);
  };
  const save = async () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = t("C-ITEM-23");
    if (visibility === "some" && !visibleTo.length) e.people = t("C-ITEM-24");
    setErrors(e);
    if (Object.keys(e).length) { focusFirst(e); return; }
    const body: ItemInput = {
      title: title.trim(), mode, links: shownLinks.map((l) => l.trim()).filter(Boolean), notes: notes.trim(),
      visibility, visibleTo: visibility === "some" ? visibleTo : [], starred, ...(base ? { expectedUpdatedAt: base.updatedAt } : {}),
    };
    setBusy(true);
    try {
      if (base) await listsApi.edit(base.id, body); else await listsApi.add(ctx.groupId, body);
      toast(t(base ? "C-ITEM-21" : "C-ITEM-20"));
      navigate(groupPath(ctx.groupId, "list"));
      await ctx.reload();
    } catch (err) {
      if (err instanceof ApiError && err.code === "validation" && typeof err.data.field === "string") {
        const k = FIELD[err.data.field] ?? "title";
        const next = { [k]: err.message };
        setErrors(next); focusFirst(next);
      } else if (err instanceof ApiError && err.code === "item_changed" && base) {
        toast(t("C-ITEM-37"));
        const latest = (await listsApi.myItems(ctx.groupId)).items.find((i) => i.id === base.id);
        if (latest) fill(latest);
      } else toastUnexpected(err);
    } finally { setBusy(false); }
  };
  return (
    <Sheet form dirty={JSON.stringify(snapshot()) !== initial.current} title={t(base ? "C-ITEM-02" : "C-ITEM-01")} onClose={ctx.close}>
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
            aria-label={i ? `${t(mode === "exact" ? "C-ITEM-09" : "C-ITEM-10")} ${i + 1}` : undefined}
            onChange={(e) => { const next = [...links]; next[i] = e.target.value; setLinks(next); setErrors((x) => ({ ...x, links: "" })); }} />
        ))}
        {mode === "choice" && shownLinks.length < 5 && (
          <Button size="sm" variant="ghost" className="self-start" onClick={() => setLinks([...shownLinks, ""])}><Plus />{t("C-ITEM-11")}</Button>
        )}
        <FieldError id="item-links-err">{errors.links}</FieldError>
        <p className="text-muted-foreground text-xs">{t("C-ITEM-22")}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="item-notes">{t("C-ITEM-13")}</Label>
        <textarea id="item-notes" rows={2} maxLength={500} value={notes} placeholder={t("C-ITEM-14")} aria-invalid={!!errors.notes} aria-describedby="item-notes-err"
          onChange={(e) => { setNotes(e.target.value); setErrors((x) => ({ ...x, notes: "" })); }}
          className="border-input bg-muted w-full rounded-md border px-3.5 py-2 text-base" />
        <FieldError id="item-notes-err">{errors.notes}</FieldError>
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
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={starred} onChange={(e) => setStarred(e.target.checked)} /><Star className="size-4" aria-hidden />{t("C-ITEM-18")}</label>
      {base && <p className="text-muted-foreground text-xs">{t("C-ITEM-25")}</p>}
      <Button onClick={() => void save()} disabled={busy}>{t(busy ? "C-ITEM-38" : "C-ITEM-19")}</Button>
    </Sheet>
  );
}

// ---------- Everyone (T-30 to T-34) ----------

/** The state line and "I'll get this" with the fair-share check (G45) and someone-was-faster (NFR-2). */
function ClaimLine({ it, ownerName }: { it: EveryoneItem; ownerName: string }) {
  const ctx = useG();
  const [warn, setWarn] = React.useState<{ mine: number; total: number } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const claim = async (ack: boolean) => {
    setBusy(true);
    try {
      await listsApi.claim(it.id, ack);
      setWarn(null); toast(t("C-ALL-13"));
    } catch (e) {
      if (e instanceof ApiError && e.code === "fair_share_warning") { setWarn({ mine: Number(e.data.mine), total: Number(e.data.total) }); setBusy(false); return; }
      setWarn(null);
      if (e instanceof ApiError && e.code === "already_claimed") toast(t("C-ALL-12"));
      else if (!(e instanceof ApiError && (e.code === "item_removed" || e.status === 404))) toastUnexpected(e);
    }
    setBusy(false);
    await ctx.reload();
  };
  if (it.state === "removed") return <p className="text-muted-foreground text-sm">{t("C-ALL-06", { name: ownerName })}</p>;
  if (it.state === "mine") return <p className="text-muted-foreground text-sm">{t("C-ALL-05")}</p>;
  if (it.state === "taken") return <p className="text-muted-foreground text-sm">{t("C-ALL-04", { name: it.by ?? "" })}</p>;
  return (
    <>
      <Button size="sm" disabled={busy} onClick={() => void claim(false)}>{t("C-ALL-03")}</Button>
      {warn && (
        <Confirm title={t("C-ALL-08")} body={t("C-ALL-09", { mine: warn.mine, whose: possessive(ownerName), total: warn.total })}
          action={t("C-ALL-10")} onCancel={() => setWarn(null)} onConfirm={() => void claim(true)} />
      )}
    </>
  );
}

function EveryoneTab() {
  const ctx = useG();
  const ev = ctx.data.everyone;
  const head = <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-ALL-01")}</h1>;
  if (!ev) return <section className="flex flex-col gap-3">{head}{ctx.data.failed === "everyone" ? <LoadFailed id="C-GRP-08" /> : <Loading />}</section>;
  return (
    <section className="flex flex-col gap-3">
      {head}
      {ev.people.map((p) => (
        <PersonSection key={p.id} id={p.id} name={p.displayName}>
          {p.items.length === 0 ? <p className="text-muted-foreground text-sm">{t("C-ALL-02", { whose: possessive(p.displayName) })}</p> : (
            <ul className="flex flex-col gap-2">
              {p.items.map((it) => (
                <ItemBlock key={it.id} title={it.title} starred={it.starred} dim={it.state === "taken" || it.state === "removed"} onOpen={() => ctx.open("item", it.id)}
                  badges={it.offList ? <Badge variant="outline">{t("C-ALL-16")}</Badge> : undefined}
                  meta={<>{it.offList && <SecretNote />}{it.notes && <p className="text-sm whitespace-pre-wrap">{it.notes}</p>}<Links links={it.links} /></>}
                  actions={<ClaimLine it={it} ownerName={p.displayName} />} />
              ))}
            </ul>
          )}
        </PersonSection>
      ))}
    </section>
  );
}

/** Item pop-up (§4.2): from Everyone and My claims. A gift icon stands in for the picture (P4-2). */
function ItemDetails({ itemId }: { itemId: string }) {
  const ctx = useG();
  const fromEveryone = ctx.data.everyone?.people.flatMap((p) => p.items.map((it) => ({ it, owner: p.displayName }))).find((x) => x.it.id === itemId);
  const fromClaims = ctx.data.claims?.people.flatMap((p) => p.items.map((it) => ({ it, owner: p.displayName }))).find((x) => x.it.id === itemId);
  const found = ctx.tab === "claims" ? fromClaims ?? fromEveryone : fromEveryone ?? fromClaims;
  const loaded = ctx.tab === "claims" ? !!ctx.data.claims : ctx.tab === "everyone" ? !!ctx.data.everyone : true;
  const { close } = ctx;
  const [editing, setEditing] = React.useState(false);
  React.useEffect(() => { if (loaded && !found) close(); }, [loaded, found, close]);
  if (!found) return null;
  const { it, owner } = found;
  // Dev comment C2: the giver can change an off-list gift's name, link and notes from here.
  if (editing && it.offList) {
    return <OffListForm whose={owner} edit={{ id: it.id, title: it.title, link: it.links[0] ?? "", notes: it.notes ?? "" }} onClose={() => setEditing(false)} />;
  }
  return (
    <Sheet centered title={it.title} onClose={ctx.close}>
      {/* Dev comment C3: no big empty picture box; a small icon by the "whose list" line. A real picture (B-019, PR-002) gets the full-width spot. */}
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="bg-surface text-primary flex size-10 shrink-0 items-center justify-center rounded-md">
          <Gift className="size-5" strokeWidth={1.75} />
        </div>
        <p className="text-muted-foreground text-sm">{t("C-ALL-14", { whose: possessive(owner) })}{it.starred ? ` · ★ ${t("C-LIST-05")}` : ""}</p>
      </div>
      {it.offList
        ? <p className="preview-nudge rounded-md p-3 text-sm">{t("C-OFF-02", { name: owner })}</p>
        : <p className="text-sm"><span className="font-medium">{t(it.mode === "exact" ? "C-ITEM-05" : "C-ITEM-06")}</span> · {t(it.mode === "exact" ? "C-ITEM-07" : "C-ITEM-08")}</p>}
      {it.notes && <p className="text-sm whitespace-pre-wrap">{it.notes}</p>}
      <div className="flex flex-col gap-2">
        {it.links.map((l, i) => <Button key={i} variant="outline" asChild><a href={l} target="_blank" rel="noopener noreferrer"><Link2 />{t("C-ALL-07")}{hostOf(l) ? ` · ${hostOf(l)}` : ""}</a></Button>)}
      </div>
      <p className="text-muted-foreground text-xs">{t("C-ALL-17")}</p>
      {"state" in it && <div className="flex items-center gap-2"><ClaimLine it={it} ownerName={owner} /></div>}
      {it.offList && <Button variant="outline" onClick={() => setEditing(true)}><Pencil />{t("C-LIST-08")}</Button>}
    </Sheet>
  );
}

// ---------- My claims (T-35 to T-41) ----------

/** "Add something not on [Name's] list" (FR-5.9): only the giver ever sees it. */
function OffListForm({ recipientId, whose, edit, onClose }: {
  recipientId?: string; whose?: string; edit?: { id: string; title: string; link: string; notes: string }; onClose: () => void;
}) {
  const ctx = useG();
  const name = whose ?? nameOf(ctx, recipientId ?? "");
  const [title, setTitle] = React.useState(edit?.title ?? "");
  const [link, setLink] = React.useState(edit?.link ?? "");
  const [notes, setNotes] = React.useState(edit?.notes ?? "");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const save = async () => {
    if (!title.trim()) { setErrors({ title: t("C-ITEM-23") }); document.getElementById("off-title")?.focus(); return; }
    setBusy(true);
    try {
      const body = { title: title.trim(), link: link.trim() || undefined, notes: notes.trim() || undefined };
      if (edit) await listsApi.editOffList(edit.id, { ...body, notes: notes.trim() });
      else await listsApi.offList(ctx.groupId, { recipientId: recipientId ?? "", ...body });
      toast(t(edit ? "C-OFF-05" : "C-OFF-03")); onClose(); await ctx.reload();
    } catch (e) {
      if (e instanceof ApiError && e.code === "validation" && typeof e.data.field === "string") {
        const k = e.data.field === "links" ? "link" : e.data.field === "notes" ? "notes" : "title";
        setErrors({ [k]: e.message }); document.getElementById(`off-${k}`)?.focus();
      } else toastUnexpected(e);
    } finally { setBusy(false); }
  };
  return (
    <Sheet centered form dirty={edit ? (title !== edit.title || link !== edit.link || notes !== edit.notes) : !!(title.trim() || link.trim() || notes.trim())}
      title={t(edit ? "C-OFF-04" : "C-OFF-01", { name })} onClose={onClose}>
      <p className="preview-nudge rounded-md p-3 text-sm">{t("C-OFF-02", { name })}</p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-title">{t("C-ITEM-03")}</Label>
        <Input id="off-title" value={title} maxLength={100} placeholder={t("C-ITEM-04")} aria-invalid={!!errors.title} aria-describedby="off-title-err" onChange={(e) => { setTitle(e.target.value); setErrors({}); }} />
        <FieldError id="off-title-err">{errors.title}</FieldError>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-link">{t("C-ITEM-09")}</Label>
        <Input id="off-link" type="url" inputMode="url" placeholder="https://" value={link} aria-invalid={!!errors.link} aria-describedby="off-link-err" onChange={(e) => { setLink(e.target.value); setErrors({}); }} />
        <FieldError id="off-link-err">{errors.link}</FieldError>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="off-notes">{t("C-ITEM-13")}</Label>
        <textarea id="off-notes" rows={2} maxLength={500} value={notes} placeholder={t("C-ITEM-14")} onChange={(e) => setNotes(e.target.value)} className="border-input bg-muted w-full rounded-md border px-3.5 py-2 text-base" />
        <FieldError id="off-notes-err">{errors.notes}</FieldError>
      </div>
      <Button onClick={() => void save()} disabled={busy}>{t(busy ? "C-ITEM-38" : "C-ITEM-19")}</Button>
    </Sheet>
  );
}

function ClaimsTab() {
  const ctx = useG();
  const data = ctx.data.claims;
  const [confirmRelease, setConfirmRelease] = React.useState<{ it: ClaimItem; owner: string } | null>(null);
  const [offFor, setOffFor] = React.useState<string | null>(null);
  /**
   * Bought moves an item between "still to buy" and "Bought" (P3-3), and the move glides (P3-6) using FLIP:
   * note where every tile is, update straight away, then animate each tile from its old place to its new one.
   * Devices that ask for reduced motion get the instant move.
   */
  const flipFrom = React.useRef<Map<string, DOMRect> | null>(null);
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
  const patchLocal = (claimId: string, patch: Partial<ClaimItem>) =>
    ctx.setData((d) => d.claims ? { ...d, claims: { ...d.claims, people: d.claims.people.map((p) => {
      const items = p.items.map((x) => (x.claimId === claimId ? { ...x, ...patch } : x));
      return { ...p, items, bought: items.filter((x) => x.bought).length };
    }) } } : d);
  const setBought = async (it: ClaimItem, bought: boolean) => {
    const before = new Map<string, DOMRect>();
    document.querySelectorAll<HTMLElement>("[data-motion-id]").forEach((el) => before.set(el.dataset.motionId!, el.getBoundingClientRect()));
    flipFrom.current = before;
    patchLocal(it.claimId, { bought }); // instant (GR-13)
    try { await listsApi.setClaim(it.claimId, { bought }); } catch (e) { patchLocal(it.claimId, { bought: !bought }); toastUnexpected(e); }
  };
  const gotIt = async (it: ClaimItem) => {
    patchLocal(it.claimId, { updated: false });
    try { await listsApi.setClaim(it.claimId, { seenUpdate: true }); } catch (e) { patchLocal(it.claimId, { updated: true }); toastUnexpected(e); }
  };
  /** Stop getting it. An off-list gift exists only as my claim, so it's deleted with it (C-CLM-21). */
  const release = async (it: ClaimItem) => {
    try { await listsApi.release(it.id); toast(t("C-CLM-15")); } catch (e) { if (!(e instanceof ApiError && e.status === 404)) toastUnexpected(e); }
    await ctx.reload();
  };
  const dismiss = async (id: string) => {
    try { await listsApi.dismissNote(id); } catch (e) { if (!(e instanceof ApiError && e.status === 404)) toastUnexpected(e); }
    await ctx.reload();
  };
  const head = <h1 className="text-[1.75rem] leading-tight font-semibold">{t("C-CLM-01")}</h1>;
  if (!data) return <section className="flex flex-col gap-3">{head}{ctx.data.failed === "claims" ? <LoadFailed id="C-GRP-08" /> : <Loading />}</section>;
  const anything = data.people.some((p) => p.items.length) || data.notes.length > 0;
  return (
    <section className="flex flex-col gap-3">
      {head}
      {!anything && <p className="text-muted-foreground text-sm">{t("C-CLM-02")}</p>}
      {data.people.map((person) => {
        const name = person.displayName;
        const render = (it: ClaimItem) => (
          <ItemBlock key={it.id} motionId={it.id} title={it.title} starred={it.starred} dim={it.removed} onOpen={() => ctx.open("item", it.id)}
            badges={(it.offList || it.updated || it.removed) ? <>
              {it.offList && <Badge variant="outline">{t("C-ALL-16")}</Badge>}
              {it.updated && <Badge>{t("C-CLM-06")}</Badge>}
              {it.removed && <Badge variant="outline">{t("C-CLM-09", { name })}</Badge>}
            </> : undefined}
            meta={<>
              {it.offList && <SecretNote />}
              {it.updated && <p className="text-sm">{t("C-CLM-07", { name })} <Button size="sm" variant="ghost" onClick={() => void gotIt(it)}>{t("C-CLM-08")}</Button></p>}
              {it.removed && <p className="text-muted-foreground text-sm">{t("C-CLM-10", { name })}</p>}
              {it.notes && <p className="text-sm whitespace-pre-wrap">{it.notes}</p>}
              <Links links={it.links} />
            </>}
            actions={<>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" role="switch" className="accent-primary" checked={it.bought} onChange={(e) => void setBought(it, e.target.checked)} />{t("C-CLM-04")}</label>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => (it.bought || it.offList ? setConfirmRelease({ it, owner: name }) : void release(it))}>{t("C-CLM-05")}</Button>
            </>} />
        );
        const toBuy = person.items.filter((x) => !x.bought);
        const done = person.items.filter((x) => x.bought);
        return (
          <PersonSection key={person.id} id={`claims-${person.id}`} name={t("C-CLM-03", { name })}
            meta={`${t(person.items.length === 1 ? "C-CLM-16" : "C-CLM-17", { n: person.items.length })} · ${t("C-CLM-18", { n: done.length })}`}
            footer={<>
              {/* Dev comment C1 (round P5, re-opened): the link itself says it's secret before it's tapped. */}
              <Button size="sm" variant="ghost" className="h-auto min-h-9 self-start text-left whitespace-normal" onClick={() => setOffFor(person.id)}><Plus />{t("C-CLM-22", { name })}</Button>
              {person.reminder && (
                <p role="status" className="preview-nudge rounded-md px-3 py-1.5 text-xs">
                  <span className="font-semibold">{t("C-CLM-13")}</span> · {t("C-CLM-14", { mine: person.reminder.mine, total: person.reminder.total })}
                </p>
              )}
            </>}>
            {person.items.length === 0 ? <p className="text-muted-foreground text-sm">{t("C-CLM-23")}</p> : (
              <div className="flex flex-col gap-2">
                {toBuy.length > 0 && <ul className="flex flex-col gap-2" aria-label={t("C-CLM-29")}>{toBuy.map(render)}</ul>}
                {done.length > 0 && <>
                  <h3 className="text-muted-foreground mt-1 text-xs font-semibold tracking-wide uppercase">{t("C-CLM-28", { n: done.length })}</h3>
                  <ul className="flex flex-col gap-2" aria-label={t("C-CLM-28", { n: done.length })}>{done.map(render)}</ul>
                </>}
              </div>
            )}
          </PersonSection>
        );
      })}
      {data.notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {data.notes.map((tb) => (
            <ItemBlock key={tb.id} title={tb.title} dim meta={<p className="text-muted-foreground text-sm">{t("C-CLM-11", { whose: possessive(tb.name) })}</p>}
              actions={<Button size="sm" variant="ghost" onClick={() => void dismiss(tb.id)}>{t("C-CLM-12")}</Button>} />
          ))}
        </ul>
      )}
      {confirmRelease && (
        <Confirm title={t("C-CLM-19")}
          body={t(confirmRelease.it.offList ? "C-CLM-21" : "C-CLM-20", { whose: possessive(confirmRelease.owner) })}
          action={t("C-CLM-26", { name: confirmRelease.owner })} cancel={t("C-CLM-27", { name: confirmRelease.owner })} destructive
          onCancel={() => setConfirmRelease(null)} onConfirm={() => { const it = confirmRelease.it; setConfirmRelease(null); void release(it); }} />
      )}
      {offFor && <OffListForm recipientId={offFor} onClose={() => setOffFor(null)} />}
    </section>
  );
}
