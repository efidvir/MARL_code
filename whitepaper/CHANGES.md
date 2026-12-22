# What changed in the December 2026 edition

The October 2026 edition converted an early draft of the framework text. This edition rebuilds the white paper
on the framework specification, version 8, and brings it up to the decisions recorded through
22 December 2026. It stays at the level of concepts: formats, interfaces and software belong to the
implementation specification.

## Base and structure

- **Body**: the framework specification, version 8 (17 November 2026), in place of the October draft.
  Following the owner's decision on the level of the text, the field and schema tables, the JSON Schema and
  type-catalog annexes, the coded requirement identifiers and the KPI mapping matrices are gone; requirements
  are sentences grouped by theme, and KPIs are named in words.
- **New chapters**: 2, *The AI-native approach* (from the consolidated text of 19 November); 13, *Use cases*
  (UC1–UC4 and where they meet, from the consolidated use-case text of 19 November and the review of
  22 November); 15, *From specification to realization*.
- **Drawings**: the 24 vector drawings of the consolidated text replace the earlier images; the loop budget is
  redrawn in TikZ to the deadline rule; the authority-states drawing follows the decision on loss of mediation.
- **Wording**: the owner's rules for documents throughout — positive statements, "contributor" in place of
  "partner", no task or project references, the DMO named where the DMO is meant, KPIs in words.

## Decisions integrated

**Architecture and traffic (owner, 8 and 15–17 November)** — global agents in their owning AI/ML domain with the
IDMO's four duties; three paths (the management bus for service intents and domain control, the bindings of a
loop for insight, intent and feedback, the Data Continuum for data) and the conflict fabric reached through its
own interface. Already in version 8; restated where the consolidated text is newer.

**Consolidated text (19 November)** — the AI-native approach; the framework's relation to other agent-based
functions of the architecture; the model lifecycle carried out by the AI/ML domain; the envelope filled by the
platform for every capability; the contribution of the framework KPI by KPI; positive restatements and
domain-neutral examples.

**Owner's final review (22 November)** — concrete conflict types, Type 3 negotiated over the management bus;
the adopted conflict-resolution machinery set against the four interactions, and the framework's own
safeguards; an *Evaluation* section with its inputs and its rule in words; where each KPI is measured; what the
framework adds beside each part of the architecture; an agent built on language models; a multi-agent
contribution as one agent; the twin as a service used through an advisory agent; one example loop per use case;
realization method and phases.

**Realization (decision log to 22 December)** — five categories of reason codes; conditions in three-valued
logic; no default for an absent value; the Monitoring System as sole publisher of a domain's observations; the
Analytics Engine's declared situations in a fixed order; the Decision Engine's read of current state through
its own Monitoring System; signed authority records, with demotion thresholds and promotion criteria in the
grant; demotion on divergence one state per evaluation window, down to advisory; loss of mediation failing
closed without a change of authority state; bindings re-realized within a generation; delegations offered,
then activated all together; readiness of a capability runtime; holds of three kinds; a domain refusing a
latency class it cannot host; the objective status *unknown*; the token's digest and properties; evaluation's
inputs and evaluation on demand; KPIs measured from the framework's records. Chapter 15 lists them with
references.

**Owner's decision (22 December)** — during an outage of the fabric, agents keep acting within a valid action
envelope: on a loss of mediation, every decision stops at once apart from the intents within an action envelope
valid at the loss, which continue until the envelope's expiry, and the authority state stays as it is. Every other
intent stops, including those that screening or a distributed policy would let proceed, as version 8 has it. This
keeps version 8's behavior and the implementation specification's handling of an unreachable fabric, and it adds
the exception to the readiness of a capability runtime recorded during realization. A lost state store or copy
of authority still stops every decision.

## Left out on purpose

Proposals still waiting for the owner (the unavailable insight as a message, a silent resolver's handling,
deferral awaiting human confirmation across operators, the names of the agent-support messages), provisional
implementation choices, open questions (intermediate gate outcomes, the permitted depth of conditions, the
counting of unverifiable actions for demotion), and one recorded change to the deadline rule that was not put to
the owner.

## Points for the owner

- The 19 November texts call one domain of the use cases "the edge domain"; the list of UNITY-6G domains has
  none. Kept as written.
- UC4's example switches flows to "the cellular RAT"; whether to say 5G or 6G is still open.
- The manual hold's review interval is integrated; the decision log notes that the owner's "yes" may have been
  meant for the question after it.
- The deadline rule keeps version 8's sharing of slack among the capabilities; the realization records a
  different rule (every term scaled to the budget) that the owner has not reviewed.
- A local agent's first generation stays assigned by the DMO, as in version 8; the realization fixes it in the
  grant at admission, an assumption still open.
- An agent whose objectives are all of unknown status derives *healthy* in its assurance report; the recorded rule
  for the recommendation does not mention the unknown status.
- The read-only tools of a generative component must resolve in the catalog, whose entry kinds include none for
  tools (also in version 8).
