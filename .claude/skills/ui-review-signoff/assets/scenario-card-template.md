# Scenario card (one per SC-nn)

| Field | Content |
|---|---|
| **ID · workflow · title** | SC-nn · [workflow group] · [short title the owner will recognise] |
| **Tasks** | T-nn |
| **Screens passed through** | [screen keys; global flags on these screens show on this card] |
| **Who** | [a named person from the shared test data, and their situation] |
| **How they arrive** | [link / code / app already open / …] |
| **What this browser already knows** | [new device / signed in as X / has an open request / …] |
| **Start** | [path or screen] |
| **Test data** | [table: field → value, all from the shared data set] |
| **Steps** | 1. [exactly what the owner does, in the app's words] 2. … |
| **Expected outcome** | [what they should see, quoting the exact wording] |
| **Setup / actors** *(optional)* | [state prepared before start; buttons in the side panel that make someone else act] |

Rules: one shared test data set for every card (note exceptions and why); steps written so a walkthrough test can perform them literally; outcome quotes the mapped wording.
