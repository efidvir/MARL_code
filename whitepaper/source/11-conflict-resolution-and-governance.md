<!-- fw8 -->
# Conflict resolution and governance {#sec:cg}

Conflict resolution enters the platform as a service, and this chapter leaves the design of conflict-resolution algorithms to their providers. What it specifies is the contract by which an agent interacts with the conflict fabric, and the guardrails that make enforcement safe and deterministic. The division is deliberate: conflict resolution decides, and the framework binds. The UNITY-6G architecture observes that agentic conflict handling needs operational guardrails for safe, deterministic enforcement in real networks, and this chapter specifies them.

The distinction matters in practice. Any resolution algorithm adopted must be replaceable without a single admitted agent changing, which is possible only if the surface the agents see is fixed and narrow.

Around whatever resolver sits behind that surface, the framework keeps safeguards of its own, which the resolver need not know: the checks of every submission against the registry; a deadline on every verdict, past which the intent stays unactuated, the agent's declared behavior for an unresolved conflict applies and the case counts as unresolved; the token checked at the last mile; a screening basis kept current by the fabric; and counters of every outcome, kept as evidence. The sections that follow specify each of them.

## What is adopted as given {#sec:cg-adopted}

The conflict taxonomy is taken as supplied by the conflict-resolution work of UNITY-6G. By scope, a *Type 1* conflict arises within a domain and is resolved at domain level, over network parameters and KPIs, as when applications of different vendors change the same parameter; a *Type 2* conflict arises between domains, or between a domain and the inter-domain level, as when a change in one domain degrades another through hardware they share, and it is resolved above the domains, for both; and a *Type 3* conflict arises from decisions of the IDMO, such as activating an additional service in a domain under heavy load, and is resolved by negotiation between the DMO and the IDMO over the service-based management bus: the domain's conflict module reports its status, the two exchange a request and a response, and the negotiation either lowers the requirements of the new service or stops its activation.

By detectability, a *direct* conflict involves a shared control parameter. An *indirect* conflict involves distinct control parameters affecting a shared KPI, and is found by clustering control parameters over a matrix of their associations. An *implicit* conflict is detected reactively, through an unexpected degradation of a KPI, which then updates the clusters of control parameters.

The machinery of resolution is adopted in the same way: the conflict detector with its modules of extraction, checking, clustering and forwarding; the conflict resolver, applying policies based on priority, on service-level agreements or on fairness; the pre-simulation of candidate actions in a network digital twin before deployment; the distributed variant, which emits conflict events from a smart contract; and the generator of inter-domain contracts whose logic is not known in advance. Submissions and verdicts travel the conflict fabric's own interface: at the local endpoint of the fabric beside each DMO for a Type 1 conflict, and at the AI/ML domain for the cross-domain resolution. The negotiation of a Type 3 conflict between the DMOs and the IDMO belongs to the architecture, and is adopted as given from the conflict-resolution work of UNITY-6G.

## The agent-facing contract {#sec:cg-surface}

The framework defines exactly four interactions: register, submit, verdict and notify (@fig:cgsurface). They are the whole surface an agent sees, and any resolution algorithm may sit behind them.

The adopted machinery answers the four interactions as it stands. Detection serves registration and submission: the extraction of control parameters and KPIs fills its matrices from the admitted descriptor, and its checkers, clustering and forwarding receive each submitted intent. The resolution policies and the contracts on the distributed ledger give the verdict, whatever the resolver decides being normalized to one of the four. The notifier of KPI degradation and the events of the contracts reach the agents they concern as notifications. The framework consumes this work as designed, and the agents see only the four interactions.

