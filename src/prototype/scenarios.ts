// Workflow scenarios for the clickable prototype: Getting in (SC-01 to SC-13) and the MVP lists (SC-20 to SC-37).
// Global rules (docs/UI_INTERACTION_MAPS.md §1.00): every scenario is a path through the one
// flow map (GR-1) and uses the same Smith Family data (GR-8). Scenarios differ only in how
// the person arrives and what this browser already knows.
import { actAs, addGroup, getState, newState, setState } from "./mockServer";

export type Workflow = "Joining a group" | "Signing back in" | "Starting a new group" | "Mistakes and limits" | "My list" | "Giving";

/** The setup and sign-in workflows in scope for Section 1, in the order shown. */
export const WORKFLOWS: Workflow[] = ["Joining a group", "Signing back in", "Starting a new group", "Mistakes and limits", "My list", "Giving"];

/** The screens of the Getting-in flow (GR-1). Global changes are tied to one of these, or to all. */
export type ScreenKey = "home" | "join" | "new" | "group";
export const SCREEN_LABEL: Record<ScreenKey | "all", string> = {
  home: "Home", join: "Join (choose your name, PIN)", new: "Start a group / Waiting", group: "Inside the group", all: "Every screen",
};

export type Scenario = {
  id: string;
  workflow: Workflow;
  /** Screens this scenario passes through, so global changes show up wherever they apply. */
  screens: ScreenKey[];
  title: string;
  tasks: string[];
  who: string;
  /** How the person arrives (an entry point on the GR-1 map). */
  arrives: string;
  /** What this browser already knows before the scenario starts. */
  browser: string;
  start: string;
  testData: [string, string][];
  steps: string[];
  outcome: string;
  /** Shows the organiser's Approve and Decline buttons in the side panel. */
  organiser?: boolean;
  /** Buttons in the side panel that make another member act (add, edit, remove, claim), as if on their own phone. */
  others?: { label: string; run: () => void }[];
  setup?: () => void;
};

export const GROUP_CODE = "SMTH-2345";

/** GR-8: the one group every scenario uses. */
export const SHARED_DATA: { name: string; state: string; pin: string; hint: string }[] = [
  { name: "Sam", state: "Joined", pin: "1234", hint: "the old house number" },
  { name: "Alex", state: "Joined", pin: "1234", hint: "none" },
  { name: "Jo", state: "Joined", pin: "2580", hint: "the garden gate" },
  { name: "Grandma", state: "Added, not signed in yet", pin: "—", hint: "—" },
  { name: "Uncle Ray", state: "Added, not signed in yet", pin: "—", hint: "—" },
];

export const GROUP_ID = "smith";

function sharedGroup() {
  return addGroup("Smith Family", GROUP_CODE.replace("-", ""), SHARED_DATA.map((m) =>
    m.state === "Joined"
      ? { name: m.name, pin: m.pin, hint: m.hint === "none" ? null : m.hint }
      : { name: m.name, status: "pending" as const }), GROUP_ID);
}

// ---------- helpers for the list scenarios (SC-20 to SC-37) ----------

/** This browser is already signed in as one of the shared members. */
const signedInAs = (name: string) => {
  const m = getState().groups.find((g) => g.id === GROUP_ID)!.members.find((x) => x.name === name)!;
  getState().browser.memberIds = [m.id];
  try { localStorage.setItem("lastGroup", GROUP_ID); } catch {}
};
const as = (name: string) => ({
  add: (title: string, more: Record<string, unknown> = {}) => ((actAs(GROUP_ID, name, "POST", `/api/groups/${GROUP_ID}/items`, { title, ...more }) as { item: { id: string } }).item).id,
  edit: (id: string, b: Record<string, unknown>) => actAs(GROUP_ID, name, "PATCH", `/api/items/${id}`, b),
  remove: (id: string) => actAs(GROUP_ID, name, "POST", `/api/items/${id}/remove`),
  deleteForever: (id: string) => actAs(GROUP_ID, name, "DELETE", `/api/items/${id}`),
  claim: (id: string) => actAs(GROUP_ID, name, "POST", `/api/items/${id}/claim`, { acknowledgeFairShare: true }),
});
const idOf = (title: string) => getState().lists.items.find((i) => i.title === title)!.id;
const memberId = (name: string) => getState().groups.find((g) => g.id === GROUP_ID)!.members.find((x) => x.name === name)!.id;

