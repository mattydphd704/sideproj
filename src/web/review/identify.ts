// Works out what was tapped, by matching on-screen text to the C- wording IDs in copy.ts.
// Shared by the prototype's flags and the dev comment tool (docs/DEV_REVIEW.md).
import { COPY } from "../copy";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MATCHERS = Object.entries(COPY).map(([id, text]) => ({
  id,
  re: new RegExp(`^${esc(text).replace(/\\\{\w+\\\}/g, ".+")}$`, "s"),
}));

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

export function identify(target: Element, root: Element): { copyId: string | null; element: string } {
  let el: Element | null = target;
  let firstText = "";
  for (let depth = 0; el && el !== root && depth < 6; depth++, el = el.parentElement) {
    const candidates = [
      clean((el as HTMLElement).innerText),
      clean(el.getAttribute("placeholder")),
      clean(el.getAttribute("aria-label")),
    ];
    // A field: use its label's text.
    if (el.id) {
      const label = root.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) candidates.unshift(clean((label as HTMLElement).innerText));
    }
    for (const text of candidates) {
      if (!text) continue;
      if (!firstText) firstText = text;
      const hit = MATCHERS.find((m) => m.re.test(text));
      if (hit) return { copyId: hit.id, element: text.slice(0, 140) };
    }
  }
  return { copyId: null, element: (firstText || target.tagName.toLowerCase()).slice(0, 140) };
}

export function screenName(root: Element): string {
  const h = root.querySelector('[data-slot="card-title"], h1, h2');
  return clean((h as HTMLElement | null)?.innerText) || "Home";
}