![The conflict fabric: four interactions with the agent, the token checked at the last mile, and escalation by conflict type](/home/claude/d24v8/figs/cg_surface.png){#fig:cgsurface width=15.5}

### Register {#sec:cg-register}

Each agent has its control parameters and its target KPIs registered. These already exist in the descriptor: the control scope and the action space are the control parameters, and the declared objectives are the KPIs.

Registration is performed by the platform from the admitted descriptor, and the agent's own reports at runtime play no part in it. This is what keeps the matrices of control parameters and KPIs in agreement with the authority the agent was actually granted. Detecting direct and indirect conflicts is an operation on the membership of those matrices; were registration voluntary or changeable at runtime, an agent could acquire authority invisible to the detector, which would defeat detection. For the same reason, the fabric accepts registration, together with the retirement of a generation and the deregistration of an instance at its termination, only from the platform's own services.

### Submit {#sec:cg-submit}

When an intent leaves the Decision Engine, its runtime submits it for mediation, and the fabric accepts a submission only from the Decision Engine of the instance that formed the intent. The submission is the intent's envelope (@sec:de-envelope), from which the fabric reads:

- the identity of the intent, which correlates the submission with its verdict, its token and any execution envelope;
- the submitting instance with its generation, which the fabric resolves against the registry and takes from the registry, whatever the message claims;
- the managed objects, the action and the values sought, from which the fabric derives the control parameters affected; a submission beyond the registered control scope is a conformance fault;
- the objective pursued, whose KPI is the one registered for the agent;
- the validity window, beyond which the intent is stale and is not actuated;
- optionally, an urgency, which orders the agent's own intents within its registered priority band, and a set of alternative candidates meeting the same objective;
- the rationale, carried for audit and for arbitration where the resolution policy uses it, and in every case outside the sources of authority.

Arbitration therefore extends beyond contention for a resource. Two intents on distinct control parameters conflict when the KPIs they move are objectives pulling against each other — one agent maximizing a KPI that another minimizes, or trading it against another's target — and the fabric resolves such a conflict of objectives under the same policies and with the same four verdicts as a contest for a shared parameter. The reference to the objective in the submission is what makes this possible: with it, the fabric sees both which parameters an intent would change and which goal the change serves.

### Verdict {#sec:cg-verdict}

The fabric returns exactly one of four verdicts, with a reason code and the identity of the resolving authority:

- **allow** — the intent proceeds as submitted; a token is issued, and actuation is permitted within the validity window;
- **modify** — a bounded alternative is returned, which is checked again against the agent's own action space and treated as a denial where it falls outside;
- **defer** — no decision yet; a time to retry is returned, and the agent does not actuate in the interim;
- **deny** — the intent is refused; the denial is final for that intent and returns to the Decision Engine as evidence.

Where a Decision Engine can meet its objective by more than one action, the submission may carry a set of candidates in place of a single proposed intent, and the fabric may return a modification naming the candidate it permits. This gives negotiation in one round trip and requires no interaction beyond the four, which is why it is the form the contract adopts. Should a resolution algorithm later require an exchange of several rounds, the available extension is a bounded one, in which the fabric defers with a counter-proposal and the agent resubmits against it under a firm cap on the number of rounds; that introduces no new interaction either, but it makes the latency of mediation variable, and the effective latency class would then be computed against the cap. Negotiation is initiated by the fabric: an agent that bargained with the fabric, in place of requesting permission from it, would let self-approval back in by another route.

This vocabulary normalizes; it is no new algorithm. Policies of priority, arbitration, negotiation and hierarchy all reduce to these four verdicts. Agents are built by different contributors against different algorithms, and a fixed and minimal vocabulary of verdicts is precisely what allows the resolution algorithm to be replaced without touching a single agent.

### Notify {#sec:cg-notify}

The fabric may notify an agent, at any time, of an implicit conflict attributed to it, and of an event of a contract on the distributed ledger that concerns it. A notification is distinct from a verdict on a pending intent: it returns to the agent as evidence and is counted among the conflict outcomes of @sec:cg-evidence. Notification also carries the changes of the screening basis described in @sec:cg-screening, by which an agent learns that a parameter it held exclusively has become shared, or that a KPI its parameters move has become another agent's objective. Implicit conflicts are detected only after damage appears in the KPIs, so they cannot be handled synchronously; they are reported in every case.

## Mediation is synchronous and fails closed {#sec:cg-sync}

An intent without a verdict is not actuatable. Where mediation times out, the agent's declared behavior for an unresolved conflict applies, and the intent remains unapproved. The binding to mediation is verified at the activation gate, and the gate through which intents leave consults it in every cycle.

Asynchronous mediation would be self-approval with a delay. If an agent could actuate while a verdict was outstanding, a conflict over a shared control parameter would be resolved only after both actions had already landed on it, which is detection, too late for resolution.

The cost is acknowledged: mediation sits in the control path and consumes part of the loop's budget. This is why the effective latency class is computed with the step of mediation included. An agent that claims a loop budget too tight to mediate fails admission, before it could bypass the fabric.

### Screening before submission {#sec:cg-screening}

Mediation is invoked where a decision needs it. The Decision Engine screens each candidate against its cached bounds, the information on shared resources and the coupling between control parameters, and posts a request for resolution only where the action touches a shared resource, exceeds a bound, changes a parameter controlled by another agent, moves a KPI that another agent has registered as its objective, or creates an unresolved effect across domains.

Screening is a filter on which candidates require a verdict, and it approves nothing. An action that requires authority proceeds only with a verdict, and the cached bounds against which screening tests are themselves authority granted earlier. This is the mechanism by which mediation remains compatible with tight loop budgets, and it is what keeps the case of exclusive parameters of Chapter 6 a determination of the platform. While the Decision Engine holds no current screening basis, it submits every intent, since screening narrows the submissions only against a basis that the fabric maintains.

What makes screening safe over time is that the basis it tests against is maintained by the fabric, while the agent's copy follows it. Because registration records which agents hold which control parameters and which KPIs each pursues, the fabric knows the moment a parameter ceases to be exclusive, and the moment an agent's parameters come to move another agent's objective. When a second agent registers against a parameter that one agent previously held alone, or registers an objective on a KPI that the incumbent's parameters affect according to the association matrix, the fabric notifies the incumbent, and the notification carries one of two things: that the parameter is now contested and actions touching it are submitted from this point, or a revised set of bounds within which each agent may continue to operate without submission. The fabric invalidates the screening basis at the moment it changes.

This matters because expiry alone would leave a window in which an agent screens correctly against a world that no longer exists. Driving invalidation from registration closes that window, and it places the obligation where the knowledge is: only the fabric can see a second registration arriving, and the incumbent has no way to learn of it by itself.

### Bounded approval and stored validity {#sec:cg-bounded}

A verdict may return a bounded approval together with its validity period, a mitigation and an audit reference. The Decision Engine stores the returned bounds for their validity period and continues autonomous operation within them, without a submission in each cycle.

This is the action envelope of @sec:advance, and it is what makes mediation compatible with the tightest latency classes: the round trip is paid once for a window of operation, in place of once for each decision.

### The conflict-resolution token {#sec:cg-token}

A verdict that permits action carries a token, the fabric's stamp, proof of its verdict. The token binds the verdict to one intent, instance and generation through a digest of the intent as it was mediated, leaving out the fields written after mediation; because every binding carries an object unchanged, the Actuator checks the same digest at the last mile. The token also names the endpoint of the fabric that issued it, the instance's Actuator as its audience, the verdict, and the action type and the targets it permits. It is single-use, expires with the validity of the intent and lapses when the generation increases, so that every token ends by itself with the intent and the generation for which it was issued. The Actuator validates the token at the last mile, together with the agent's semantic authority, the scope of the target and the bounds of the action. An intent arriving at actuation without a valid token, within its validity, is rejected there.

The token turns "authority was granted upstream" from an assumption into an artifact checked at the point of execution. It is the concrete form of the re-validation at the last mile specified in Chapter 7.

### Placement off the fast path {#sec:cg-placement}

Conflict resolution and evaluation use explicit bindings for exceptional paths, and stay off the ordinary fast path. Screening, cached bounds and stored validity are what keep the ordinary cycle clear of the fabric; the fabric is reached on the exceptional path, when screening says a candidate needs it.

## Escalation {#sec:cg-escalation}

The framework keeps the layered conflict management of UNITY-6G as it stands. Type 1 conflicts are resolved locally, at the endpoint of the fabric beside the DMO. Type 2 conflicts are escalated from the domain to the cross-domain conflict resolution, which sits at the AI/ML domain, is reached through its own interface and resolves against the merged view of the registry across the AI/ML domains. Type 3 conflicts are negotiated between the DMO and the IDMO, as the architecture provides.

Escalation is initiated by the platform. An agent submits locally and receives one verdict, and a global agent addresses the IDMO only with its delegation requests. Escalation requires a view across agents and domains that no single agent possesses; letting agents escalate would recreate the central brain that the framework's topology avoids, and would let a contributor's agent route around the authority of its own domain.

This has a consequence for federated agents. The members of one logical agent in different domains are mediated independently, each in its own domain, and incoherence between them across domains surfaces as a Type 2 conflict. The fabric is therefore precisely the mechanism that makes federation safe, without the members subscribing to one another across domains.

## Governance {#sec:cg-governance}

### The registry is the single source of authority {#sec:cg-registry}

For each agent instance the registry holds its identity and generation, its authority state, its control scope and action space, its registered sets of control parameters and KPIs, its declared failure policy, and its conflict policy and priority rules. Its authority records are held in the AI/ML domains, each record written by the AI/ML domain that admitted the agent and mirrored read-only in the others; the enforced copy that the fabric consults is held by the DMO, or by the owning AI/ML domain for a global agent. The fabric resolves against the merged view of the registry, and the claims carried in a submitted message confer nothing.

A submission whose control parameters exceed the registered control scope is rejected as a conformance fault and kept out of arbitration. Exceeding one's scope is a violation, distinct from a conflict: arbitration presumes that the contending parties are each entitled to what they ask for, and an agent exceeding its scope is no such party. Treating a violation as a conflict would let an agent enlarge its authority simply by asking for more.

### Priority claims are bounded by the registry {#sec:cg-priority}

An agent may express urgency, but its effective priority in arbitration is the one registered at admission from its service tier. The urgency it declares itself orders its intents only within its own registered priority band.

Without this bound, every contributor would maximize its own urgency, and resolution by priority would collapse into first come, first served. The bound is what keeps a policy of priority meaningful when many tenants contribute agents, which is the exact condition the platform has to withstand.

### Validation in a digital twin belongs to the resolver {#sec:cg-twin}

Where conflict management uses a network digital twin to simulate candidate actions before deployment, that simulation belongs to the resolver. An agent's own assertion that its action was validated in a twin grants no authority.

If agents could certify their own validation in a twin, the assurance would be exactly as trustworthy as the least rigorous implementation of any contributor. Held by the resolver, it is uniform across every tenant. Validation in a twin strengthens a verdict and leaves the agent's authority state as it is.

The twin also serves agents directly, as a service of the architecture. An advisory agent built on it keeps the twin in step with the network, predicts the KPIs of candidate changes and ranks them, and returns its recommendation to the agent that asked, which decides and acts through its own Decision Engine, its own mediation and its own Actuator. The recommendation is evidence for that decision, and it confers no authority: the verdict on the resulting intent stays with the fabric.

## Conflict outcomes as evidence {#sec:cg-evidence}

For each agent and each service, the platform collects:

- **the distribution of verdicts** — the counts of allows, modifications, deferrals and denials — which feeds assurance, evaluation and the measurement of the penalty from conflicts;
- **the count of unresolved conflicts**, as submissions ending without a verdict, which feeds assurance and evaluation;
- **the count of escalations** from the DMO to the cross-domain conflict resolution, which feeds assurance and the measurement of the penalty from conflicts;
- **the attributions of implicit conflicts** to the agent, through the path of KPI degradation, which feed evaluation;
- **indicators of oscillation**, as repeated reversals of the same control parameter, which feed evaluation.

These feed three consumers. They enter the report of assurance to the requester (Chapter 9). They feed evaluation (@sec:lc-evaluation). And they are the point of measurement of the UNITY-6G target for reducing the performance penalty of conflicts (@sec:kp-measure), since the same counters quantify both the behavior of the agents and the effectiveness of the fabric.

A high rate of denials or of implicit attributions is the earliest evidence that an agent is mis-specified or unsafe, available long before that agent's actions damage a KPI of a service. An agent repeatedly denied is telling the platform something about itself that no report of its own would disclose. The platform emits these counters itself, for the same reason as everywhere else in this framework.

Besides returning each verdict through its own interface, each endpoint of the fabric publishes on the Data Continuum every verdict it gives on a submission, with its reason code and its time, as evidence from which evaluation computes the rates of verdicts (@sec:lc-evaluation). The verdicts on the dry runs of the activation gate are left out, so that gate traffic leaves the evidence as it is.

## Requirements {#sec:cg-reqs}

**The four interactions**

- **Registration performed by the platform.** The platform shall register each agent's control parameters and target KPIs from the admitted descriptor; the registration shall be fixed for the instance and kept out of the agent's reach at runtime. The fabric shall accept registration, the retirement of a generation and the deregistration of an instance only from the platform's own services.
- **Exactly four interactions.** The conflict fabric shall expose to agents exactly four interactions — register, submit, verdict and notify — and no resolution algorithm shall require an interaction visible to agents beyond them. A submission may carry a set of candidates and a modification may name the permitted candidate; negotiation shall be initiated by the fabric.
- **A fixed vocabulary of verdicts.** The fabric shall return exactly one of allow, modify, defer or deny, with a reason code and the identity of the resolving authority; a modification shall carry a bounded alternative, a deferral a time to retry, and a denial shall be final for that intent and return to the Decision Engine as evidence.

**Safe and fast mediation**

- **Synchronous mediation that fails closed.** An intent without a verdict shall not be actuatable; on a timeout of mediation, the declared behavior for an unresolved conflict shall apply. The binding to mediation shall be verified at the activation gate and consulted at the exit of intents in every cycle.
- **Screening selects candidates.** The Decision Engine shall screen each candidate against cached bounds, the information on shared resources and the coupling of control parameters, and shall submit where the action touches a shared resource, exceeds a bound, changes a parameter controlled by another agent, moves a KPI registered as another agent's objective, or creates an unresolved effect across domains. Screening shall approve nothing, and until the fabric serves a screening basis the Decision Engine shall submit every intent.
- **The fabric invalidates the screening basis on change.** Where a registration makes a parameter shared, registers an objective on a KPI that another agent's parameters affect, or otherwise changes the coupling on which screening depends, the fabric shall notify every affected agent with either the obligation to submit from that point or revised bounds within which each may continue without submission.
- **Bounded approval with stored validity.** A verdict may return a bounded approval with a validity period, a mitigation and an audit reference, and the Decision Engine may operate within the returned bounds for that period without submitting in each cycle.
- **The token checked at actuation.** A verdict permitting action shall carry a token that binds the verdict to the digest of the intent as mediated and to the instance and its generation, and that names its issuing endpoint, the Actuator as its audience, the verdict, the action type and the targets; the token shall be single-use, expire with the validity of the intent and lapse when the generation increases. The Actuator shall validate it at the last mile together with the agent's authority, the scope of the target and the bounds of the action; an intent without a valid token within its validity shall be rejected.

**Escalation**

- **Escalation held by the platform.** Type 1 conflicts shall be resolved at the endpoint of the fabric beside the DMO, Type 2 conflicts shall be escalated by the DMO to the cross-domain conflict resolution at the AI/ML domain, through its own interface, and Type 3 conflicts shall be negotiated between the IDMO and the DMO, as the architecture provides. An agent shall submit locally and receive one verdict, a global agent shall address the IDMO only with its delegation requests, and the members of a federated agent shall be mediated independently in their own domains.

**Governance**

- **The registry as the source of authority.** The fabric shall resolve against the registry, through its merged view across the AI/ML domains, and shall accept a submission only from the Decision Engine of the instance that formed the intent; a submission whose control parameters exceed the registered control scope shall be rejected as a conformance fault and kept out of arbitration.
- **Priority claims bounded by the registry.** An agent's effective priority in arbitration shall be the one registered at admission from its service tier, and its own urgency shall order its intents only within that band.
- **Validation in a twin held by the resolver.** Simulation of candidate actions in a network digital twin shall be a capability of the resolver; an agent's claim of such validation shall grant no authority, and validation in a twin shall strengthen a verdict while leaving the agent's authority state unchanged.

**Evidence**

- **Conflict outcomes as evidence emitted by the platform.** The platform shall collect, for each agent and service, the distribution of verdicts, the counts of unresolved conflicts and escalations, the attributions of implicit conflicts and the indicators of oscillation, and shall route them to assurance, to evaluation and to the measurement of the penalty from conflicts. Each endpoint of the fabric shall publish on the Data Continuum every verdict it gives on a submission, as evidence for evaluation, leaving out the verdicts on the dry runs of the activation gate.

## Contribution to the UNITY-6G KPIs {#sec:cg-kpis}

Conflict resolution and governance contribute to the UNITY-6G KPIs as follows.

- **A 20% lower performance penalty from conflicts.** A fixed surface of four verdicts lets any conflict-resolution algorithm be substituted without touching an admitted agent, and the same counters quantify both the behavior of the agents and the effectiveness of the fabric.
- **Real-time reconfiguration within 10 ms.** Screening and stored bounded approvals keep mediation off the ordinary cycle, so the fabric is compatible with the tightest latency classes.
- **A ten-fold reduction of communication overhead.** Screening and stored approvals mean that an exchange of mediation takes place only where a candidate needs a verdict.
- **More management tasks resolved locally.** The members of a federated agent in different domains are mediated independently, and incoherence across domains surfaces as a Type 2 conflict without subscriptions between the members.
- **More tenants.** Priority bounded by the registry keeps a policy of priority meaningful as many tenants contribute agents, so that the platform can admit more of them.
- **Service availability at 99.99999%.** Submissions beyond scope are conformance faults kept out of arbitration, so an agent cannot enlarge its authority by asking, and the token makes granted authority an artifact checked at execution.
