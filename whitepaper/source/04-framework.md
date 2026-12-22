<!-- fw8 -->
# The AI-native agent framework {#sec:framework}

The agentic framework specifies how a management function supplied by any contributor — an algorithm, a trained model, an application — becomes an autonomous agent that observes, reasons, decides and acts on the network within bounds that the platform sets, holds and enforces. Its structural unit is the tuple of four capabilities inherited from MonB5G: the Monitoring System (MS), the Analytics Engine (AE), the Decision Engine (DE) and the Actuator (ACT). The framework extends the tuple into an agent: a tuple instantiated against a declared objective, carrying declared scope, declared behavior and granted authority, placed in one or more of the architecture's domains and governed through its life by the shared platform services of the UNITY-6G AI/ML domains, the IDMO and the DMOs.

The framework is technique-neutral. The logic inside a capability may be a trained model, a reinforcement-learning policy, a reasoner based on a language model, an optimization solver, a digital twin or a set of rules, and it reasons as its author designed it. The framework constrains what a capability may consume and produce, what it may change and when, and what the platform establishes before, during and after it acts. One proposition underlies every rule that follows: authority over live infrastructure is granted to an agent in proportion to what the platform can verify about it, and is exercised only within bounds that the platform holds.

## Terms and conventions {#sec:terms}

### Normative language {#sec:normative}

The keyword *shall* denotes a mandatory requirement and *shall not* a prohibition. *Should* denotes a recommendation; a deviation from it has no consequence beyond any stated with the recommendation. *May* denotes a permission. A requirement applies to the party named in it; where no party is named, it applies to the platform. Sentences in the indicative mood describe behavior that follows from requirements stated elsewhere and introduce no further obligation. Definitions, rules and checks are normative; figures and examples are informative.

The platform is the combination of the registry, admission, the capability runtimes and the gates they operate. Admission and the authority records of the registry are hosted in the UNITY-6G AI/ML domains with the other shared platform services (@sec:place); the capability runtimes, their gates and the enforced copies of the registry are realized within the DMOs for local agents and within the owning AI/ML domain for global agents. Where a requirement falls on an AI/ML domain, the IDMO or a DMO specifically, that party is named. For a global agent, its owning AI/ML domain carries the obligations that a DMO carries for a local agent, while the IDMO assigns the agent's identity and generations and issues its delegations.

### Terms and definitions {#sec:definitions}

The following terms carry the meaning given here throughout this document. Three terms that are easily confused are kept distinct: a *message envelope* is the metadata carried by every message; an *action envelope* is a region of an agent's action space authorized in advance by the conflict fabric; an *authority envelope* is the scope and the limits within which a DMO acts on a delegation without referring to the IDMO.

- **Action** — a change of one or more control parameters of a managed object, requested as an instance of an action type of the agent's action space.
- **Action envelope** — a bounded region of an agent's action space, with a validity window and a rate limit, authorized in advance by the conflict fabric; actions inside it proceed without mediation of each action.
- **Action space** — the action types an agent may request, each with its parameter bounds, rate limit, stability controls, verification method, idempotency, rollback and mediation path (@sec:actionspace).
- **Admission** — the procedure by which the platform checks a descriptor, and the values bound to it at instantiation, against the registry, the catalog and the proposed placement, and either rejects the agent or registers it with an authority ceiling and an effective latency class.
- **Agent** — a tuple instantiated against one or more objectives, with scope, declared behavior, granted authority and identity.
- **Agent descriptor** — the versioned and signed document, checkable by machine, that declares an agent type (@sec:descriptor).
- **Agent instance** — one realization of an agent descriptor in one domain or, for a global agent, in its owning AI/ML domain, identified by its instance identity and by a generation.
- **Assurance** — the account of an agent's operation that the platform assembles and returns to the requester, the party that issued its descriptor for instantiation: objective status; actuation outcomes, including the counts of unverified and unresolved actions; authority changes; unachievable-objective events; and conflict statistics.
- **Authority ceiling** — the highest authority state an agent instance may hold (@sec:ceilings).
- **Authority envelope** — the scope and quantitative limits, with a validity window, within which a DMO acts on a delegation without referring to the IDMO.
- **Authority state** — the state, held in the registry, that determines what an agent instance may do at a given moment (@sec:ceilings).
- **Binding** — the realized connection that carries one logical flow between two endpoints for one generation: a local runtime binding, a direct binding between two instances of one loop, a binding over the Data Continuum, or the southbound binding of an Actuator to its controller.
- **Capability** — one of the four functions of the tuple: Monitoring System, Analytics Engine, Decision Engine, Actuator.
- **Capability mode** — the declaration of who performs a capability for an agent: full, partial, delegated or none (@sec:modes).
- **Capability runtime** — the platform component that hosts the contributed logic of one capability, performs all its exchanges, computes the fields the platform vouches for and operates its gates.
- **Composition class** — the class derived from the four capability modes: closed-loop, open-loop, analytics, observation or actuation service (@sec:classes).
- **Conflict fabric** — the mediation service, supplied as a platform service, that returns verdicts on submitted intents, grants action envelopes and distributes policies of conflict-freedom.
- **Contributed logic** — the code a contributor supplies that performs the function of one capability.
- **Control parameter** — a configurable property of a managed object that an action changes, defined in the type catalog.
- **Control scope** — the managed objects and control parameters that an agent may change.
- **Delegation** — the document by which the IDMO, on the request of a global agent, assigns an outcome-oriented responsibility to one domain (@sec:delegations).
- **Delegation request** — a global agent's request to the IDMO, over the management bus, to create, update, approve, suspend or terminate a delegation, or to issue an intent to a DMO; it names the agent and its generation, the service concerned and the change sought with its limits.
- **Effective latency class** — the latency class assigned at admission from the computed effective loop latency (@sec:assign).
- **Generation** — a number identifying one deployment of an agent instance, assigned by the DMO for a local agent and by the IDMO for a global agent, on the request of its owning AI/ML domain before the new deployment goes live. It increases with every placement, restart, migration, model update and change of binding, and with the migration or termination of the underlying domain service.
- **Insight** — the semantic object produced by the Analytics Engine.
- **Intent** — the semantic object produced by the Decision Engine: a requested action with targets, parameters, validity window and rationale.
- **Loop budget** — the declared upper bound on an agent's loop time.
- **Loop time** — the time from the event time of the earliest observation contributing to a decision to the enforcement of the resulting action (@sec:looptime).
- **Managed object** — an entity whose state an agent observes or changes: node, link, path, slice, flow, service, user equipment or device; for a global agent, a delegation.
- **Mediation** — the submission of an intent to the conflict fabric and the receipt of its verdict.
- **Message envelope** — the metadata that every message carries on every binding (@sec:flows).
- **Observation** — the semantic object produced by the Monitoring System.
- **Outcome** — the semantic object produced by the Actuator, stating one of the four results of an actuation.
- **Owning AI/ML domain** — the AI/ML domain that admitted a global agent and that runs and stores it, keeps its lifecycle and holds its activation gate, enforced copy and authority record; each global agent has exactly one.
- **Read link** — the read access the IDMO gives an owning AI/ML domain to its service map, its registries and the DMOs' reports on the delegations of the agents that domain owns.
- **Registry** — one logical store of every agent instance's identity, authority and bounds across the UNITY-6G AI/ML domains, and the single source of truth about authority. Each record has one writer, the AI/ML domain that admitted the agent, and read-only mirrors in the others. An enforced copy, consulted in every cycle, is held by each DMO for its local agents and by the owning AI/ML domain for its global agents, and the IDMO keeps its own copy of each global agent's authority. The enforced copy may tighten authority at once; raising authority is decided in the AI/ML domain.
- **Scope tags** — labels that machines can compare — region, site, slice, tenant, technology — attached to every message for routing and conflict detection.
- **Service request** — the resource-facing service request that the IDMO produces for one domain by decomposing a customer-facing service; it carries no agent content.
- **Tuple** — the four capabilities, each with a declared mode, composed in the order MS, AE, DE, ACT into a closed management loop.
- **Type catalog** — the versioned registry of metrics, control parameters, action and insight types, objective KPIs, verification methods, controller bindings, source kinds, reason codes and service contracts (@sec:catalog).
- **Verdict** — the response of the conflict fabric to a submitted intent: allow, modify, defer or deny, with a reason code and the identity of the resolving authority.

### Identity, generations and isolation {#sec:identity}

Every party to the framework refers to agents through a small set of identities. A descriptor has a stable identity across its versions, and each version is immutable once admitted. An agent instance has its own identity for its whole life, and a global agent has an identity that is also carried in the provenance of every message of the local agents that realize its delegations, together with the identity of the delegation. Each deployment of an instance carries a generation that only increases, each value used once, and every message carries the generation of the instance that produced it.

The identity of the descriptor, the domain to which the instance is assigned and the identity of the instance together form the unit of isolation. Two agent instances that differ in any of the three share no policy state, model state, decision history, action correlation, evaluation window or lifecycle, even where they execute on the same infrastructure.

## Principles {#sec:principles}

Eleven principles govern the framework. Each is realized by requirements of this chapter and of the chapters that follow, and each is binding.

- **A platform for contributions.** Contributions are admitted onto the platform as tenants, against contracts. The network-intelligence algorithms and the applications of UNITY-6G are the platform's first tenants; a contribution unknown to the authors of this specification is admissible whenever it satisfies the contracts.
- **Flexible declaration, strict admission.** A contribution is admitted at the authority its evidence supports — closed loop with full authority, closed loop with reduced authority, advisory or monitoring only — or it is rejected. Every contribution passes every check, and a contribution that cannot yet support full authority is admitted at the authority it can support.
- **Freedom in the algorithm, fixed guardrails.** Contributed logic is opaque to the platform and free in technique. The declarations through which the platform bounds it — scope, action space, failure behavior, policies, interfaces and integrity — are closed to extension.
- **The platform computes what it can check.** Every quantity the platform can establish for itself — the coverage of observation, the quality of the input to analytics, whether a model's input lies within its declared validity, the latency actually achieved, the outcome of an actuation — is computed by the platform, and the platform's figure is the one that counts. What the platform cannot verify is declared as unverifiable, admitted only within limits of target and rate (@sec:actionspace), and counted in assurance.
- **Approval outside the agent.** A Decision Engine cannot authorize its own intents. An intent that affects a shared or contended resource reaches the Actuator only after mediation by the conflict fabric, or within an action envelope or a distributed policy that the fabric has granted. Coordination takes place outside the decision.
- **Decisions stay in the domains.** Decision Engines work per domain, and fast loops close locally. Global agents set objectives and bounds for domains through the delegations the IDMO issues on the non-real-time timescale, and reach infrastructure only through them.
- **End-to-end objectives are resolved once.** An end-to-end objective is held by a global agent and is resolved by the IDMO into one delegation per domain once, when that agent is instantiated; a change of objective is made by a new agent. Coherence between domains at runtime comes from that resolution, from the conflict fabric and from updates of the delegations on the non-real-time timescale.
- **Technique neutrality.** The same contracts apply whichever technique realizes a capability. Whether a technique is admissible in a capability depends on what its output can be bounded to (@sec:techniques).
- **Bounds first.** The latency classes and the bounds derived from the UNITY-6G KPIs are fixed before agents are defined, and agents are defined to fit them. An agent holds a class whose bounds it can meet: it is admitted at a class it can sustain, or it is rejected.
- **Every failure is visible.** Every actuation ends in one of four declared outcomes; a binding fault suspends the affected capability; and the requester receives objective status and actuation outcomes, including unverified and unresolved actuations, assembled by the platform.
- **Coexistence.** Services managed conventionally, without agents, coexist with agent-managed services in the same deployment. The framework applies wherever an agent is requested, and it places conditions on conventionally managed functions only where they share control parameters with agents (@sec:coexist).

## The agent as a tuple of capabilities {#sec:tuple}

### The four capabilities {#sec:capabilities}

An agent's closed loop is composed of four capabilities, inherited from the MonB5G management tuple with their separation of concerns and their order unchanged. Each capability has one kind of output, a boundary that keeps it to that output, and a capability runtime supplied by the platform that holds it to both (@fig:anatomy).