/** Sam's list, the same in every Giving scenario (GR-8): 5 items everyone can see, plus one only Alex can see. */
export const SAM_LIST: [string, string][] = [
  ["Board game", "This exact item"], ["Candle set", "This exact item"], ["Wool scarf", "Something like this"],
  ["Cookbook", "Something like this, 2 links"], ["Wireless headphones", "★ Really want, bestbuy.example.com"], ["Surprise for Alex", "Only Alex can see it"],
];
function samsList() {
  const sam = as("Sam");
  sam.add("Board game");
  sam.add("Candle set", { notes: "Unscented, please" });
  sam.add("Wool scarf", { mode: "choice", notes: "Any dark colour" });
  sam.add("Cookbook", { mode: "choice", links: ["https://books.example.com/veg", "https://shop.example.com/cookbook"] });
  sam.add("Wireless headphones", { starred: true, links: ["https://bestbuy.example.com/headphones"] });
  sam.add("Surprise for Alex", { visibility: "some", visibleTo: [memberId("Alex")] });
  as("Jo").add("Garden gloves");
  as("Jo").add("Seed catalogue");
}

// Steps shared by every "join as a new person" path, so they read the same everywhere.
const NEW_PERSON_STEPS = (name: string) => [
  `In "Have you already been added?", choose "No, I'm new here". The "Your name" box appears.`,
  `Type "${name}".`,
  "Create a PIN: 4 numbers. The numbers show as you type.",
  "Enter the same PIN again. As soon as the 4th number is typed, you see \"PINs match.\"",
  "Optionally add a PIN hint, then tap \"Join Smith Family\".",
];

