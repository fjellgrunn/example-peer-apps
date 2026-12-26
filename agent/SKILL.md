---
name: fjell-example-peer-apps
description: "Check the smallest stale-result case in a local Fjell peer sample using synthetic records."
---

# Verify the next read

1. Read the [component contract](../FJELL_AGENT.json) and [scope](use.md). Choose a single applicable [sample](api.md).
2. From a matching checkout, install only the dependencies in its QuickStart. Start without credentials.
3. For the board, run `npm run board -- detail rerun replay zero`. Record the observed count and confirmed count separately.
4. Require the complete list to disappear on the rerun and stay absent after replay. Require Linux 0 and Mac 2 after the fresh detail arrives.
5. Run `npm run watch`. Confirm a silent count watch, a withdrawn Linux hypothesis and a retained Mac hypothesis.
6. Check the negative case from [verification](verify.md). Record the command, versions, expected and observed outcomes. Keep tokens, receipts and raw evidence out of the report.
7. Close the local app and report any discrepancy before reusing an example. These instructions grant no external access or write authority.