The **Monitoring System** produces evidence. Within its observation scope it acquires measurements, counters, events, logs and state from infrastructure and service components, read-only; normalizes units and time base; aggregates over the declared window and computes the metrics of the catalog that its descriptor declares — work performed by the capability runtime, so that a metric name denotes one computation across the platform (Chapter 4); enriches each record with the scope tags on which routing and conflict detection depend; removes duplicates; and annotates quality. Scoring, forecasting, classifying and proposing causes belong to analysis, and the Monitoring System presents as measured only what it measured. It is typically placed on the device or at the edge, beside its sources.

The **Analytics Engine** produces insight — anomaly indications, forecasts, classifications, derived KPIs and root-cause hypotheses — each accompanied by the model's own confidence, the quality of the input it used and the validity state of that input. It holds no authority and proposes no action; a root-cause hypothesis names a cause, and the remedy is left to the Decision Engine. Because the Analytics Engine holds no authority, its model can be replaced without changing what the agent is permitted to do. It is placed at the edge, regionally or centrally, and is the principal consumer of accelerators.

The **Decision Engine** produces intent: a requested change, expressed as an action of the agent's registered action space, with targets, parameters, a validity window and a structured rationale. It is the capability that carries authority and is therefore the most constrained: its intents are approved outside it, and whenever its declared failure behavior is absent or ambiguous at runtime it emits nothing. It is placed where the loop's latency class requires, from the distributed and central units of the radio access network through the near-real-time RAN intelligent controller to regional or central sites.

The **Actuator** translates intent into commands of the authoritative controller, submits them, verifies the result against the state of the managed object through a path independent of the controller's acknowledgement, and reports one of four outcomes. Actuation is a role, performed alike by conformant and extension agents through the same path; containment resides in scope, bounds and mediation. The Actuator is placed beside the authoritative controller.