export const SCENARIOS: Scenario[] = [
  {
    id: "SC-01", workflow: "Joining a group", title: "Join from an invite link", tasks: ["T-01", "T-03"],
    screens: ["join", "group"],
    who: "Morgan, a cousin who has never used the app",
    arrives: "Taps the invite link Sam texted them",
    browser: "New: has never used the app",
    start: `/j/${GROUP_CODE}`,
    testData: [["Your name", "Morgan"], ["PIN", "any 4 numbers, typed twice"]],
    steps: ["The Join screen opens: \"Join Smith Family\", with who's already here. The dropdown lists everyone in the group.", ...NEW_PERSON_STEPS("Morgan")],
    outcome: "Morgan is inside Smith Family, with \"Welcome to Smith Family!\" and \"Signed in as Morgan\".",
  },
  {
    id: "SC-02", workflow: "Joining a group", title: "Type a group code", tasks: ["T-02", "T-03"],
    screens: ["home", "join", "group"],
    who: "Pat, who was told the code out loud",
    arrives: "Opens the app's home page and types the code",
    browser: "New: has never used the app",
    start: "/",
    testData: [["Wrong code to try first", "ABCD-EFGH"], ["Right code", GROUP_CODE], ["Your name", "Pat"]],
    steps: [
      "Home shows one box: Group code.",
      "Type the wrong code and tap Continue. \"That group code didn't work…\" appears under the box.",
      "Type the right code (with or without the dash, any case) and tap Continue.",
      "The same Join screen as SC-01 opens.",
      ...NEW_PERSON_STEPS("Pat"),
    ],
    outcome: "Pat is inside Smith Family, with \"Welcome to Smith Family!\".",
  },
  {
    id: "SC-03", workflow: "Joining a group", title: "Join under a name the organiser added", tasks: ["T-04"],
    screens: ["join", "group"],
    who: "Grandma, whom the organiser added before she ever opened the app",
    arrives: "Taps the invite link her grandson sent",
    browser: "New: has never used the app",
    start: `/j/${GROUP_CODE}`,
    testData: [["Have you already been added?", "Grandma"], ["PIN", "any 4 numbers, typed twice"]],
    steps: [
      "The same Join screen as SC-01 opens.",
      "Open \"Have you already been added?\". It lists everyone in the group (Alex, Grandma, Jo, Sam, Uncle Ray), then \"No, I'm new here\".",
      "Choose Grandma. Because she hasn't signed in before, \"Create a PIN\" appears (no \"Your name\" box, since the name is set).",
      "Create a PIN, then enter it again. \"PINs match.\" appears.",
      "Optionally add a PIN hint, then tap \"Join Smith Family\".",
    ],
    outcome: "Grandma is inside Smith Family as \"Signed in as Grandma\". From now on, choosing Grandma asks for her PIN instead of creating one.",
  },
  {
    id: "SC-04", workflow: "Mistakes and limits", title: "Same name as someone already in the group", tasks: ["T-03", "T-05"],
    screens: ["join", "group"],
    who: "A second Alex: a new friend of the family, not the Alex who's already in the group",
    arrives: "Taps the invite link",
    browser: "New: has never used the app",
    start: `/j/${GROUP_CODE}`,
    testData: [["Name they pick first", "Alex (the other Alex)"], ["A PIN they try", "any 4 numbers except 1234"], ["Name they end up with", "Alex B"]],
    steps: [
      "The same Join screen as SC-01 opens. In \"Have you already been added?\", choose Alex, thinking it's them.",
      "\"Enter your PIN\" appears. Enter any 4 numbers and tap Sign in.",
      "\"That PIN didn't match…\" appears, with two buttons: \"I don't have a PIN yet\" and \"I can't remember my PIN\".",
      "Tap \"I don't have a PIN yet\". It explains they're probably a different Alex and suggests a name like \"Alex B\".",
      "Tap \"Use a different name\". The dropdown switches to \"No, I'm new here\".",
      "Type \"Alex B\", create a PIN, enter it again, and tap \"Join Smith Family\".",
    ],
    outcome: "The second Alex joins as \"Alex B\" with \"Welcome to Smith Family!\". The original Alex is untouched.",
  },
  {
    id: "SC-05", workflow: "Signing back in", title: "Sign back in on a new device, using the hint", tasks: ["T-05", "S-04"],
    screens: ["join", "group"],
    who: "Jo, who joined before but cleared their browser and can't quite remember their PIN",
    arrives: "Taps the invite link",
    browser: "Cleared: the app no longer recognises Jo",
    start: `/j/${GROUP_CODE}`,
    testData: [["Your name", "Jo"], ["Jo's hint", "the garden gate"], ["Jo's PIN", "2580"]],
    steps: [
      "The same Join screen as SC-01 opens. In \"Have you already been added?\", choose Jo.",
      "Because Jo has signed in before, only \"Enter your PIN\" appears (no new PIN to create).",
      "Tap \"Show my hint\". It says \"Your hint: the garden gate\".",
      "Enter 2580 and tap Sign in.",
    ],
    outcome: "Jo is back in Smith Family with \"Welcome back, Jo!\".",
  },
  {
    id: "SC-06", workflow: "Signing back in", title: "Wrong PIN, then too many wrong PINs", tasks: ["T-05", "S-02"],
    screens: ["join"],
    who: "Sam, who has forgotten their PIN (or someone trying to guess it)",
    arrives: "Taps the invite link",
    browser: "New: the app doesn't know them",
    start: `/j/${GROUP_CODE}`,
    testData: [["Your name", "Sam"], ["Wrong PIN", "0000 (5 times)"]],
    steps: [
      "In \"Have you already been added?\", choose Sam. \"Enter your PIN\" appears.",
      "Enter 0000 and tap Sign in. \"That PIN didn't match…\" appears, with \"I don't have a PIN yet\" and \"I can't remember my PIN\".",
      "Tap \"I can't remember my PIN\". Sam's hint is shown, with \"Forgot your PIN? Ask the group organiser to reset it.\"",
      "Enter 0000 again until the 5th wrong try.",
    ],
    outcome: "A red \"Too many wrong PINs\" alert appears above the card, saying Sam is locked until a time 15 minutes away. Sign in is greyed out.",
  },
  {
    id: "SC-13", workflow: "Signing back in", title: "Types their name instead of choosing it", tasks: ["T-05"],
    screens: ["join", "group"],
    who: "Alex (the original), on a new phone, who doesn't notice their name in the list",
    arrives: "Taps the invite link",
    browser: "New phone: the app doesn't know Alex here",
    start: `/j/${GROUP_CODE}`,
    testData: [["Your name", "Alex"], ["Alex's PIN", "1234"]],
    steps: [
      "Choose \"No, I'm new here\" and type \"Alex\".",
      "As soon as you leave the name box (or tap Join), it asks \"There's already someone called Alex in Smith Family. Is that you?\"",
      "Tap \"Yes, that's me\". The dropdown switches to Alex and \"Enter your PIN\" appears.",
      "Enter 1234 and tap Sign in.",
    ],
    outcome: "Alex is back in Smith Family with \"Welcome back, Alex!\". (\"No, I'm a different Alex\" would instead ask for a name like \"Alex B\", as in SC-04.)",
  },
  {
    id: "SC-09", workflow: "Starting a new group", title: "Start a new group (approved)", tasks: ["T-06", "T-07"],
    screens: ["home", "new", "group"],
    who: "Rosa, who wants a group for her side of the family",
    arrives: "Opens the app's home page and taps \"Start a new group\"",
    browser: "New: has never used the app",
    start: "/", organiser: true,
    testData: [["Group name", "Garcia Family"], ["Your name", "Rosa"], ["PIN", "any 4 numbers, typed twice"]],
    steps: [
      "Tap \"Start a new group\". Fill in Group name (currency is pre-chosen from your region).",
      "Fill in \"Your name\" and the PIN block. These are the same fields and checks as the Join screen, including \"PINs match.\".",
      "Tap \"Send request\". The Waiting for approval screen appears.",
      "Play the organiser: in this panel, tap \"Approve request\".",
      "Back in the phone, tap \"Check now\" (the real app also checks by itself every 30 seconds).",
    ],
    outcome: "Rosa is moved into Garcia Family automatically, with \"\"Garcia Family\" is ready. Welcome!\".",
  },
  {
    id: "SC-10", workflow: "Starting a new group", title: "Start a new group (declined)", tasks: ["T-06", "T-08"],
    screens: ["home", "new"],
    who: "Max, whose request the organiser turns down",
    arrives: "Opens the app's home page and taps \"Start a new group\"",
    browser: "New: has never used the app",
    start: "/", organiser: true,
    testData: [["Group name", "Max's Mates"], ["Your name", "Max"]],
    steps: [
      "Tap \"Start a new group\", fill in the form the same way as SC-09, and tap \"Send request\".",
      "Play the organiser: tap \"Decline request\" in this panel.",
      "Tap \"Check now\" in the phone.",
      "Tap \"Send a new request\".",
    ],
    outcome: "\"Your request wasn't approved\" appears, and \"Send a new request\" brings back an empty Start a new group form.",
  },
  {
    id: "SC-07", workflow: "Mistakes and limits", title: "PIN typo while joining", tasks: ["T-03"],
    screens: ["join"],
    who: "Robin, typing quickly",
    arrives: "Taps the invite link",
    browser: "New: has never used the app",
    start: `/j/${GROUP_CODE}`,
    testData: [["Your name", "Robin"], ["Create a PIN", "1234"], ["Enter your PIN again", "9999"]],
    steps: [
      ...NEW_PERSON_STEPS("Robin").slice(0, 3),
      "In \"Enter your PIN again\", type 9999. As soon as the 4th number is typed, \"The two PINs don't match. Try again.\" appears.",
      "Fix the second PIN to 1234. The message changes to \"PINs match.\".",
    ],
    outcome: "The mismatch shows the moment it happens and clears when fixed. Nothing is sent until the PINs match.",
  },
  {
    id: "SC-08", workflow: "Mistakes and limits", title: "Broken invite link", tasks: ["T-01"],
    screens: ["join", "home"],
    who: "Lee, whose link got cut off when it was copied",
    arrives: "Taps a link with a wrong code",
    browser: "New: has never used the app",
    start: "/j/ABCD-EFGH",
    testData: [["Link opened", "/j/ABCD-EFGH (no such group)"], ["Right code", GROUP_CODE]],
    steps: [
      "\"This invite didn't work\" appears, with an \"Enter a code\" button.",
      "Tap \"Enter a code\". Home opens.",
      "Type the right code and tap Continue.",
    ],
    outcome: "Lee reaches the same Join screen as SC-01.",
  },
  {
    id: "SC-12", workflow: "Mistakes and limits", title: "Too many attempts from one network", tasks: ["S-03"],
    screens: ["home"],
    who: "Someone trying lots of codes from one network",
    arrives: "Opens the app's home page",
    browser: "This network already made 10 failed attempts in the last 15 minutes",
    start: "/",
    testData: [["Any code", "e.g. ABCD-EFGH"]],
    steps: ["Type any code and tap Continue."],
    outcome: "A red alert above the card says \"Too many attempts. Please wait 15 minutes and try again.\", and Continue is greyed out.",
    setup: () => { getState().ipFailures = 10; },
  },

  // ---------- prod-push1 additions (UI_INTERACTION_MAPS §7) ----------
  {
    id: "SC-38", workflow: "Starting a new group", title: "Ask for a group and save its code", tasks: ["T-06", "T-07"],
    screens: ["new", "group"], who: "Lee, who wants a group for their friends", arrives: "Opens the app's home page", browser: "New: has never used the app",
    start: "/", organiser: true,
    testData: [["Group name", "Lee's Friends"], ["Your name", "Lee"], ["PIN", "any 4 numbers, typed twice"]],
    steps: [
      "Tap \"Start a new group\", fill in the form and tap \"Send request\".",
      "The Waiting screen shows \"Your group code\" with Copy code, and asks you to save it with your PIN.",
      "Play the organiser: tap \"Approve request\" in this panel, then \"Check now\" in the phone.",
    ],
    outcome: "Lee is moved into \"Lee's Friends\", which uses the code shown on the Waiting screen, and is asked \"Add the people in your group?\" (SC-40).",
  },
  {
    id: "SC-39", workflow: "Starting a new group", title: "Use the code before it's approved", tasks: ["T-07"],
    screens: ["home"], who: "Lee, checking from another phone", arrives: "Opens the app's home page", browser: "Lee asked for \"Lee's Friends\" from another device; not approved yet",
    start: "/", testData: [["Group code", "FRND-2345"]],
    steps: ["Type the code and tap Continue."],
    outcome: "\"This group is waiting for approval. Try again later.\" (S-1).",
    setup: () => { getState().requests.push({ id: "r-lee", groupName: "Lee's Friends", currency: "USD", name: "Lee", pin: "1357", hint: null, status: "pending", code: "FRND2345" }); },
  },
  {
    id: "SC-40", workflow: "Starting a new group", title: "Add the people in your group, then share the link", tasks: ["T-11"],
    screens: ["group"], who: "Lee, whose group was just approved", arrives: "Opens the group for the first time", browser: "Signed in as Lee, the creator; nobody else in the group yet",
    start: "/g/lee", testData: [["Names", "Grandpa, Mia, and Mia again"]],
    steps: [
      "\"Add the people in your group?\" opens by itself. Type Grandpa and Mia, and Mia again in a third box. Tap Next.",
      "\"You've typed Mia twice.\" shows under the third box. Clear it and tap Next.",
      "\"Share the link\" shows the link with Copy link. Close it.",
      "Open People: Grandpa and Mia say \"Not joined yet\". The person-plus button next to People adds more later.",
    ],
    outcome: "\"Added 2 people…\". When Grandpa opens the link he picks his name and makes his own PIN (as in SC-03).",
    setup: () => {
      addGroup("Lee's Friends", "FRND2345", [{ name: "Lee", pin: "1357", creator: true }], "lee");
      const m = getState().groups.find((g) => g.id === "lee")!.members[0]!;
      getState().browser.memberIds = [m.id];
    },
  },
  {
    id: "SC-41", workflow: "Signing back in", title: "Sign out of the group on a shared tablet", tasks: ["T-13"],
    screens: ["group", "home"], who: "Sam, using the family tablet", arrives: "Opens the app", browser: "Signed in as Sam",
    start: `/g/${GROUP_ID}`, testData: [["Group code", GROUP_CODE]],
    steps: ["Tap People, then \"Sign out of Smith Family on this device\".", "Read the question (it shows the code) and tap Sign out."],
    outcome: "\"Signed out of Smith Family\" and back to Home. Sam's phone stays signed in; the code and PIN get back in.",
    setup: () => signedInAs("Sam"),
  },
  {
    id: "SC-42", workflow: "Signing back in", title: "Set a new PIN while signed in", tasks: ["T-05"],
    screens: ["group"], who: "Sam, who has forgotten the PIN but is still signed in on this phone", arrives: "Opens the app", browser: "Signed in as Sam",
    start: `/g/${GROUP_ID}`, testData: [["New PIN", "8642, typed twice"]],
    steps: ["Tap People, then \"Set a new PIN\".", "Type the new PIN twice and tap Save."],
    outcome: "\"New PIN saved…\". The old PIN no longer works anywhere; this phone stays signed in.",
    setup: () => signedInAs("Sam"),
  },
  {
    id: "SC-43", workflow: "Signing back in", title: "Ask for a PIN reset from a new phone", tasks: ["T-05"],
    screens: ["join", "group"], who: "Jo, on a new phone, with no other device signed in", arrives: "Taps the invite link", browser: "New: has never used the app",
    start: `/j/${GROUP_CODE}`, organiser: true, testData: [["Name", "Jo"], ["A wrong PIN", "1111"], ["New PIN", "4321, typed twice"]],
    steps: [
      "Choose Jo, type 1111 and tap Sign in. Tap \"I can't remember my PIN\", then \"Ask for a PIN reset\".",
      "Play the organiser: tap \"Approve PIN reset\" in this panel.",
      "In the phone (as if coming back later), choose another name and then Jo again: \"Your PIN was reset. Create a new PIN.\"",
      "Type the new PIN twice and tap Sign in.",
    ],
    outcome: "Jo is signed in. Only this phone could create the new PIN: anyone else with the code still gets \"That PIN didn't match\".",
  },
  // ---------- My list (UI_INTERACTION_MAPS §3) ----------
  {
    id: "SC-20", workflow: "My list", title: "Add a first item, with a link", tasks: ["T-20"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam; Sam's list is empty", start: `/g/${GROUP_ID}`,
    testData: [["What is it?", "Kettle"], ["Link to the product", "https://www.shop.example.com/kettle"]],
    steps: ["My list shows \"Nothing on your list yet\". Tap \"Add item\".", "Leave \"This exact item\" chosen. Type the name and paste the link.", "Tap Save."],
    outcome: "\"Item added\". Kettle is on My list with the site name shop.example.com under it, as a link.",
    setup: () => signedInAs("Sam"),
  },
  {
    id: "SC-21", workflow: "My list", title: "Something like this, with 3 links", tasks: ["T-21", "T-22"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam", start: `/g/${GROUP_ID}`,
    testData: [["What is it?", "Mug"], ["Links", "https://a.example.com/1, https://b.example.com/2, https://c.example.com/3"], ["Describe it", "Big and blue"]],
    steps: ["Tap \"Add item\" and choose \"Something like this\".", "Type the name. Paste the first link, tap \"Add another link\" twice and paste the other two.", "Type the description and tap Save."],
    outcome: "Mug shows \"Something like this\", the description and all 3 links by site name.",
    setup: () => signedInAs("Sam"),
  },
  {
    id: "SC-22", workflow: "My list", title: "An item only Alex and Jo can see", tasks: ["T-23"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam", start: `/g/${GROUP_ID}`,
    testData: [["What is it?", "Surprise"], ["Who can see this?", "Only these people: Alex and Jo"]],
    steps: ["Tap \"Add item\" and type the name.", "Under \"Who can see this?\" choose \"Only these people\" and tick Alex and Jo.", "Tap Save."],
    outcome: "The item says \"Only Alex and Jo can see this\". Grandma and Uncle Ray aren't offered: they haven't joined yet.",
    setup: () => signedInAs("Sam"),
  },
  {
    id: "SC-23", workflow: "My list", title: "Star and unstar", tasks: ["T-24"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam; 3 items on the list", start: `/g/${GROUP_ID}`,
    testData: [["Items, newest first", "Lamp, Socks, Book"]],
    steps: ["Tap \"Really want\" on Book (the oldest).", "Then tap it again to unstar."],
    outcome: "Starred, Book jumps to the top with a ★. Unstarred, it goes back to its place (newest first).",
    setup: () => { signedInAs("Sam"); const s = as("Sam"); s.add("Book"); s.add("Socks"); s.add("Lamp"); },
  },
  {
    id: "SC-24", workflow: "My list", title: "Edit an item and who can see it", tasks: ["T-25"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam; Lamp is on the list for everyone", start: `/g/${GROUP_ID}`,
    testData: [["New name", "Desk lamp"], ["Who can see this?", "Only Jo"]],
    steps: ["Tap Edit on Lamp.", "Change the name, choose \"Only these people\" and tick Jo.", "Tap Save."],
    outcome: "\"Changes saved\". The item reads Desk lamp, \"Only Jo can see this\".",
    setup: () => { signedInAs("Sam"); as("Sam").add("Lamp"); },
  },
  {
    id: "SC-25", workflow: "My list", title: "Remove an item, then restore it", tasks: ["T-26", "T-27"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam; Lamp is on the list", start: `/g/${GROUP_ID}`,
    testData: [["Item", "Lamp"]],
    steps: ["Tap Remove on Lamp, then Remove in the question.", "In \"Removed (you can restore these any time)\", tap Restore."],
    outcome: "\"Item removed\", Lamp moves to Removed; then \"Item restored\" and it's back on the list.",
    setup: () => { signedInAs("Sam"); as("Sam").add("Lamp"); },
  },
  {
    id: "SC-26", workflow: "My list", title: "Delete a removed item forever", tasks: ["T-28"],
    screens: ["group"], who: "Sam", arrives: "Opens the app", browser: "Signed in as Sam; Old lamp is in Removed", start: `/g/${GROUP_ID}`,
    testData: [["Item", "Old lamp"]],
    steps: ["In Removed, tap \"Delete forever\" on Old lamp.", "Read the question, then tap \"Delete forever\"."],
    outcome: "\"Deleted forever\". Old lamp is gone, and the Removed section with it.",
    setup: () => { signedInAs("Sam"); const id = as("Sam").add("Old lamp"); as("Sam").remove(id); },
  },
  {
    id: "SC-27", workflow: "My list", title: "Every mistake on the item form", tasks: ["T-20", "T-23"],
    screens: ["group"], who: "Sam, in a hurry", arrives: "Opens the app", browser: "Signed in as Sam", start: `/g/${GROUP_ID}`,
    testData: [["Link", "not a link"], ["Who can see this?", "Only these people, nobody ticked"]],
    steps: [
      "Tap \"Add item\" and tap Save straight away: \"Enter what it is.\" under the name.",
      "Type \"Camera\", put \"not a link\" in the link box and tap Save: \"That link doesn't look right…\" under the link.",
      "Clear the link, choose \"Only these people\" without ticking anyone and tap Save: \"Choose at least one person.\"",
      "Close the form.",
    ],
    outcome: "Each problem shows under its own field, and nothing is saved: the list is still empty.",
    setup: () => signedInAs("Sam"),
  },
  // ---------- Giving: Everyone and My claims (UI_INTERACTION_MAPS §4, §5) ----------
  {
    id: "SC-28", workflow: "Giving", title: "Everyone: Sam's list, starred first", tasks: ["T-30", "T-31"],
    screens: ["group"], who: "Alex", arrives: "Opens Everyone", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/everyone`,
    testData: SAM_LIST,
    steps: ["Look at Sam's section.", "Tap \"Wireless headphones\" to open its details."],
    outcome: "Wireless headphones (★) first, then the newest. Links show by site name; the pop-up shows whose list it's on, a gift icon and \"Open link · bestbuy.example.com\".",
    setup: () => { samsList(); signedInAs("Alex"); },
  },
  {
    id: "SC-29", workflow: "Giving", title: "Jo can't see an item shared only with Alex", tasks: ["T-30"],
    screens: ["group"], who: "Jo", arrives: "Opens Everyone", browser: "Signed in as Jo", start: `/g/${GROUP_ID}/everyone`,
    testData: SAM_LIST,
    steps: ["Look at Sam's section."],
    outcome: "5 items. \"Surprise for Alex\" isn't there, and nothing hints that it exists (Alex sees it in SC-28).",
    setup: () => { samsList(); signedInAs("Jo"); },
  },
  {
    id: "SC-30", workflow: "Giving", title: "Get an item", tasks: ["T-32", "T-35"],
    screens: ["group"], who: "Alex", arrives: "Opens Everyone", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/everyone`,
    testData: SAM_LIST,
    steps: ["Tap \"I'll get this\" on Wool scarf.", "Open My claims."],
    outcome: "\"Added to My claims\"; the item says \"You're getting this\" and appears under For Sam. Jo would see \"Alex is getting this\"; Sam sees nothing.",
    setup: () => { samsList(); signedInAs("Alex"); },
  },
  {
    id: "SC-31", workflow: "Giving", title: "Someone was faster", tasks: ["T-34"],
    screens: ["group"], who: "Alex, and Jo at the same moment", arrives: "Opens Everyone", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/everyone`,
    testData: SAM_LIST,
    steps: ["In this panel, tap \"Jo gets Candle set\" (Jo taps first on her phone).", "On the phone, quickly tap \"I'll get this\" on Candle set."],
    outcome: "\"Someone just said they'll get this. The list has been updated.\" Candle set now says \"Jo is getting this\".",
    others: [{ label: "Jo gets Candle set", run: () => as("Jo").claim(idOf("Candle set")) }],
    setup: () => { samsList(); signedInAs("Alex"); },
  },
  {
    id: "SC-32", workflow: "Giving", title: "Leave some for others (fair share)", tasks: ["T-33"],
    screens: ["group"], who: "Alex, already getting 3 of the 6 items on Sam's list that Alex can see", arrives: "Opens Everyone", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/everyone`,
    testData: [...SAM_LIST, ["Alex is getting", "Board game, Cookbook, Candle set (3 of 6: below 60%)"]],
    steps: ["Tap \"I'll get this\" on Wool scarf.", "Tap Cancel: it stays available.", "Tap it again and choose \"Get it anyway\".", "Open My claims."],
    outcome: "\"Leave some for others? You'd be getting 4 of Sam's 6 items…\" (4 of 6 is over 60%). Get it anyway saves it, and For Sam shows \"Leave some for others · You have 4 of 6 items.\"",
    setup: () => { samsList(); for (const t of ["Board game", "Cookbook", "Candle set"]) as("Alex").claim(idOf(t)); signedInAs("Alex"); },
  },
  {
    id: "SC-33", workflow: "Giving", title: "Bought, then change your mind", tasks: ["T-36", "T-37"],
    screens: ["group"], who: "Alex", arrives: "Opens My claims", browser: "Signed in as Alex; getting Candle set and Board game", start: `/g/${GROUP_ID}/claims`,
    testData: [["For Sam", "Candle set, Board game"]],
    steps: ["Tick Bought on Candle set.", "Tap \"I'm not getting this\" on it.", "Tap \"No, keep as claimed for Sam\"."],
    outcome: "Candle set glides into \"Bought (1)\" (\"2 items · 1 bought\"). \"Are you sure?\" asks first, and No keeps it.",
    setup: () => { samsList(); as("Alex").claim(idOf("Candle set")); as("Alex").claim(idOf("Board game")); signedInAs("Alex"); },
  },
  {
    id: "SC-34", workflow: "Giving", title: "Sam changes an item Alex is getting", tasks: ["T-38"],
    screens: ["group"], who: "Alex, and Sam on their own phone", arrives: "Opens My claims", browser: "Signed in as Alex; getting Candle set", start: `/g/${GROUP_ID}/claims`,
    testData: [["Sam's change", "Candle set → Candle set, vanilla"]],
    steps: ["In this panel, tap \"Sam edits Candle set\".", "Wait up to 5 seconds (or switch tabs and back).", "Tap \"Got it\"."],
    outcome: "The item shows \"Updated\" and \"Sam changed this since you picked it.\"; Got it clears it.",
    others: [{ label: "Sam edits Candle set", run: () => as("Sam").edit(idOf("Candle set"), { title: "Candle set, vanilla", notes: "Vanilla, please" }) }],
    setup: () => { samsList(); as("Alex").claim(idOf("Candle set")); signedInAs("Alex"); },
  },
  {
    id: "SC-35", workflow: "Giving", title: "Sam removes, then deletes, an item Alex is getting", tasks: ["T-39", "T-40"],
    screens: ["group"], who: "Alex, and Sam on their own phone", arrives: "Opens My claims", browser: "Signed in as Alex; getting Candle set", start: `/g/${GROUP_ID}/claims`,
    testData: [["Item", "Candle set"]],
    steps: ["In this panel, tap \"Sam removes Candle set\" and wait up to 5 seconds.", "Then tap \"Sam deletes Candle set forever\" and wait.", "Tap Dismiss on the note."],
    outcome: "First \"Removed by Sam\" with its explanation; then a note \"No longer on Sam's list\", which Dismiss clears.",
    others: [
      { label: "Sam removes Candle set", run: () => as("Sam").remove(idOf("Candle set")) },
      { label: "Sam deletes Candle set forever", run: () => as("Sam").deleteForever(idOf("Candle set")) },
    ],
    setup: () => { samsList(); as("Alex").claim(idOf("Candle set")); signedInAs("Alex"); },
  },
  {
    id: "SC-36", workflow: "Giving", title: "Secret item for Jo", tasks: ["T-41"],
    screens: ["group"], who: "Alex", arrives: "Opens My claims", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/claims`,
    testData: [["What is it?", "Concert tickets"]],
    steps: ["Under For Jo, tap \"Add secret item for Jo (only visible to you)\".", "Type the name and tap Save."],
    outcome: "\"Added. Only you can see it.\" It's under For Jo marked \"Secret item\" with \"Only you can see this item\". Jo and Sam never see it, and it doesn't count for fair share.",
    setup: () => { samsList(); signedInAs("Alex"); },
  },
  {
    id: "SC-37", workflow: "Giving", title: "Another member's change appears by itself", tasks: ["T-30"],
    screens: ["group"], who: "Alex, and Jo on their own phone", arrives: "Opens Everyone", browser: "Signed in as Alex", start: `/g/${GROUP_ID}/everyone`,
    testData: [["Jo adds", "Telescope"]],
    steps: ["In this panel, tap \"Jo adds Telescope\".", "Watch Jo's section without touching the phone."],
    outcome: "Telescope appears in Jo's section within 5 seconds (and at once if you switch tabs).",
    others: [{ label: "Jo adds Telescope", run: () => { as("Jo").add("Telescope"); } }],
    setup: () => { samsList(); signedInAs("Alex"); },
  },
];

/** Scenarios in display order: grouped by workflow. */
export const ORDERED: Scenario[] = WORKFLOWS.flatMap((w) => SCENARIOS.filter((s) => s.workflow === w));

/** Fresh pretend server and browser for a scenario, always starting from the shared data (GR-8). */
export function prepare(sc: Scenario) {
  setState(newState());
  try { localStorage.removeItem("lastGroup"); } catch {}
  sharedGroup();
  sc.setup?.();
}