![Anatomy of an agent instance](/home/claude/d24v8/figs/anatomy.png){#fig:anatomy width=15.5}

### Logical flows and semantic objects {#sec:flows}

Four logical flows connect the capabilities: observation from the Monitoring System to the Analytics Engine, insight from the Analytics Engine to the Decision Engine, intent from the Decision Engine to the Actuator, and outcome from the Actuator to the Decision Engine, and onto the Data Continuum for the DMO. Where an agent has no Analytics Engine, observations flow from the Monitoring System to the Decision Engine. A logical flow is the semantic obligation between two capabilities and is the same in every deployment. The binding that realizes it — an in-process call, a direct binding between instances, a governed stream of the Data Continuum or a controller interface — is selected for each edge at realization (Chapter 8), and it leaves the content of the flow, its validation and its audit unchanged.

Each flow carries one semantic object, part of which is supplied by the contributed logic and part computed by the capability runtime. A field computed by the platform is accepted only from the platform, and an object carrying content prohibited for its type is rejected at the binding boundary.

- An **observation** carries measurement records — object, metric, value, unit and event time — with their data quality. The runtime adds the scope coverage, which states how many objects were in scope, how many were observed in the interval and which ones were not, and a staleness marker. Model outputs, scores, forecasts, classifications and confidence values have no place in an observation, nor have values that were not measured.
- An **insight** carries one of the agent's declared insight types, its payload and the model's confidence. The runtime adds the input quality — the lowest coverage and the greatest staleness among the inputs consumed, the identities of those inputs and whether the input was degraded — the validity state of the input, and the identity and version of the model. An insight carries no action identifiers, target configurations, parameter values to be applied or controller references.
- An **intent** carries an action type, its targets and parameters, a validity window, an urgency within the agent's registered priority band, the confidence of the decision and a structured rationale: the insights consumed, the constraints applied, the objectives pursued and a reason code. The runtime adds the mediation reference — the verdict, the grant or the record of a policy evaluation — and a correlation identity. An intent carries no controller-native commands, and free text alone does not qualify as a rationale.
- An **outcome** states which of the four results an actuation reached, whether it is provisional or final, the configuration applied where it is known, the read-back evidence, the timing, a reason code and the correlation with the intent. Every field of an outcome is computed by the platform.

Every message on every binding also carries the message envelope, made of five structures: the time of the event at its source and the time of ingest; the scope, as the domain and the values of the scope tags, pseudonymized across trust boundaries; the provenance, as the producing descriptor and its version, the instance and, where the message realizes a delegation, the global agent and the delegation; the control information, as the message identity, validity window, priority, required acknowledgements, rollback handle and correlation; and the generation of the producing instance. The runtime populates every structure, from the source, the granted scope and the registry. A message that lacks a mandatory structure is rejected at the binding boundary.

Beyond the four flows, an agent takes part in control exchanges that are not flows between its own capabilities: submission, verdict and notification between the Decision Engine and the conflict fabric (Chapter 10); lifecycle, health and conformance events between each capability runtime and the DMO (Chapter 9); and, for a global agent, the delegation requests its Actuator sends to the IDMO, which issues the resulting delegations to the DMOs (Chapter 8).

### From tuple to agent {#sec:tupleagent3}

A tuple is a structure; an agent is a tuple given something to achieve and the authority to pursue it. An agent comprises:

- a tuple, with a capability mode declared for each of the four capabilities;
- one or more objectives, declared in the descriptor as templates over KPIs of the catalog and bound to target values once, when the agent is instantiated;
- scope: what the agent may observe and what it may change;
- authority: declared in the descriptor, bounded by the delegation where the agent realizes one, granted at admission and held in the registry as an authority state;
- declared behavior: a failure policy for each capability, stability controls on each action, and a conflict-resolution policy;
- identity: the identity and version of its descriptor, and the identity and generation of the instance.

The agent descriptor defines an agent type. An agent instance realizes the descriptor in one domain, or in its owning AI/ML domain for a global agent. Two instantiations of the same descriptor create two instances, isolated from each other (@sec:identity).

### Invariants {#sec:invariants}

Fifteen invariants hold for every agent, whatever its declaration, its conformance class and its authority state. They live in the platform, apart from the descriptor, and hold under every declaration, agreement and configuration. Each is carried by a requirement of the capability, interconnection, lifecycle or conflict chapters and is enforced at the point stated.

1. The Monitoring System produces evidence; conclusions belong to analysis. *Enforced at admission, through the shape of the contract, and at the binding boundary.*
2. The Monitoring System presents as measured only what it measured, and publishes gaps as gaps. *Enforced by the Monitoring System runtime.*
3. The Analytics Engine produces insight; action belongs to decision. *Enforced at admission and at the binding boundary.*
4. A fallback heuristic is used only if it was declared. *Enforced at admission and by the Analytics Engine runtime.*
5. The Decision Engine emits intent, and controller commands are produced by the Actuator. *Enforced at admission and at the binding boundary.*
6. A Decision Engine's intents are approved outside it. *Enforced at the gate after the decision logic and at the activation gate.*
7. Where declared failure behavior is absent or ambiguous at runtime, the Decision Engine emits no intent. *Enforced by the Decision Engine runtime.*
8. The Actuator translates intent and leaves decisions to the Decision Engine. *Enforced at admission, through deterministic translation, and by the Actuator runtime.*
9. An acknowledgement is a claim that verification confirms or refutes. *Enforced by the Actuator runtime, through verification.*
10. A timeout is an unresolved transaction, resolved before any retry. *Enforced by the Actuator runtime, through its retry rules.*
11. A message missing a mandatory structure is rejected at the boundary where it arrives. *Enforced at every binding boundary.*
12. A message of an older generation than the receiver's binding record is discarded. *Enforced by every receiving runtime.*
13. A DMO rejects or escalates any instruction that would violate a local safety or regulatory constraint. *Enforced by the DMO, on every delegation, update and intent.*
14. A field computed by the platform is accepted only from the platform. *Enforced by the capability runtimes.*
15. Authority is held in the registry: a message confers only authority that the registry holds, and a request beyond the registered scope is a violation, outside arbitration. *Enforced by the conflict fabric, at the gate after the decision logic and at the Actuator's last-mile check.*

### Capability modes {#sec:modes}

Each capability is declared in exactly one of four modes. A mode states who performs the capability for the agent; where the capability runs is declared in the physical deployment (@sec:deployment), and with what authority it acts is held as an authority state (@sec:ceilings).

- **Full** — the agent's own contributed logic performs the capability within the agent's scope. Admission checks that the capability's function is declared completely and validly.
- **Partial** — the agent's own logic performs a listed subset: for the Monitoring System a subset of the observation scope, for the Analytics Engine a subset of the insight types, for the Decision Engine a subset of the action space, for the Actuator a subset of the action types. A delegation may cover the complement. Admission checks that the subset is listed, is not empty and lies within the declared scope or space; a partial capability whose subset is not listed is rejected.
- **Delegated** — a named provider performs the capability: another agent, a platform service or a reused capability, bound through a pinned interface and a range of accepted provider versions. Admission checks that the provider can be resolved, that its scope covers the consumer's and that the interface is pinned.
- **None** — the capability is absent, and admission checks that the remaining modes form a composition class.

Two further rules complete the modes. An agent whose Decision Engine is present and whose Analytics Engine is absent consumes observations directly; its Decision Engine runtime then computes the quality of its input from the observations consumed, exactly as an Analytics Engine runtime would, so that degraded evidence is detected whatever the composition. And a delegation crosses a domain boundary only for the Analytics Engine, whose insight may be consumed across domains as a data product or through an exposed contract, and for the Decision Engine of a local agent whose provider is the agent's own global agent. Delegations of the Monitoring System and the Actuator remain within the domain: raw telemetry stays in its domain, and a domain's controllers are reached only through that domain's actuators.

### Composition classes {#sec:classes}

The platform derives a composition class from the four capability modes. The class is derived by the platform from the modes; it determines the highest authority state the agent can hold and the way the agent is registered. A combination of modes that fits none of the classes is invalid.

- A **closed-loop** agent has a Decision Engine and an Actuator, and a Monitoring System or an Analytics Engine. Its ceiling is the closed loop with full authority, and its control parameters and objective KPIs are registered with the conflict fabric.
- An **open-loop** agent has a Decision Engine and a Monitoring System or Analytics Engine, and no Actuator. Its ceiling is advisory: its intents are published as recommendations, and it has no actuation path.
- An **analytics** agent has an Analytics Engine, in full or in part, and neither Decision Engine nor Actuator. Its ceiling is monitoring only; it provides insight, may expose insight contracts and may serve other agents as a delegated Analytics Engine.
- An **observation** agent has only a Monitoring System, in full or in part. Its ceiling is monitoring only; it provides observations and may serve as a delegated Monitoring System.
- An **actuation service** has only an Actuator, in full or in part. It executes exclusively the mediated intents of the agents that delegate their Actuator to it, and every outcome is attributed to the delegating agent.

A global agent is of class closed-loop, open-loop or analytics. Its Actuator acts on the management hierarchy: it requests from the IDMO the creation, update, approval, suspension and termination of delegations and the issue of intents towards DMOs, and the IDMO issues each after checking the request against its own copy of the agent's authority. The changes on infrastructure are made by the local agents and domain services that act on those delegations.

## Taxonomy {#sec:kinds}

### Dimensions of classification {#sec:dimensions}

Agents and contributions are classified along ten dimensions. Each dimension is either declared or derived: a derived dimension cannot be declared, and a declared dimension is checked against what the rest of the descriptor supports. The classification of every agent instance is recorded in the registry and reported in assurance.

- **Composition class** — closed-loop, open-loop, analytics, observation or actuation service; derived from the capability modes. It determines the authority ceiling and the registration with the conflict fabric.
- **Scope class** — local, global or hybrid; derived from the kind of descriptor and its delegations. It determines who holds the enforced copy of the registry entry, the descriptor level and the latency classes available.
- **Latency class** — real-time, near-real-time, non-real-time or offline; declared, with the effective class derived at admission. It determines the loop budget, the deadlines and the conditions of the fast path.
- **Operating mode** — continuous, event-driven, scheduled or on demand; declared. It determines what starts a cycle and the triggers of the capability functions.
- **Domain** — the core, the open radio access network, non-terrestrial segments, transport, non-3GPP access, the AI/ML domain, vertical applications or the Digital Twin domain, and the inter-domain level for global agents; declared. It determines the owning DMO of a local agent, its controller bindings and the catalog entries available to it.
- **Contribution class** — role implementation, platform service, reused capability or supporting application; declared at registration in the catalog. It determines whether the capability contracts or a service contract apply.
- **Conformance class** — normative or extension; derived from the presence of extension fields and types. It determines the entry authority and the path of promotion.
- **Technique class** — deterministic, optimization, classical machine learning, reinforcement learning, generative, digital twin or a hybrid of these; declared for each capability. It determines admissibility and its conditions (@sec:techniques).
- **Realization pattern** — full tuple, partial tuple, reused services, hierarchical local tuple or advisory tuple; selected by the DMO at realization. It determines which capabilities are deployed, reused or delegated.
- **Authority state** — one of the seven states of @sec:ceilings; held in the registry and changing at runtime. It determines what the instance may do at a given moment.

The Digital Twin domain of the architecture is a domain like any other, in which agents are placed to observe and manage the twins and the platform that hosts them as managed objects. It is distinct from the digital-twin technique, by which an agent of any domain evaluates through simulation. What a twin simulates remains a simulation, labeled as such, whatever the domain of the agent that uses it.

### Scope classes: local, global and hybrid agents {#sec:scopes}

A local agent is described by a local agent descriptor and owned by one DMO. Its capabilities are realized within one domain, or delegated within it, with the two cross-domain exceptions of @sec:modes. It closes its loop locally, in whichever latency class its assembled path can sustain, and acts on infrastructure through its domain's controllers (@fig:scopes (a)).

A global agent is described by a global agent descriptor and owned by one AI/ML domain, its owning AI/ML domain, which runs and stores it, keeps its lifecycle and holds its activation gate, enforced copy and authority record. Its Monitoring System observes domain summaries, the global topology, the global state of services and KPIs and the health of the DMOs, reading the IDMO's registries and the DMOs' reports on its delegations through the read link and the domains' data products over the Data Continuum. Its Analytics Engine correlates across domains, analyzes impact and predicts end-to-end behavior. Its Decision Engine decides the global strategy and the division of responsibility between domains. Its Actuator acts on the management hierarchy through delegation requests, which the IDMO checks against its own copy of the agent's authority before it issues the delegations. A global agent holds the non-real-time or the offline class (@fig:scopes (b)). The DMOs fulfill its delegations either with local agents or with conventionally managed domain services.

A hybrid agent — the cooperative form — is a global agent together with the local agents that realize its delegations, operating as one logical agent under one global identity (@fig:scopes (c)). The global tuple sets objectives and authority envelopes on the non-real-time loop, through the delegations the IDMO issues on its request; each local tuple acts within its authority envelope, in its own latency class. The local agents of a hybrid exchange nothing with each other directly. Coordination between domains passes through the delegations, which travel the management bus with the DMOs' reports on them, and through the conflict fabric; evidence flows upward to the global tuple on the Data Continuum, as features, summaries and events, while raw telemetry stays in its domain. Every message of a local agent that realizes a delegation carries the identities of the global agent and of the delegation in its provenance.

An objective spanning several domains is served either by independent local agents, one per domain, coordinated by the decomposition of the objective and by the conflict fabric, or by a hybrid agent. A hybrid agent is required where the division of responsibility between domains must change during the life of the objective without a new order. Otherwise independent local agents suffice, and a change in the division of responsibility requires a new order.

![Local, global and hybrid agents](/home/claude/d24v8/figs/scopes.png){#fig:scopes width=14.5}

### Realization patterns {#sec:patterns}

The DMO realizes a local agent according to one of five patterns, chosen from the descriptor's capability modes, the delegation where the agent realizes one, and the functions available in the domain's catalog:

- *full tuple* — all four capabilities deployed locally, for fast autonomous operation of the domain;
- *partial tuple* — the Monitoring System and the Actuator deployed locally, with analytics and decision delegated to the agent's global agent, where global intelligence suffices and only local enforcement is needed;
- *reused services* — an existing monitoring stack or controller bound as the provider of a delegated Monitoring System or Actuator, with a new Analytics Engine and Decision Engine deployed;
- *hierarchical local tuple* — several Monitoring Systems, each observing part of a large or distributed domain, feeding one Analytics Engine and Decision Engine at domain level;
- *advisory tuple* — Monitoring System, Analytics Engine and Decision Engine deployed with the agent held in the advisory authority state, so that actuation requires approval.

The descriptor constrains the choice of pattern through its capability modes and its permitted bindings, and leaves the choice itself to the DMO. The pattern selected is recorded in the registry and in the resolved configuration.

### Contribution classes {#sec:contributions}

Every contribution enters the platform as exactly one of four classes, declared when it is registered in the catalog:

- *role implementation* — supplies the behavior of one or more capabilities of an agent, is described by an agent descriptor and is held to the full capability contracts. This is the ordinary case: for example change scheduling, failure prediction, wireless transport reconfiguration, energy-aware load balancing, multi-radio time-sensitive networking, terrestrial and non-terrestrial traffic engineering, probabilistic forecasting, monitoring based on language models and on KPIs, traffic steering and the monitoring of radio access technologies, and the routing and link-estimation algorithms contributed for network intelligence;
- *platform service* — supplies a capability that the platform itself consumes, and holds no role in any agent; it is held to its service contract. Conflict management and trust modeling are platform services: the former is bound at the activation gate as the mediation endpoint and is itself outside mediation, and the latter enters at admission and registration and stays off the path of each decision;
- *reused capability* — an existing service bound as a provider, such as a monitoring stack, a model registry or a domain controller;
- *supporting application* — operates alongside agents without holding a role in one, such as the extended-reality application or semantic domain switching offered as a service-level function.

Only role implementations are described by agent descriptors. The other three classes are registered in the catalog with their service contracts (@sec:catalog) and may appear in a descriptor only as providers of delegated capabilities or as endpoints of bindings.

### Conformance classes and the extension path {#sec:extension}

A descriptor whose every declaration uses the normative structure and the types of the catalog is of normative conformance. A descriptor that contains an extension field or refers to an extension type (@sec:extensions) is of extension conformance. The class is derived by the platform.

An extension agent enters at the advisory authority state. Its containment is identical to that of a normative agent: the same egress gate, the same mediation, the same stability enforcement, the same requirement of rationale and the same last-mile check apply. Freedom applies to its algorithm, and its guardrails are those of every agent. Sustained conformant operation under evaluation is the route to promotion — from advisory to the closed loop with reduced authority and then to the closed loop with full authority, under the criteria of Chapter 9 — and to the adoption of its extension types into the catalog, after which the descriptor is republished at normative conformance.

### Technique classes and admissibility {#sec:techniques}

Contributed logic declares its technique class for each capability. The technique changes no contract; it determines whether the logic is admissible in a capability at all, and under which conditions. A hybrid technique is subject to the conditions of every technique it combines.

- **Deterministic logic** — rules, thresholds and state machines — is admissible in every capability, and is the default for the Actuator's translation.
- **Optimization** — solvers and bounded heuristics — is admissible in the Monitoring System for the control of acquisition, such as adaptive sampling; in the Analytics Engine; in the Decision Engine, whose solutions are checked against the action space like any proposal; and in the Actuator only with deterministic execution, that is, a fixed seed and a bounded run time.
- **Classical machine learning** — supervised, unsupervised and statistical — is admissible in the Monitoring System for functions of acquisition only, while every value presented as measured remains a measurement; in the Analytics Engine with a pinned model identity, validity conditions that machines can evaluate and drift signals; and in the Decision Engine.
- **Reinforcement learning** is admissible in the Analytics Engine as a predictor, under the conditions of that capability, and in the Decision Engine, where exploration takes place only through ordinary intents, subject to every bound, and changes of weights follow the rules on adaptation below.
- **Generative techniques**, based on language models and including tool use and multi-step planning, are admissible in the Monitoring System as an interface for queries and observability, with every output traceable to collected data and kept apart from measured values; in the Analytics Engine with declared uncertainty and validity conditions that machines can evaluate; and in the Decision Engine with output confined to the registered action space, entry at the advisory state and declared read-only tools.
- **Digital-twin evaluation** is admissible in the Analytics Engine, with its insights labeled as simulated, and in the Decision Engine as evaluation within the decision; a twin's validation confers no authority. Simulated values are kept out of the Monitoring System, where every value is a measurement.

Only deterministic logic, and optimization with deterministic execution, may translate intents in the Actuator.

Adaptation during operation is declared in the model hooks (@sec:modelhooks). Adaptation that changes model weights produces a new model identity and takes effect only through an update controlled by generation, performed by the DMO (Chapter 9); the orchestrator replaces models, and the agent works with the model it was given. Adaptation that accumulates context without changing weights, as in agents based on language models with episodic memory, is declared with a bound on the retained context and the condition on which the context is reset, and the agent's validity conditions and drift signals apply to it unchanged.

### Authority ceilings and authority states {#sec:ceilings}

The capabilities realized for an agent are those its descriptor declares, and the composition class they form sets the first of its authority ceilings; a service request leaves them as declared. A domain in which no agent is instantiated runs without one, so an end-to-end service may span agent-managed and conventionally managed domains (@sec:coexist).

The authority ceiling of an instance is the lowest of four ceilings: that of its composition class; that permitted by the authority mode its descriptor declares; that set by the interpretability of its decision logic; and, for an agent of extension conformance until its promotion, advisory. Ceilings are ordered, from lowest to highest, monitoring only, advisory, closed loop with reduced authority and closed loop with full authority. The authority mode *automatic execution* permits the closed loop with full authority, *guarded automatic execution* permits the closed loop with reduced authority, and *human approval required* and *advisory* permit the advisory state. Only closed-loop agents declare an authority mode. An instance whose descriptor does not declare its decision logic interpretable, in the sense of Chapter 6, has the closed loop with reduced authority as its ceiling: authority over the network comes together with an account of why each individual decision was taken.

Two of these modes carry a meaning wider than their names suggest, and the framework fixes that meaning here. The mode *advisory* constrains the agent and leaves its recipient free: the agent does not actuate, and what it emits is a recommendation. The party that consumes the recommendation and decides whether anything follows from it lies outside the agent and outside the descriptor — a human approver registered for the domain, another agent, a supervising service, or a tool through which an operator acts. That consumption may be iterative: recommendations arrive over successive cycles, and the consumer may act on none of them, on one, or on a sequence. The descriptor therefore declares neither the identity nor the class of the consumer, and the framework places no requirement on it beyond those on the contract through which recommendations are published (@sec:interfaces).

The mode *guarded automatic execution* permits the agent to close the loop, subject to a guard external to the agent. A guard is any mechanism that may withhold, bound or reverse what the agent proposes and that the agent does not itself implement: a human in the loop at one end of the range, an automatic guardrail — a rule engine, a safety monitor, a supervisory policy function — at the other. The framework requires that such a mechanism be in place for this mode and that its decisions be recorded in the agent's rationale and in assurance; the guard may reside anywhere in the architecture, and the descriptor does not name it. Where the guard is a registered approver, the agent behaves as in the advisory state for the actions the guard holds.

An agent instance occupies exactly one of seven authority states at any time (@fig:states):

- **Admitted but not active** — admission has passed and the activation gate is not yet satisfied. No decision is emitted, and actuation is limited to the dry run of the gate.
- **Monitoring only** — the Decision Engine is not invoked and actuation is inhibited. The state is entered where the ceiling is monitoring only, where the gate's outcome is observation only, or by demotion.
- **Advisory** — intents are published as recommendations; an approved recommendation proceeds as an intent carrying the reference of the approval, and is actuated after mediation. The state is entered by extension agents, where the ceiling is advisory, where the gate's outcome is advisory, or by demotion.
- **Closed loop with reduced authority** — intents within a narrowed control scope, tightened bounds and a lower priority band, with actuation active. The state is entered where the gate's outcome is restricted, or by demotion through evaluation.
- **Closed loop with full authority** — intents within the full granted authority, with actuation active, once the gate has passed at full authority.
- **Suspended** — decision emission is withdrawn and actuation is inhibited, except to complete the verification and permitted rollback of transactions already in flight. The state is entered on a binding fault, on a migration or termination initiated by orchestration, on an operator's intervention, or on loss of the connection to mediation.
- **Terminated** — the end state, in which the generation is retired.

![The seven authority states: up through the gate and review, down automatically](/home/claude/d24v8/figs/states.png){#fig:states width=15.5}

The state is held in the registry — in its authority records in the AI/ML domain, and in the enforced copy held by the DMO for local agents and by the owning AI/ML domain for global agents — and the capability runtimes consult the enforced copy in every cycle. Promotion requires the activation gate and is decided in the AI/ML domain. Demotion is automatic on the thresholds declared for it, takes effect at once in the enforced copy, is then reported to the authority records and requires no human step. Every transition is a lifecycle event and is reported in assurance; the transitions are specified in Chapter 9.

In the advisory state a recommendation becomes an intent only when an approver registered for the domain approves it. Where the descriptor declares the authority mode advisory, the recommendation leaves the platform through its published contract, and any action that follows is taken outside the agent's authority. An approved intent is mediated, bounded and executed exactly as any other intent, and carries the reference of the approval in its rationale. Whatever the state, an action type declared unverifiable executes only under the restrictions of @sec:actionspace.

## The agent descriptor {#sec:descriptor}

### The descriptor chain {#sec:chain}

An agent passes through three documents between its conception and its operation (@fig:chain). The *functional specification* is written by the contributor and states in natural language what the agent is for: its objective, the evidence it needs, the decisions it takes, the actions it may request and how it behaves when conditions degrade. It follows the tuple specification template, which records the loop's objectives and, for each capability, its role, placement, inputs, processing, outputs, configurable parameters and non-functional requirements. The *agent descriptor* is compiled from the functional specification into the signed, versioned contract that the platform acts upon, and is registered in the catalog. At instantiation it passes through the shared platform pipeline of an AI/ML domain, which admits the agent, grants its authority and records the grant in the authority records of the registry. The *service tree*, carried in the descriptor itself, declares the services each tuple requires and is resolved by the orchestrator that realizes the agent: the DMO of the domain where the agent is local, and its owning AI/ML domain where it is global, with the IDMO resolving the tree into one delegation per domain. The *resolved configuration* is returned after realization, by the DMO or by the owning AI/ML domain, and records the identities, endpoints and bindings of the instance and the state in which it was admitted.

Each document is owned by a different party — the contributor, the catalog and the DMO, or for a global agent its owning AI/ML domain — and each later document may narrow what an earlier one allows and stays within it: the scope of an instance is contained in the scope of its descriptor, and the authority granted to an instance stays within the authority its descriptor declares. The platform acts on the descriptor and the documents that follow it; the functional specification serves its author and its reviewers.

![The descriptor chain at the global and local levels](/home/claude/d24v8/figs/chain.png){#fig:chain width=12.5}

### Descriptor levels {#sec:levels}

Agents are described at two levels. A *local agent descriptor*, owned by a DMO, describes a local agent, as specified in the sections that follow. A *global agent descriptor* describes a global agent, which runs in its owning AI/ML domain, and follows the same structure with four differences: its only domain is the inter-domain level; the controller binding of its Actuator is the IDMO's delegation interface towards the DMOs; its action space consists of operations on delegations — create, update, approve, suspend and terminate a delegation, and issue an intent to a DMO — each requested from the IDMO; and its physical deployment addresses hosting in its owning AI/ML domain only. Placement, network service descriptors and controller mappings for the domains a global agent spans remain with their DMOs.

A third document, the *delegation*, is distinct from an agent descriptor. It is the document by which the IDMO, on the request of a global agent's Actuator, assigns an outcome-oriented responsibility to one domain (@sec:delegations). The translation into deployment — network services of the orchestrator, container workloads or controller mappings — belongs to the DMO, and appears in neither a global descriptor nor a delegation.

### Structure of the descriptor {#sec:structure}

An agent descriptor is organized in parts, each answering one question about the agent, and the composition class that the platform derives from the tuple decides which parts apply. Every descriptor states the version of the descriptor structure it follows and whether it is a local or a global agent descriptor, and carries its identity, its tuple, its scope, the functions of its capabilities, its interfaces, its operations, its physical deployment, its failure policy, its ownership and integrity, and its service tree. Closed-loop and open-loop agents also declare objectives; closed-loop and open-loop agents and actuation services declare an action space; closed-loop agents declare their policies; agents that use models declare model hooks; and any descriptor may carry extension fields. The parts are described in turn below.

### Identity {#sec:identitypart}

The identity part gives the stable identity of the agent type, which persists across versions, the version of the descriptor, and a human-readable name. It names the publisher, the organization contributing the agent, with its support channel, and this identity resolves to a signing key in the agent's trust domain. It may refer to the functional specification from which the descriptor was compiled, give the release of the contributed logic, carry descriptive text and discovery labels that the platform does not interpret, and declare the licensing of the artifacts.

### Tuple declaration and delegations {#sec:tuplepart}

The tuple part declares the mode of each capability, the listed subset of each partial capability, and the provider of each delegated capability, or of the complement of a partial one. For each provider it names the service contract the provider exposes, a pinned interface profile, the range of provider versions accepted — and, for a delegated Analytics Engine, the range of model versions — and the assumptions the consumer makes about the provider's latency and the freshness of what it delivers.

A delegation thus pins the provider's interface profile and a range of accepted provider versions. At admission the provider's declared scope shall cover the consumer's, and the provider's declared latency and freshness shall meet the consumer's assumptions. At runtime the provider's health and coverage are forwarded to the consumer as part of the binding, and a provider whose published interface profile or version leaves the pinned range raises a binding fault at the consumer, which suspends the affected capability. A provider of a delegated Actuator satisfies every requirement on the Actuator (Chapter 7).

### Objectives {#sec:objectives}

Objectives are declared as templates over objective KPIs of the catalog, each with its unit and measurement methodology. Each objective names its KPI and its direction — minimize, maximize, hold below, hold above or hold within — and its target, either bound by the request when the descriptor is issued for instantiation or fixed in the descriptor. It declares the window over which its status is evaluated for assurance and the margin within which the status counts as at risk, and it may carry a rank among the agent's own objectives, which the agent's Decision Engine uses and which has no effect on arbitration. Targets bound by the request are supplied once, when the descriptor is issued for instantiation, and are fixed for the life of the instance; a change of target values is made by a new agent (@sec:servicetree). At admission the platform registers the KPIs of the agent's objectives with the conflict fabric as the KPI side of the agent's registration (Chapter 10).

Objective status is evaluated over the evaluation window. For an objective that holds a KPI below a target *T* with an at-risk margin *m*, the status is *met* while the KPI stays at or below *T*(1 − *m*), *at risk* while it lies above *T*(1 − *m*) and at most *T*, and *not met* above *T*. An objective that holds a KPI above a target is evaluated symmetrically, and one that holds it within a range applies both conditions to its two targets. An objective to minimize or maximize a KPI with a target is evaluated as holding it below or above that target; without a target it has no status and serves only the agent's own Decision Engine.

### Scope {#sec:scope}

The scope part declares the primary domain in which the agent observes and acts — the inter-domain level for a global agent — and, where a delegation crosses a domain boundary, the secondary domains of the providers concerned. It declares the selector dimensions in which the concrete scope of an instance is expressed and which every message carries as scope tags: region, site, slice, tenant, technology and the like. It declares the observation scope, as the classes of managed objects observed and the metrics of the catalog read, and the control scope, as the classes of managed objects whose parameters may change and the control parameters of the catalog that may change. It may bound the number of managed objects an instance may be granted, and admission rejects an instantiation beyond that bound.

Scopes nest. For every agent the control scope shall be contained in the observation-justified scope, which shall be contained in the declared domain scope, which shall be contained in the agent's trust domain. The observation-justified scope comprises the classes of managed objects for which the agent's evidence — its own Monitoring System, or a delegated Monitoring System or Analytics Engine — includes at least one metric: an agent changes only what it can observe. At instantiation the declared scopes are bound to concrete identities, once, and the same nesting holds for them.

### Action space {#sec:actionspace}

The action space is the set of actions the agent may request. Most of the framework's bounds act on it: the egress gate of the Decision Engine, the registration with the conflict fabric, the last-mile check of the Actuator and the platform's enforcement of stability all apply to it. Each action type of the catalog that the agent may request appears once in the action space, with:

- its targets, as the class of managed objects and the control parameters changed, contained in the control scope;
- the bounds of each parameter, as a minimum, maximum and step, or an enumeration of permitted values;
- a rate limit, as the largest number of executions per target in a period;
- stability controls: the shortest interval between two executions on the same target, the shortest time a change remains in effect before an execution that reverses it, the largest change of each parameter in one execution, and, for changes applied progressively, ordered stages, each with a fraction of the targets and a dwell time;
- preconditions on the state of the target, evaluated by the Actuator's runtime before submission;
- a verification method — observation by the Monitoring System, a query of the controller's state, or unverifiable — with its timing, either within the transaction or deferred with a deadline;
- its idempotency, and whether rollback is supported through the rollback method of the catalog entry;
- the path by which the action is expected to be authorized: an action envelope, a distributed policy, or mediation of each intent (@sec:advance).

An action type whose effect cannot be verified through a path independent of the controller's acknowledgement is declared unverifiable. Such an action type is admitted only with its targets listed individually at instantiation, with a rate limit at or below the ceiling for unverifiable execution that its catalog entry sets, with every execution reported to the DMO as it occurs, and under elevated scrutiny in evaluation. These restrictions bound where and how often such an action is taken, and leave the authority of the agent that takes it unchanged: an agent in the closed loop with full authority executes an unverifiable action type within them without approval. Its outcome is acknowledged but unverified by construction.

### Capability functions {#sec:functions}

For each capability performed in full or in part, the descriptor declares how its contributed logic is invoked and what it consumes and produces. Every capability declares its technique class, its trigger, its maximum concurrency where applicable and a block of parameters. The parameters configure the contributed logic; the platform passes them on without interpreting them, and they count as configuration, outside the extension mechanism.

- The **Monitoring System** declares its observation contract, whose schema carries measurements only; its metrics, each with its catalog entry, its kind, its unit, its sampling and its aggregation over the window; its sources, in order of precedence, each with its kind — such as the key performance measurements of the radio access network, controller telemetry, network management protocols, monitoring stacks or context brokers — and its acquisition pattern; its trigger, periodic, on events, on a schedule or on request through an exposed contract; and the quality signals it produces, among them loss and delivery latency.
- The **Analytics Engine** declares the insight types it produces, each with its schema; the observations or data products it consumes and the feature set it requires; its serving mode, streaming through an endpoint or batch as a job; where a model is used, its validity conditions and its models; any fallback heuristic, used only where its failure policy selects it; and its trigger.
- The **Decision Engine** declares the insight types it consumes, or the metrics it observes where it has no Analytics Engine; the input coverage below which its degraded-evidence behavior applies and the confidence below which its low-confidence behavior applies; whether its logic is interpretable; the reason codes it may use in a rationale; the constraints it holds itself to; the longest validity an intent may carry; for a generative technique, the read-only tools it may call; its models; and its triggers, which include outcomes, the expiry of verdicts and notifications of the conflict fabric.
- The **Actuator** declares its technique — deterministic logic, or optimization with deterministic execution; its controller binding, such as the northbound interface of the transport SDN controller, radio control through the near-real-time RAN intelligent controller, configuration management, the lifecycle interface of a DMO or, for a global agent, the IDMO's delegation interface; the pinned version of the controller interface and the range of versions accepted; the action types it executes; the time after which an unanswered transaction is unresolved; and the number of transactions it may run at once on distinct targets.

### Interfaces {#sec:interfaces}

The interfaces part declares, for each logical flow of the agent, its kind, its producer and consumer, the schema of its semantic object, the bindings permitted for it, the highest rate at which it is produced, the freshness its consumer requires, the delivery guarantee it needs (Chapter 8) and, for a real-time agent whose flow may leave the local runtime, the latency bound the flow achieves together with its evidence. Flows that may travel on the Data Continuum name the data product they use. An agent that acts as a provider declares the contracts it exposes — their flow, schema, interaction pattern (publication, or request and response), interface profile and the trust domains that may consume them.

The DMO selects the binding of each flow at realization, from those the descriptor permits. The bindings that may be permitted follow from what each flow carries:

- an **observation** flow is bound within the local runtime or, as a governed stream, on the Data Continuum;
- an **insight** flow is bound within the local runtime, on a direct binding for compact insight consumed across a runtime boundary, or on the Data Continuum for derived artifacts such as features, embeddings and series;
- an **intent** flow is bound within the local runtime or on a direct binding, and reaches the conflict fabric through the fabric's own interface;
- an **outcome** flow is bound within the local runtime or on a direct binding to the Decision Engine, and is published on the Data Continuum, where the DMO and assurance consume it;
- the Actuator's interaction with its controller is a southbound binding, always by request and response.

The bindings of a loop are set up by the DMO when it realizes the agent. The management bus carries service intents and domain control: a global agent's delegation requests, the delegations and the DMOs' reports, and the lifecycle and authority events of an agent on its own topic. A message on the bus may refer to a data product, and the data product itself travels on the Data Continuum. A request to an exposed contract of the request-and-response kind is a control message on the bus, and its result is returned on a binding permitted for the flow of that contract.

### Operations {#sec:operations}

The operations part declares what starts the agent's cycles and the timing the agent commits to: its operating mode, its latency class, its loop budget within the range of that class, the latency each capability needs at the 99th percentile, and its class policy, which is to accept a lower class or to be rejected if the declared class cannot be met (@sec:assign).

The operating mode states what starts a cycle. A continuous agent is driven by a periodic trigger, an event-driven agent by events or by the arrival of its inputs, a scheduled agent by a schedule, and an on-demand agent by requests received through a contract it exposes with the request-and-response pattern. The requester of an on-demand agent is open and undeclared: a deliberate intervention of an operator, another agent that needs the agent's output, or an orchestration or service function that determines that the agent is required. The operating mode governs what starts a cycle and nothing more: once its cycle begins, an on-demand agent of any composition class is bound by the same authority ceiling, the same mediation and the same action space as any other agent. The trigger of the agent's entry capability — the first of its Monitoring System, Analytics Engine and Decision Engine performed in full or in part — agrees with the mode. Between the runs of a scheduled agent and between the requests to an on-demand agent, its capabilities remain instantiated and keep their authority state.

### Physical deployment {#sec:deployment}

The physical deployment part declares, for each capability, the tiers at which it may be placed, in order of preference — device, edge, regional or central; the locations to which placement is restricted; affinity with the data source, with another capability or with a transport anchor, and separation constraints; the resources of each replica, as processing, memory, accelerators, storage and bandwidth; the number of replicas; whether the capability is stateless, stateful, or stateful with its state retained into each new generation; and its artifact, as a software image identified by its digest or the serving endpoint of a capability served by a model. It may declare groups of capabilities that share a host, and whether and under which conditions a capability may be moved by the orchestration of the Data Continuum.

Admission computes the effective latency class from the placement that the DMO, or the owning AI/ML domain for a global agent, proposes within these constraints (@sec:assign). The constraints also bound the orchestration of the Data Continuum: a move of a capability outside its allowed tiers, locations, affinities or conditions of migration requires a new placement by the same party, and every move is a lifecycle event that increments the generation (Chapter 9); the owning AI/ML domain reports a global agent's move to the IDMO first, which assigns the new generation.

### Policies {#sec:policies}

The policies part declares the authority mode, as the highest authority the publisher permits (@sec:ceilings); the conflict-resolution policy the agent submits to — priority, arbitration, negotiation or hierarchical; the priority band it requests and the levels of urgency it uses within that band, the effective band being assigned from the service tier; and any authority it requests in advance: an action envelope, with the action types it covers and bounds within those of the action space, or a distributed policy.

A distributed policy is requested by the agent, and granted only on that request. An agent that needs to establish freedom from conflict locally, without a round trip, declares the request in its descriptor, and admission establishes whether the rest of the descriptor warrants it. Where it is granted, the fabric supplies the policy by which freedom from conflict is determined, and the agent's runtime evaluates it locally: an intent that satisfies the policy proceeds without a round trip, and an intent that does not satisfy it, or for which the evaluation is indeterminate, is submitted and awaits its verdict. Most agents neither request nor receive a distributed policy.

### Failure policy {#sec:failurepolicy}

The failure policy declares, for every capability that is present, the behavior its runtime applies when the capability cannot perform normally. Every situation listed for a capability is declared, and each declaration takes one of a fixed set of values; the capability runtime executes the declared behavior, whatever the contributed logic does, as specified in the capability chapters.

- For the **Monitoring System**: the response to loss of a source — reduced sampling, publication of a gap indicator only, degradation to cached values marked as cached, or halting publication; the staleness threshold beyond which observations are marked stale; the cadence at which it publishes its own health, independently of the flow of data; and, on partial loss of scope, publication with coverage, which is the only behavior permitted, so that every narrowing of scope is visible.
- For the **Analytics Engine**: the response to stale input — reporting that no insight is available, lowering the reported confidence, or a declared fallback; the input coverage below which it reports that no insight is available; the response to input outside the model's validity — reporting that no insight is available, or publishing with the validity flag; the response to an unavailable model — reporting that no insight is available, a declared fallback, or the previous model; and the response to drift, which signals it at the least and may add a fallback or withdraw the insight.
- For the **Decision Engine**: the responses to low confidence, to degraded evidence and to unavailable insight — a declared safe intent, no action, or for low confidence a request for arbitration, and for degraded evidence the advisory path; the response to an unresolved conflict — deferral, a safe intent, or abandonment; the response to a failed actuation — deciding again, holding or abandoning, with the largest number of re-decisions per objective in a window; and, where any response selects it, the safe intent itself, within the action space.
- For the **Actuator**: the retry policy, as the largest number of attempts, the window and the backoff; whether a retry requires a read-back first, a direct retry being permitted only for idempotent actions; the behavior on an unresolved transaction — read back and decide, or hold and escalate; the behavior on an unverified outcome — retry with read-back, hold and escalate, or roll back; and the behavior on terminal failure — hold or roll back, with the target of escalation.

### Model hooks {#sec:modelhooks}

The model hooks declare each model the agent uses: its identity in the model registry of the AI/ML domain, its pinned version and the digest of its artifact; whether it is embedded in the capability or served at an endpoint; the feature set it consumes and its version; its input and output schemas; the use the AI/ML domain approved for it; and its provenance, as the identities of its training run and its evaluation report. They declare the update policy — whether a model may be replaced while running, the validation gates, rollback to the previous version, and the adaptation permitted: none, updates of weights, or accumulation of context with its bound and reset condition; the drift and health signals required; and the fallback logic applied when the health of the model is degraded — baseline rules, the previous model, or advisory operation.

A model is bound by its pinned identity and digest, so that the model serving is exactly the model admitted. An artifact embedded in the capability and an endpoint serving the same model are contractually equivalent: both produce the same insight schema, and an endpoint additionally declares its measured inference latency. The operations of the model lifecycle — training, retraining, recalibration, validation, promotion and the exchanges with the model registry — take place away from the decision path.

### Ownership and integrity {#sec:ownership}

The ownership part names the party accountable for the agent in operation; its stakeholder role — infrastructure operator, service provider, vertical tenant or end user; its trust domain, which bounds its scopes and keys the pseudonymization of its data; the policy governing access to its observations and exposed data; and an operational contact. An agent whose stakeholder role is a vertical tenant or an end user includes the tenant among its scope selectors.

The integrity part carries a hash of the descriptor's content in a canonical form, which excludes the signature, so that a descriptor yields one digest however it was written; the publisher's signature over that hash; a software bill of materials for every artifact, pinning each software dependency by version and digest; attestations of the artifacts where the trust domain requires them; and the platform services the agent requires, each with a minimum version. The signature is verified at admission against the key registered for the publisher in the agent's trust domain, and a descriptor whose hash or signature fails to verify is rejected before any other check is made.

### Extensions {#sec:extensions}

Extension fields carry declarations that the normative structure cannot express. An extension field, and an extension type — an insight type, action type, objective KPI, metric, verification method or reason code not yet in the catalog — is named with the prefix of its publisher. Extension fields are permitted at the top level of the descriptor, within the capability functions and within the model hooks. The parts that bound authority — scope, action space, policies, failure policy, interfaces, physical deployment, ownership and integrity — use the normative structure throughout, and an extension action type is declared in the action space with every attribute of @sec:actionspace, exactly as a catalog type is. The presence of any extension field, or of any reference to an extension type, makes the descriptor one of extension conformance (@sec:extension).

### Validity rules {#sec:validity}

A descriptor is valid when it satisfies every validity rule. The rules can be checked on the descriptor alone, together with the schemas and catalog entries it refers to, without the registry, the proposed placement or the values bound at instantiation. They are applied before admission: a descriptor that fails any of them is not submitted to admission, and the failure is reported with every rule violated. The rules cover:

- **structure** — the descriptor follows a supported version of the descriptor structure, and is a global agent descriptor exactly when its primary domain is the inter-domain level;
- **composition** — the capability modes form a composition class; every partial capability lists a subset within the declared scope, insight types or action space; every delegation is complete and respects the rule on crossing domains, and the secondary domains are exactly those its delegations require;
- **declared behavior** — a complete failure policy is declared for every capability present, with a safe intent where one is selected; closed-loop and open-loop agents declare at least one objective, and every objective KPI resolves in the catalog;
- **clean contracts** — the observation contract carries measurements only, insight schemas carry no action content and the intent schema carries no controller commands;
- **actions and scopes** — every action type declares every mandatory attribute and lies within the control scope, and the control scope lies within the observation-justified scope;
- **conditions** — every condition follows the fixed structure for conditions, names only operands declared in the descriptor and stays within the permitted depth;
- **timing** — the loop budget lies within the range of the declared class, an offline agent has no action space and no Actuator, every capability present has a deployment entry and a declared latency, the trigger of the entry capability agrees with the operating mode, and a real-time agent meets the conditions of its class (@sec:assign);
- **mediation and actuation** — every action type on the envelope path is covered by the requested envelope and every action type on the policy path by a request for a distributed policy, a direct retry is declared only for idempotent action types, and the Actuator's technique is deterministic;
- **techniques and models** — a generative Decision Engine declares only read-only tools that resolve in the catalog, and every model is pinned by version and digest;
- **extensions, bindings and references** — extension fields appear only where they are permitted and carry their publisher's prefix, the permitted bindings of every flow lie within those allowed for it, and every reference to the catalog resolves to an existing entry version;
- **integrity** — the content hash matches the canonical form and the signature verifies against the publisher's key;
- **global agents** — the controller binding of a global agent's Actuator is the IDMO's delegation interface, its action types are operations on delegations, and its class is non-real-time or offline;
- **tenancy, metrics and authority** — an agent of a tenant or end user includes the tenant among its selectors; every metric lies within the observation scope with the unit, the arithmetic and the sources its catalog entry permits; and an agent whose decision logic is not declared interpretable has a ceiling no higher than the closed loop with reduced authority.

Checks that depend on the registry, the placement or the service request belong to admission (Chapter 9).

### Versioning, immutability and compatibility {#sec:versioning}

A descriptor is identified by its identity and its version. An admitted version is immutable: any change to its content, including its artifacts, models or parameters, produces a new version, which is admitted as a new descriptor. The registry records the content hash of every admitted version, and every instance refers to exactly one version.

The version number conveys compatibility to the consumers of the agent's exposed contracts: its major part increases where an exposed contract changes incompatibly, its minor part where one is extended compatibly, and its patch part where every exposed contract is unchanged. Consumers of delegated capabilities declare the provider versions they accept as a range, and a provider outside that range raises a binding fault at the consumer. Moving a running instance to a new version of its descriptor is an update controlled by generation (Chapter 9). Every descriptor states the version of the descriptor structure it follows, and the registry lists the versions that admission supports.

### The agent service tree {#sec:servicetree}

An agent is requested through its descriptor, which carries a service tree declaring the services each of its tuples requires in order to function; instantiating the agent instantiates those services. A Monitoring System tuple raises a service for the observations it collects, an Actuator tuple raises a service for the controller path it drives, and the tuples interconnect to constitute the agent. Each service is of one of four kinds — a subscription to a data product, a controller binding, a model endpoint or a platform service — is bound by its contract, with no address, and is exclusive, except that a collection service of a Monitoring System may be declared shared and read-only. The tree also declares the bindings between tuples that close the loop, the operational timeout within which the agent expects its own exchanges to complete, and, for a global agent, the domains it spans.

The descriptor passes through the shared platform pipeline of an AI/ML domain and is then issued to the orchestrator that its level designates, together with the values it leaves to instantiation: the target values of the objectives bound at that time and the concrete identities of its scopes. A global agent descriptor, describing an agent that spans more than one domain, stays with the AI/ML domain that admitted it, its owning AI/ML domain, which realizes the agent's own tuples and registers the agent with the IDMO; the IDMO resolves the service tree into the delegations it implies, one per domain, and issues each to the DMO of the domain concerned. A local agent descriptor, describing an agent confined to one domain, is issued directly to that domain's DMO. Each DMO executes the part of the tree that falls to it as orchestration internal to the domain, which is what a DMO does for any service scoped to its domain.

This is distinct from the service orchestration pipeline, in which a customer-facing service is decomposed into one resource-facing service per domain and dispatched after a check of feasibility across the participating domains. That pipeline is deterministic and runs in parallel with the agent framework; the two work independently, and where both contend for the same resource the orchestration pipeline holds a marginal priority, because its behavior is deterministic. A resource-facing service carries no agent content, and the monitoring flag it may carry provisions a monitoring capability in a domain without declaring, requesting or configuring an agent.

Where a service in the tree cannot be instantiated, the agent stays down: a tuple whose required service is absent cannot perform its capability, and an agent assembled from such tuples would hold resources while failing its objective. For a global agent the IDMO issues the delegations all or none on the same reasoning: where a domain refuses a delegation that the agent's activation requires, the IDMO withdraws the others.

The values bound at instantiation are bound once. A change to an agent's objective, scope or service tree is made by a new agent, which replaces the incumbent as described in Chapter 9. Scaling is a lifecycle operation on the running instance, applied by the owning management function on the recommendations of assurance, and leaves the descriptor unchanged.

### Delegations {#sec:delegations}

A delegation, issued by the IDMO on the request of a global agent, assigns one domain an outcome to achieve, the scope in which to achieve it and the authority envelope within which its DMO acts without referring to the IDMO. It identifies itself, the global agent at whose request it is issued and the target domain. It states the objective, as KPIs and target values; the managed objects and services in scope; the capabilities the domain realizes or reuses to fulfill it; the authority envelope, as the decisions and actions the DMO may take autonomously, their quantitative limits and their validity; what the domain reports northbound — features, summaries and events, their cadence and the data products or bindings used; whether the global agent's activation requires it and whether the agent may operate degraded without it; and its validity. A delegation carries a version that increases with every update, and an update carries the complete document.

A DMO answers a delegation with accepted, rejected or escalated, together with a reason code. A DMO rejects or escalates any delegation, update or intent that would violate a local safety or regulatory constraint; local safety prevails over every delegation, and the IDMO handles a rejection as a normal outcome and reports it to the owning AI/ML domain. A repeated delegation, update, activation or termination request returns the existing state, so that the local agent is created once.

A global agent obtains its delegations through delegation requests, which its Actuator sends to the IDMO over the management bus. A request names the agent and its generation, the service concerned and the change sought with its limits. The IDMO checks the request against its own copy of the agent's authority, which sets the domains the agent may act on and how far, and refuses a request from a retired generation as stale. From its service map the IDMO finds the domains the service crosses, prepares one delegation for each and issues them all or none: where one DMO refuses its delegation, the IDMO withdraws the others and the service stays as it was. The DMOs report on every delegation to the IDMO, and the owning AI/ML domain follows those reports, with the IDMO's service map and registries, through its read link.

### Resolved configuration and registry entry {#sec:registryentry}

On realizing an agent instance, the DMO — or, for a global agent, its owning AI/ML domain — returns the resolved configuration. It records the identities of the realized instance and its generation; the realization pattern selected; for each capability, whether it was deployed, bound to a discovered provider agent or reused from an existing capability; the placement of each capability, as its tier and host; the endpoint of each capability; for each binding, its flow, kind, endpoints, state and measured status; the effective latency class and budget assigned at admission; the current authority state and ceiling; and the warnings recorded at admission, such as a lowered latency class or an action type demoted to unverifiable.

The registry entry of each instance is held in the authority records of the AI/ML domain that admitted the agent, its only writer, and is mirrored read-only in the other AI/ML domains, so that the registry is one logical store across them. It holds the identity of the instance, of its descriptor and of the descriptor's content hash, and, where applicable, of the global agent, the delegation and the owning AI/ML domain; the current generation; the classification; the authority state, ceiling and priority band; the granted scopes and the registered action space with its bounds as narrowed by the granted authority; the registration with the conflict fabric, with its control parameters and KPIs, its conflict-resolution policy, its action envelope grants with their bounds and expiry, and the version of any distributed policy granted; the timing, as the operating mode, the effective class and budget and the declared and measured latency of each capability; the failure policy and stability controls; the binding records with their measured status; and references to the instance's assurance record and evaluation windows.

The DMO holds the enforced copy of the entry for a local agent, and the owning AI/ML domain for a global agent, whose authority the IDMO also keeps in a copy of its own to check every delegation request. The registry entry is the single source of truth about authority: the conflict fabric resolves against it, through the merged view of the AI/ML domains, and the capability runtimes consult its enforced copy — through a cache refreshed at every change of generation — for the authority state, the bounds and the grants of the instance.

## The type catalog {#sec:catalog}

The type catalog holds the definitions to which descriptors refer. A descriptor refers to catalog entries by identity and version, and a reference that does not resolve makes the descriptor invalid. The catalog is one of the shared platform services hosted in the AI/ML domains and serves every domain. It holds entries of ten kinds:

- **metrics**, each with its unit, the class of managed object it describes, its definition and the kinds of source that supply it;
- **control parameters**, each with its class of managed object, its value type and unit, the controller bindings that set it and the method by which it is read back;
- **action types**, each with its target class, the control parameters it changes, the schema of its parameters, its default idempotency, the verification methods available, its rollback method and its mapping to the operations of each controller binding that supports it;
- **insight types**, each with its schema, its meaning and the class of object it is about;
- **objective KPIs**, each with its definition, unit and measurement methodology in the form of the UNITY-6G KPI definitions, and its link to the UNITY-6G KPIs;
- **verification methods**, each with its read-back path — observation by the Monitoring System or a query of the controller's state — and its typical latency;
- **controller bindings**, each with its kind of controller, interface and version, supported action types and southbound adapter;
- **source kinds**, each with its protocol and its guarantee of read-only access;
- **reason codes**, each with its category — decision, mediation, actuation or lifecycle — and its meaning;
- **service contracts**, each with its contribution class, provider, interface and version and, for a platform service, the point at which the platform consumes it.

Entries are versioned and owned. Domain owners own the metrics, control parameters, action types, controller bindings and source kinds of their domains; the framework owns its reason codes and verification methods; objective KPIs and their measurement methodology are owned by the UNITY-6G KPI definitions. An entry version referred to by an admitted descriptor is immutable. Extension types declared in descriptors are candidates for adoption into the catalog under the path of promotion described in @sec:extension. The initial content of the catalog is part of the companion implementation specification.

## Execution model {#sec:running}

### Capability runtime and contributed logic {#sec:runtime}

Every capability of an agent instance consists of contributed logic hosted by a capability runtime. The runtime is supplied by the platform and is the same for every agent. It may be linked into the capability's process as a library or placed beside it with a local interface to the contributed logic; the choice leaves its obligations unchanged. The runtime performs every exchange on the capability's bindings, computes every field the platform vouches for, operates every gate, holds every counter, rate limit and timer, and performs every southbound submission. Contributed logic performs its function: it receives inputs from the runtime and returns outputs to it.

Contributed logic opens no bindings, bus sessions or controller sessions of its own. Two forms of input and output are permitted to it, both declared in the descriptor: a Monitoring System may read, read-only and within its observation scope, from the data sources declared in its function, and a Decision Engine of generative technique may call the read-only tools declared in its function. The only path from an agent to the network is an intent executed by its Actuator.

Each invocation of contributed logic passes through five stages (@fig:cycle). On ingress the runtime validates the envelope, the schema and the generation of every input. Before the logic, a gate applies the checks that decide whether the logic is invoked at all — the authority state, the quality of the evidence, the validity of the model's input and the budgets — and executes the declared failure behavior instead where a check fails. The contributed logic then runs under its function contract and within its deadline. After the logic, a gate checks the output against its contract, the agent's bounds and its stability controls, and performs mediation for intents. On egress the runtime computes the fields the platform vouches for, stamps the envelope and publishes on the permitted binding.

![The five stages around every invocation of contributed logic](/home/claude/d24v8/figs/cycle.png){#fig:cycle width=12.5}

### Function contracts and cycle order {#sec:cycles}

The runtime invokes contributed logic through the function contract of its capability. A function contract is a logical signature: it fixes what the logic receives and what it returns, and leaves the programming language and the transport between runtime and logic open.

- The Monitoring System's function, triggered periodically, by a source event, on a schedule or on request, receives the window, the view of the granted scope and its declared sources, read-only, and returns measurement records, each with its object, metric, value, unit, event time and sample quality.
- The Analytics Engine's function, triggered by the arrival of its inputs within a batching window, periodically, on a schedule or on request, receives the observations or data products consumed, the features and the context, and returns insights, each with its type, payload, the model's confidence, the scope it concerns and its validity window.
- The Decision Engine's function, triggered by the arrival of insight, periodically or on a schedule, and also by outcomes, expiries of verdicts and notifications, receives the insights (or observations where the agent has no Analytics Engine), the status of its objectives, the state of the controlled objects, a view of its action space and bounds and its live grants, and returns either no action or proposed intents, each with its action type, targets, parameters, validity window, urgency, decision confidence and rationale.
- The Actuator's function, triggered by the arrival of an intent, receives the mediated intent and the state of its target, and returns controller commands. The function is deterministic and has no side effects.

The runtime executes the cycle of each capability in a fixed order. A step that fails ends the cycle with the consequence the capability declares, and the failure is reported to the DMO as a lifecycle or conformance event.

The **Monitoring System** cycle supplies the window and the view of the granted scope, invokes the collection within its deadline, discards every record outside the scope — recording each as a conformance fault — and validates metric identities and units against the observation contract. It then computes the scope coverage, marks records older than the staleness threshold as stale, stamps the envelope and publishes, pseudonymizing the scope tags that identify a tenant or a slice where the binding crosses a trust boundary.

The **Analytics Engine** cycle assembles the inputs received for the trigger and computes the quality of the input from their coverage and age. Where coverage is below the declared minimum or the age above the declared maximum, it executes the declared input behavior without invoking the logic. It evaluates the validity conditions over the input features and sets the validity state; where the input lies outside the conditions and the declared behavior is to report that no insight is available, it does so without invoking the logic. It then invokes the analysis within its deadline, checks each returned insight against the declared types and their schemas, rejects any content shaped like an action, attaches the input quality, the validity state and the model's provenance, records the inference latency, stamps the envelope and publishes.

The **Decision Engine** cycle runs one cycle at a time for each agent instance:

1. It reads the authority state. In the states admitted but not active, monitoring only and suspended the logic is not invoked; in the advisory state the outputs are routed as recommendations.
2. It checks the budget of re-decisions of each objective; where a budget is exhausted, it raises an event that the objective is unachievable and does not invoke the logic for that objective.
3. It evaluates the evidence. Where an input is flagged as degraded or its coverage lies below the declared minimum, it executes the declared behavior for degraded evidence; where no usable insight is available, the declared behavior for that case. In either case the logic is not invoked.
4. It invokes the decision logic within its deadline, and executes the declared low-confidence behavior for each proposal whose confidence lies below the declared threshold.
5. It checks each proposal against its contract — the schema of the intent, the action type within the action space and any declared restriction, the parameters within their bounds as narrowed by the granted authority and the authority state, the targets within the granted control scope, and a complete rationale — and applies the stability controls and the rate limit of the action type. A proposal that fails is dropped or suppressed and recorded as a conformance fault.
6. It mediates. A proposal within a live action envelope proceeds with the reference of the grant; a proposal for which a held distributed policy is satisfied proceeds with the record of that evaluation; every other proposal is submitted to the conflict fabric, and the cycle waits for the verdict.
7. It applies the verdict. On allow, the proposal proceeds. On modify, the proposal is replaced by the returned bounded alternative, which is checked again as in step 5 and treated as a denial if it fails; the bounds of a verdict apply to the proposal submitted and are not carried over to later proposals. On defer, the proposal is held until its time to retry, when the cycle resumes from step 1. A denial, and a timeout of mediation, execute the declared behavior for an unresolved conflict.
8. It assigns the correlation identity, stamps the envelope with the mediation reference and emits the intent to the Actuator, or publishes it as a recommendation in the advisory state.

The **Actuator** transaction runs one transaction at a time for each target of an agent instance:

1. It validates the intent's envelope and generation, and the presence and liveness of its mediation reference.
2. It validates the intent again against the registry: the action space, the granted control scope, the bounds and expiry of the live grant, and the authority state.
3. It applies the rate limit and the serialization per target, and evaluates the declared preconditions against the state of the target.
4. It invokes the translation within its deadline, and checks that every returned command is a controller operation that the catalog maps to the intent's action type.
5. It submits the commands through the southbound adapter and waits at most for the actuation timeout. An explicit refusal is classified as rejected; a timeout or a loss of transport as unresolved; an acknowledgement proceeds to verification.
6. It verifies. Verification within the transaction reads the state back through the declared method and yields acknowledged and verified on a match and acknowledged but unverified otherwise. Deferred verification publishes an unverified outcome marked as provisional, and publishes the final outcome when verification completes or its deadline expires.
7. It applies the declared retry and rollback rules (Chapter 7), returns the outcome to the Decision Engine over the loop's binding and publishes it on the Data Continuum for the DMO, and closes the correlation.

A failure of the translation, whether an error or an overrun, ends the transaction as rejected for a failed translation: nothing was submitted, and the state of the target is known.

### Deadlines {#sec:deadlines}

Each invocation of contributed logic has a deadline. The declared latency of a capability — its latency at the 99th percentile, $d_i$ — is the minimum the capability requires to complete its work, and the loop's budget is divided around it (@fig:budget).

The time that actuation needs is provided for before any slack exists. The effective loop latency *L* (@sec:assign) contains the declared latency of the Actuator and the mediation and verification terms of its action types, so the slack $S = B - L$ of an agent with effective budget *B* is what remains once actuation is provided for. The slack is shared between the capabilities of the loop in proportion to their declared latencies: the deadline of capability *i* is $d_i + S \cdot d_i / \sum_j d_j$, so that the deadlines of one loop, together with its transport, platform overhead, mediation and verification terms, add up to its budget. Every deadline is at least the declared latency of its capability, and the deadline of the Actuator keeps its full share whatever the capabilities that precede it need.

![A 50 ms loop budget: the time to act is booked first, and each step has its own margin](/home/claude/d24v8/figs/budget.png){#fig:budget width=15.5}

The share of slack in a deadline is a tolerance against variation, and the declared latency remains the commitment. The runtime measures each capability against its declared latency, and a capability whose measured latency at the 99th percentile exceeds it is in breach of its declaration, which the platform resolves by replacing declared latencies with measured ones and, on a sustained breach, assigning a lower effective class (@sec:assign). An analytics step that runs slower than planned therefore consumes its own tolerance, and the time provided for actuation stays intact.

Where *L* exceeds the declared budget, no slack remains and the budget cannot provide for actuation. The agent is then admitted at a lower class or rejected, as its class policy decides (@sec:assign); every admitted agent has deadlines its actuation can meet. For the offline class, the deadline of each invocation is its declared latency.

An invocation that exceeds its deadline is abandoned by the runtime and treated as an error of the logic: the Monitoring System publishes a gap for the window, the Analytics Engine reports that no insight is available, the Decision Engine emits no intent in that cycle, and the Actuator ends the transaction as rejected for a failed translation.

### State, isolation and sharing {#sec:state}

Contributed logic may hold state. That state is private to one capability of one agent instance and is keyed by the instance. Where the physical deployment declares a capability stateful, its state is persisted in the state store that the DMO provides; where it declares the state retained, the state is restored into each new generation; otherwise a new generation starts with empty state.

The runtime's own safety state — the budgets of re-decisions, the retry counters, the windows of the rate limits, the timers of cooldown and reversal, and the table of open correlations — is held in the state store and survives every restart, migration and change of generation. A new generation inherits it: restarting an agent leaves every limit the agent has reached in place.

Agent instances share no state. A read-only collector of a Monitoring System may serve several instances only where the service trees of the instances it serves declare the collection service shared and read-only, and it then publishes a separately scoped logical stream for each instance.

### Time base {#sec:timebase}

Every observation carries the event time at its source and the ingest time at the Monitoring System runtime. Where a source supplies no event time, the runtime stamps the time of acquisition and marks the event time as derived from it. The clocks of the components of one loop are synchronized to within 100 µs in the real-time class, 1 ms in the near-real-time class and 10 ms in the non-real-time class, so that loop time, reconfiguration time and staleness are measured on a common time base.

## Latency classes and loop budgets {#sec:latency}

### The latency classes {#sec:classes-latency}

The latency classes of the framework are the control-loop timescales of the open radio access network, adopted unchanged, with an offline class added for loops that evaluate, predict or plan without acting. Because the boundaries are those of the standard, a class has the same meaning in every domain: a transport, orchestration or non-terrestrial loop is placed by its timescale into the same classes as a radio loop, and each class corresponds to a tier of deployed infrastructure with known timing.

- **Real-time**, with a loop budget below 10 ms, for applications at the distributed and central units and at access points, beside the data they act on. Every flow of the loop meets a declared latency bound and the bounds together lie within the budget; every action type is covered by an action envelope or a distributed policy; verification is deferred; and the guardrails on the path of each message are local and of constant time.
- **Near-real-time**, with a budget from 10 ms to 1 s, for applications of the near-real-time RAN intelligent controller and transport loops that respond to link events. Action envelopes are permitted, and verification takes place within the transaction by default, deferred only for action types whose read-back is slow.
- **Non-real-time**, with a budget of 1 s and above, for the non-real-time controller and service management and orchestration, the loops of the IDMO and the DMOs, planned changes of transport paths, and global agents. Every intent is mediated within the loop unless a standing grant covers it, and every actuation is verified within the transaction.
- **Offline**, with no budget, for evaluation, prediction and planning without acting. Offline agents are observation, analytics and open-loop agents, and hold no authority to actuate.

The real-time class carries the tightest commitments of UNITY-6G: real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms of the decision, and Open RAN real-time control loops below 10 ms. Open implementations of applications hosted at the distributed unit have been measured closing control loops in under 450 µs on average, so the class is reachable with a wide margin.

### Loop time and reconfiguration time {#sec:looptime}

Loop time is the time from the event time of the earliest observation that contributed to a decision to the enforcement of the resulting action at the managed object. Reconfiguration time is the time from the emission of the intent to the same enforcement. Verification establishes enforcement: its time is the application time reported in the read-back evidence or, where the managed object reports none, the time of the controller's acknowledgement of the change that verification confirmed. A cycle whose outcome is other than acknowledged and verified has no established time of enforcement; it is excluded from the statistics of loop time and reconfiguration time and counted separately. The KPIs on real-time reconfiguration are measured as reconfiguration time, and the KPI on Open RAN control loops as loop time.

### Effective latency and class assignment {#sec:assign}

Every agent declares a latency class, a loop budget within the range of that class, the latency of each of its capabilities at the 99th percentile, and a class policy. At admission the platform computes the effective loop latency *L*, for the placement proposed by the DMO, as the sum of five terms:

- **capability latency**: the declared latency of each capability or, for a delegated capability, the provider's declared figure;
- **transport**: the latency at the 99th percentile of each binding between the capabilities, for its kind and the pair of placements, as published by the DMO, or, within one host, the figure the runtime publishes;
- **platform overhead**: the declared overhead of the capability runtimes per cycle, which stays within 5% of the budget at the 99th percentile and within 0.5 ms in the real-time class;
- **mediation**: zero for an action type covered by an envelope or a policy; otherwise the fabric's measured verdict latency at the 99th percentile for the mode of mediation the action requires — within a domain, across domains or at orchestrator level — or, where no measurement exists, the fabric's declared timeout for that mode;
- **verification**: the latency of the declared verification method at the 99th percentile for an action type verified within the transaction, and zero for deferred verification.

The mediation and verification terms depend on the action type, so the sum is computed for each action type of the action space and *L* is the largest result. The platform then assigns the effective class. Where *L* lies within the declared budget *B*, the effective class is the declared class and the effective budget is *B*. Otherwise the DMO evaluates the placements available to it that would sustain the declared class — placing capabilities together, or running inference on more capable compute — and uses one where it exists, and the computation is repeated for that placement. Where no such placement exists, the class policy decides: an agent that accepts a lower class receives the class whose range contains *L*, with *L* as its effective budget and the lowering recorded as a warning in the resolved configuration; an agent that requires its declared class is rejected.

The effective class governs composition, deadlines and the commitments the platform makes. At runtime, measured latencies replace declared ones, and a sustained breach lowers the effective class (Chapter 12).

An agent holds the real-time class only if every flow of its loop meets a latency bound within the loop budget, every action type of its action space is covered by an envelope or a policy, and the verification of every action type is deferred with a declared deadline. A local runtime binding is presumed to meet its bound and is declared without further evidence. Any other binding is admissible on a flow of a real-time loop where the descriptor declares the bound the flow achieves and admission receives evidence for it — a measurement on the proposed placement, or a commitment of the transport that carries the flow — sufficient for the sum of the bounds of the loop's flows to lie within the loop budget. The class is a property of the latency the loop achieves, whatever the placement by which it achieves it, and a flow admitted on declared evidence is subject to the same runtime reassignment as any other. An intent of a real-time agent that falls outside its live action envelope remains permitted: it is submitted for mediation, and its cycle is recorded as outside the commitment of the class.

### Non-terrestrial segments {#sec:ntn}

Propagation over a non-terrestrial segment is a property of distance, which resources cannot reduce. A loop whose path crosses a non-terrestrial segment holds the near-real-time class or a slower one. The tenfold relaxation that UNITY-6G allows its control-loop commitment for non-terrestrial deployments corresponds to a loop budget of 100 ms, which lies in the near-real-time class. Because the transport terms of the effective latency are computed from the actual placement, a capability placed across such a segment from the rest of its loop is visible at admission and takes part only in loops as slow as the segment allows.

## Authority and bounds {#sec:envelopes}

### The bound stack {#sec:bounds}

An action of an agent is permitted if, and only if, it lies within every one of five bounds (@fig:bounds). Each bound is set by a different party and held by the platform.

1. **The declared contract** — the action space with its bounds, rate limits and stability controls, and the observation and control scopes — is set by the contributor in the descriptor and held in the registry from admission. It is checked at admission, at the gate after the decision logic and at the Actuator's last-mile check.
2. **The granted authority** — the granted control scope, narrowed bounds, priority band and authority ceiling, and, for a delegation, the authority envelope — is set by the AI/ML domain at admission or by the IDMO in a delegation, and held in the registry. It is checked at the same three points.
3. **The authority state** is lowered at once beside the loop, by the activation gate, demotion and suspension in the DMO or the owning AI/ML domain, and raised by the AI/ML domain through evaluation, promotion and the lifecycle. It is held in the registry and checked at the gate before the decision logic in every cycle and at the last-mile check.
4. **Mediation** — a verdict, an action envelope or a distributed policy — is set by the conflict fabric; grants are held in the registry and verdicts are referenced in the message. It is checked at the gate after the decision logic and at the last-mile check, against the live grant.
5. **The class and KPI bounds** — the effective latency class and budget and the bounds derived from the UNITY-6G KPIs — are set at admission from the class definitions and the KPIs, held in the registry, and checked at admission and by measurement at runtime.

Each bound may narrow what the bounds before it permit and stays within them. In particular, a modified verdict and an action envelope both act inside the declared contract and the granted authority, and a higher authority state acts inside the scope granted at admission.

![The bound stack: an action goes ahead when it lies within all five bounds](/home/claude/d24v8/figs/bounds.png){#fig:bounds width=15}

### Envelopes of authority {#sec:advance}

Three mechanisms authorize action in advance, so that it can proceed without a round trip, and all three have the same shape: a bounded region of permitted action, with a validity window, inside which action proceeds and outside which approval is required. The *action envelope* is granted by the conflict fabric over a region of an agent's action space, and is what makes the real-time class compatible with mediation. The *authority envelope* is granted by the IDMO to a DMO in a delegation, on the request of a global agent and within that agent's authority, and is what makes the hierarchy compatible with local latency. The *distributed policy* is granted by the fabric on request, and lets an agent establish freedom from conflict locally where the region cannot be enumerated in advance. In each case authority originates with the granting party, and the agent acts only within authority already granted.

A grant ends when its validity expires, when the granting party withdraws it, and when orchestration migrates or terminates the agent's underlying domain service. The end takes effect at the next last-mile check of the Actuator, which checks every command against the live grant in the enforced copy held beside the loop.

### Bounds derived from the KPIs {#sec:kpibounds}

The bounds of the latency classes and of the platform's own overhead are derived from the UNITY-6G KPIs: the real-time class from the targets for real-time reconfiguration and for Open RAN control loops, and the overhead of the guardrails per cycle — at most 5% of the loop budget at the 99th percentile, and 0.5 ms in the real-time class — from the same commitments. An agent whose declaration cannot meet the bounds of the class it requests is assigned a class it can sustain, or rejected, at admission (@sec:assign); an agent whose measured behavior leaves those bounds during operation is moved to a lower class or demoted. Chapter 12 derives the full set of bounds from the UNITY-6G KPIs and states for each whether an agent outside it is moved to a lower class, demoted or rejected.

## Coexistence with conventionally managed services {#sec:coexist}

The architecture accommodates several ways of realizing a managed service, and services defined conventionally, without tuples, coexist with agent-managed services in the same deployment. The following rules govern the boundary between them.

A domain in which no agent is instantiated is managed without one: no tuple artifact is instantiated there, and the framework leaves the services of that domain as they are. Because instantiating agents is independent of service orchestration, one end-to-end service may span agent-managed and conventionally managed domains.

An automated control function outside the framework, such as a legacy optimization function or a loop internal to a controller, that acts on control parameters in a domain where agents hold control scope either takes part in conflict mediation, submitting its actions as an agent does, or has the control parameters it acts on reserved. A reserved parameter is registered with the conflict fabric as held by an external controller and is kept out of the control scope of every agent. The DMO applies this rule at realization, when it checks the granted control scope against the facts of its domain.

A manual intervention by an operator on control parameters within an agent's granted control scope takes precedence over the agent. The DMO withdraws those parameters from the agent's granted control scope from the moment of the intervention and holds them withdrawn until control over them is explicitly returned. The hold lasts until a person returns it: a human decision stands until a human reverses it, whatever time elapses, objectives are restored or the agent proposes. A held parameter is registered with the conflict fabric as held, and the DMO raises a standing assurance signal, from the moment of the hold until its return, naming the parameter, the agent whose scope it left and the time the hold began, so that a hold left in place is visible to operations. The agent continues to operate on the remainder of its granted control scope where its declared objectives remain achievable without the held parameter; otherwise the agent enters the degraded operation its failure policy declares, and the cause recorded is the hold. Any action envelope held against a withdrawn parameter ends. An operator who applies a recommendation of an open-loop agent performs such an intervention.

A lifecycle operation of the orchestration layer on an agent's underlying domain service — migration, scaling or termination — is a lifecycle event for the agent: the generation is incremented, decision authority is suspended from the moment the operation begins, and any action envelope held against the affected scope ends (Chapter 9).

Observation confers no control. An agent may observe conventionally managed resources within its observation scope, and its control scope contains only what admission grants.

## Requirements {#sec:fwreqs}

The requirements of the framework that apply across the capabilities are stated below in six groups.

**The agent and its descriptor**

- **Tuple composition.** Every agent shall be composed of the four capabilities, each declared in exactly one capability mode. The platform shall derive the agent's composition class from the declared modes, the class shall bound the highest authority state the agent can hold, and a descriptor whose modes fit no composition class shall be invalid.
- **Typed capability outputs.** Each capability shall produce only its own semantic object — observations, insights, intents or outcomes. A contract carrying content of another capability's output shall be rejected, and an object carrying such content shall be rejected at the binding boundary.
- **Capability mode obligations.** A partial capability shall list its subset. A delegated capability shall name its provider, the provider's interface, a pinned interface profile, the provider versions accepted and its assumptions on latency and freshness, which admission shall verify together with the coverage of the consumer's scope. Delegations of the Monitoring System and the Actuator shall remain within the domain; a delegation of the Analytics Engine may cross domains; a delegation of the Decision Engine may cross domains only to the agent's own global agent.
- **The descriptor as the single contract.** An agent's scope, objectives, action space, failure behavior, latency class and permitted bindings shall be taken only from its admitted descriptor, the values bound at its instantiation and the delegation it realizes, where it realizes one; values reported by the agent at runtime shall leave them unchanged.
- **Descriptor structure.** A descriptor shall contain the parts required for its composition class and no part excluded for that class, and shall follow the version of the descriptor structure it declares; its conditions shall follow the fixed structure for conditions, evaluable without an interpreter.
- **Descriptor levels.** A local agent shall be described by a local agent descriptor owned by a DMO, and a global agent by a global agent descriptor and run by its owning AI/ML domain. A global agent shall address a domain only through delegations, which the IDMO shall issue on the agent's request after checking it against its own copy of the agent's authority. Placement, deployment and controller mappings for the domains a global agent spans shall remain with their DMOs.
- **Agent service tree.** A descriptor shall declare the service tree of its tuples. Each realizing orchestrator shall instantiate the declared services and bind them before the agent is activated, and the IDMO shall resolve the tree of a global agent into one delegation per domain, issued all or none. A resource-facing service shall carry no agent content.
- **Classification.** Every contribution shall declare its contribution class at registration in the catalog, and every descriptor its technique class for each capability. The platform shall derive the composition, scope and conformance classes, the DMO shall record the realization pattern, and the complete classification shall be recorded in the registry.

**Admission and integrity**

- **Validity before admission.** A descriptor shall satisfy every validity rule before it is submitted to admission; a failure shall be reported with every rule violated, and a descriptor that fails any rule shall stay unadmitted.
- **Versioning and immutability.** An admitted version of a descriptor shall be immutable: any change to its content, artifacts, models or parameters shall produce a new version, admitted as a new descriptor. The registry shall record the content hash of every admitted version, and every instance shall refer to exactly one version.
- **Integrity.** A descriptor shall carry a hash of its content in canonical form and the signature of its publisher; every artifact shall be referred to by digest, with a software bill of materials pinning each dependency, and every platform service required shall be declared with a minimum version. A descriptor whose hash or signature fails to verify shall be rejected before any other check.
- **Bounded extension.** Extension fields shall appear only at the top level of the descriptor, in the capability functions and in the model hooks. A descriptor containing any extension field or type shall be of extension conformance and shall enter at the advisory state.
- **Catalog references.** Every metric, control parameter, action and insight type, objective KPI, verification method, controller binding, source kind and reason code used in a descriptor shall be a catalog entry referred to by identity and version, or an extension type; an entry version referred to by an admitted descriptor shall be immutable.
- **Normative conformance.** Contributions should use the types of the catalog and the normative structure, and an extension agent should be proposed for promotion, and its extension types for adoption, once evaluation shows sustained conformant operation.

**Running safely**

- **Isolation of instances.** Every agent instance shall be isolated by the identity of its descriptor, its assigned domain and its own identity, with its own policy state, model state, decision history, action correlation, evaluation windows and lifecycle. A collector shall be shared between instances only where their service trees declare it shared and read-only, with a separately scoped stream for each.
- **Generation fencing.** The DMO shall assign each local agent instance a generation, and the IDMO each global agent instance on the request of its owning AI/ML domain before the new deployment goes live; the generation shall increase at every placement, restart, migration, model update and change of binding, and at migration or termination of the underlying domain service. Every message shall carry its producer's generation; a receiver shall discard a message of an older generation than its binding record, and shall refresh the record from the registry before accepting one of a newer generation.
- **Hosted contributed logic.** Contributed logic shall execute within the runtime of its capability, which shall perform all exchanges, fields computed by the platform, gates, counters, rate limits and southbound submissions. Contributed logic shall open no binding or session; its only input and output beyond the runtime shall be the read-only access of a Monitoring System to its declared sources and the declared read-only tools of a generative Decision Engine.
- **Function contracts and deadlines.** The runtime shall invoke contributed logic only through the function contract of its capability, in the order of its cycle and within its deadline. An overrun or an error shall be treated as the capability's declared unavailability: a gap, no insight, no intent, or a rejected transaction.
- **Serial decision and actuation.** The decision cycles of one agent instance shall be serial, and so shall its actuation transactions on one target; transactions on distinct targets may run concurrently up to the declared concurrency.
- **Deterministic translation.** The Actuator's translation of intent into controller commands shall be deterministic and free of side effects, and every command shall be a controller operation that the catalog maps to the intent's action type. Translation shall be performed by deterministic logic, or by optimization with deterministic execution.
- **Technique admissibility.** Contributed logic shall declare its technique class for each capability and shall be admitted only under the conditions of its technique. A generative Decision Engine shall hold only read-only tools. Adaptation that changes model weights shall produce a new model identity and take effect only through an update controlled by generation; adaptation by accumulated context shall declare its bound and reset condition.
- **Common time base.** The clocks of the components of one loop shall be synchronized to within 100 µs in the real-time class, 1 ms in the near-real-time class and 10 ms in the non-real-time class, and an event time not supplied by its source shall be marked as derived from the time of acquisition.

**Timing**

- **Latency class declaration.** Every agent shall declare an operating mode consistent with its triggers, a latency class, a loop budget within the range of the class, the latency of each capability at the 99th percentile, and a class policy. An offline agent shall hold no authority to actuate.
- **Effective latency class.** Admission shall compute the effective loop latency for the proposed placement for each action type, taking the largest result, and shall assign the effective class, using an alternative placement that sustains the declared class, where one exists, before lowering the class or rejecting the agent. The effective class shall govern composition, deadlines and the platform's commitments.
- **Real-time class conditions.** An agent shall hold the real-time class only if every flow of its loop meets a declared latency bound, the bounds together lie within the budget, every action type is covered by an envelope or a policy, and the verification of every action type is deferred with a declared deadline. A binding other than the local runtime shall be admitted on such a flow only with evidence of its bound. A loop whose path crosses a non-terrestrial segment shall hold a class no faster than near-real-time.

**Authority**

- **Bound intersection.** An action shall be permitted only if it lies within all five bounds: the declared contract, the granted authority, the authority state, the outcome of mediation, and the class and KPI bounds. Each bound shall stay within those before it, and every bound shall be held by the platform.
- **Authority states.** Every agent instance shall occupy exactly one of the seven authority states, held in the registry and consulted in every cycle, within its authority ceiling. Promotion shall require the activation gate; demotion shall be automatic on declared thresholds; every transition shall be a lifecycle event reported in assurance.
- **Scope nesting.** The control scope of every agent shall be contained in its observation-justified scope, which shall be contained in its declared domain scope, which shall be contained in its trust domain, and the same nesting shall hold for the concrete scope of every instance. An agent of a vertical tenant or an end user shall be granted only scopes of a single tenant.

**Coexistence**

- **Coexistence.** A domain without agents shall be managed without the framework applying to it. An automated control function outside the framework that acts on parameters where agents hold control scope shall take part in mediation or have those parameters reserved, and a reserved parameter shall be kept out of every agent's scope. An operator's intervention within an agent's scope shall withdraw the affected parameters until control is explicitly returned, a standing assurance signal shall name every held parameter, the agent and the time of the hold, and the agent shall continue on its remaining scope where its objectives permit.

## Contribution to the UNITY-6G KPIs {#sec:fwkpis}

The requirements of this chapter carry the KPIs of UNITY-6G that concern the framework as a whole. The tuple, its modes and its descriptor deliver four distributed management entities deployable in each heterogeneous domain, and the per-domain decision structure increases the share of management and lifecycle tasks resolved by local Analytics and Decision Engines. The timing rules — latency classes, effective class, real-time conditions, deadlines and the common time base — carry the real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms of the decision, Open RAN real-time control loops below 10 ms with their tenfold relaxation for non-terrestrial segments, and the cross-domain jitter target. Isolation, generation fencing, hosted logic and the bound stack protect service availability and continuity at their 99.99999% targets and support more tenants on shared infrastructure, while bound intersection and serial decision reduce the performance penalty from conflicts. Validity before admission, catalog references and bounded extension shorten the deployment of AI-based algorithms and of heterogeneous domain services and decrease service creation time, and the descriptor and its catalog are the basis of the open frameworks and interface specifications for the UNITY-6G proofs of concept.
