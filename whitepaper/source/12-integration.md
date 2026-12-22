<!-- fw8 -->
# Integration {#sec:in}

The claim this framework makes is that any contribution can be admitted, bounded and assured through the same interfaces. A claim of that kind is worth making only if it is tested against the contributions that actually exist, including those that do not fit neatly, because a platform that accommodated only the convenient contributions would be a platform in name only.

This chapter tests the claim against the applications and network-intelligence algorithms of UNITY-6G, and specifies the seams at which the framework meets the rest of the architecture.

## Four contribution classes {#sec:in-classes}

Every contribution enters as exactly one of the four contribution classes of @sec:contributions, declared when it is registered in the catalog, and each class is held to its own contract.

- A **role implementation** supplies the behavior of a Monitoring System, Analytics Engine, Decision Engine or Actuator for an agent. This is the ordinary case, and it covers change scheduling, failure prediction, wireless transport reconfiguration, energy-aware load balancing, multi-radio time-sensitive networking, terrestrial and non-terrestrial traffic engineering, probabilistic forecasting, monitoring based on language models and on KPIs, traffic steering and the monitoring of radio access technologies, together with the routing and link-estimation algorithms contributed for network intelligence. It is held to the full role contract of the relevant chapter, together with admission and the activation gate, on the path from a contributed algorithm to an admitted agent that @sec:lc-chain describes.
- A **platform service** supplies a capability that the platform itself consumes, and holds no role in any agent. Conflict management and trust modeling are the two. A platform service is held to its own service contract and holds no control scope.
- A **reused capability** is an existing service bound as a provider — a monitoring stack, a model registry, a controller — and is held to a binding contract: a pinned interface profile and a range of compatible versions.
- A **supporting application** operates alongside agents without holding a role in one, such as the extended-reality application and semantic domain switching taken as a service-level function. It is held to a service-level contract, with no agent authority and no action space.

Only a role implementation is described by an agent descriptor, admitted as an agent and held to the full role contracts; the other three are registered with their service contracts, and appear in a descriptor only as providers of delegated capabilities or as endpoints of bindings. Every contribution enters the platform through one of these four classes. Without this classification, a contribution such as the conflict manager would either be forced into a role it does not hold or would bypass admission entirely, and both would be wrong.

### Conflict management is a platform service {#sec:in-conflict}

The conflict manager supplies the fabric that mediates the decisions of agents. It therefore stands outside mediation itself, holds no control scope over network resources, and is outside the rule of approval outside the agent, which applies to components that seek authority.

It is bound at the activation gate as the endpoint of mediation, and its availability is a precondition of other agents being granted the emission of decisions. It is reached through its own interface, in each domain and, for the cross-domain resolution, at the AI/ML domain, and it resolves against the merged view of the registry across the AI/ML domains. Its own correctness is assured by its provider and by the platform's conflict metrics, independently of the guardrails that apply to agents.

A mediator obliged to mediate its own verdicts would not terminate. The distinction between the party that grants authority and the parties that receive it has to be structural, independent of configuration.

### Trust modeling is consumed at admission and registration {#sec:in-trust}

Trust between the management functions based on distributed ledgers maps onto mechanisms the framework already requires: signed advertisements of capabilities, provenance of artifacts, credentials of registration and records of audit.

Where present, trust scores and attestations are inputs to admission and registration. They may gate whether a domain or an artifact is accepted, and they enrich the chain of audit. Individual decisions proceed without them: a trust evaluation on the path of each decision would add a cost to every cycle for a property that changes on the timescale of registration, while keeping it at admission preserves the loop budget and still obtains the accountability. Trust may also be graded: where the trust evaluation at admission sets the highest authority state it allows an agent, that limit joins the authority ceilings of @sec:ceilings, so that the agent is admitted at the authority its trust supports as well as its evidence, and a limit below monitoring only, the lowest ceiling, refuses the agent. Fixed at admission with the other ceilings, the limit stays off the path of decisions as well.

Continuous trust, in which a trust controller lowers an agent's trust at runtime, acts on the agent in the same way: as a change of authority initiated by orchestration, through the same mechanism of suspension as a migration driven by a service-level agreement. Trust enters at admission, and continuous trust is enforced on the agent from outside; in both cases the fast path carries no call to the trust service.

## Generative and non-deterministic components {#sec:in-generative}

A generative component that converts a user's intent into the interfaces of low-level components is a real contribution in the catalog, and the framework's position on it follows from the guardrails, independently of any judgment about the technology.

- **As an aid or query interface of the Monitoring System** it is admissible normally. It produces evidence or views for people, and the rule that measurements are only what was measured holds unchanged: generated content remains traceable to collected data.
- **As an Analytics Engine** it is admissible with declared uncertainty and validity conditions that machines can evaluate, exactly as any other model, and with declared read-only tools (@sec:in-llm).
- **As a Decision Engine** it is admissible where its output is confined to the registered action space with bounds that machines can check. Structured rationale and re-validation at the last mile apply unchanged, and the advisory entry of Chapter 9 is its default starting authority.
- **As an Actuator** it holds no role. Translation into controller-native commands stays deterministic, because the last mile re-validates every command against bounds, and only a deterministic translation yields commands that bounds can check.

The reasoning is uniform. The framework's guardrails are indifferent to how a decision was produced; they check what it asks for against declared bounds. That indifference is exactly what allows a generative component to be admitted safely where its output space is bounded, and exactly why it is refused where its output would itself be the command.

### An agent built on language models {#sec:in-llm}

Language models may serve more than one capability of one agent, and each is governed through the capability it serves. In a typical arrangement the Analytics Engine and the Decision Engine, between the Monitoring System and the Actuator, each run a language model as the contributed logic of their capability, and each model works with three declared parts — its memory, its skills and its tools — all held inside the capability.

- **Memory** is what the model carries from one invocation to the next: for the Analytics Engine, its context, the monitoring data it works on and the history of its recent analyses; for the Decision Engine, the past events and decisions with their outcomes. It is kept by the platform, in the state store of @sec:state, as a declared, bounded context with the condition on which it is reset, so that the bound and the reset are enforced outside the model and the agent's validity conditions and drift signals apply to it as to any adaptation that accumulates context (@sec:techniques).
- **Skills** are declared guidance on how to perform the capability's function, packaged with the logic: for the Analytics Engine, how to read a KPI trend, spot anomalies against baselines, state the uncertainty of an insight and format the insight for the Decision Engine; for the Decision Engine, how to weigh competing objectives, choose a safe fallback, write a structured rationale and roll a decision back. Skills leave every contract as declared: the bounds hold whatever a skill says.
- **Tools** are the read-only tools declared in the capability's function, each resolving in the catalog and reached through the runtime (@sec:runtime). The tools of the Analytics Engine include forecasting, anomaly detection, a telemetry query and a topology lookup; those of the Decision Engine include a policy evaluator, an action-space lookup, a what-if evaluation on the twin, a check of candidates against the screening basis of @sec:cg-screening, and a reader of the current state of its targets, which reads that state through the agent's own Monitoring System. Each tool informs the decision it serves: a what-if on the twin is evidence for the decision, and the check against the screening basis approves nothing, the verdict coming only from a submission.

The platform checks every input and every output at the boundary of the capability, whatever the model does inside it. The Analytics Engine emits an insight that conforms to its contract and carries its declared uncertainty; the Decision Engine emits an intent within the registered action space, which the conflict fabric mediates and a deterministic Actuator executes; and the agent starts at the advisory state, its default entry, and earns its authority through evaluation. The model, its memory and its skills shape what the agent proposes, and the checks of the platform decide what reaches the network.

## A multi-agent contribution as one agent {#sec:in-orch}

A contribution may itself be a system of agents. An agentic orchestration framework built as a graph of cooperating language-model agents — an intent agent that turns language into goals, an observability agent that turns telemetry into alerts and violations, a planning agent that plans with a twin and a critic, and an infrastructure-action agent that deploys, migrates and scales services — maps onto one agent of this framework, and its agents keep the work they do.

- **Roles.** The observability agent becomes the Monitoring System, which collects the telemetry and the KPIs, and the Analytics Engine, which derives the alerts and violations; the planning agent becomes the Decision Engine, its language-model planner proposing within the action space; and the infrastructure-action agent becomes the Actuator, which translates each intent deterministically into the commands of the Service Orchestrator that serves as the DMO of cloud-native services, and reads back each change. The same DMO places, binds and supervises the agent.
- **Goals.** The intent agent's standing goals become the agent's objectives, bound once at instantiation, and the goals that come with each request arrive through the agent's request contract (@sec:operations); a change of the standing objectives is made by a new agent (@sec:objectives).
- **Supporting parts.** The contribution's own supporting parts — the checks of each agent's outputs against schemas built from the state and the agent's role, a critic that judges plans on a simulation, its engineering of evaluation, tracing, monitoring and versioning, and its toolset — may stay inside its logic, while the platform's equivalents apply at the boundary in every case: the action space, whose live bounds the runtime checks; evaluation within the decision, where the twin's result is evidence and authority comes from the grant and the verdict alone; the evaluation function, structured rationale, assurance and generations with rollback; and the runtime's gateway to the declared read-only tools, over the bindings the DMO sets up.
- **Authority and conflicts.** The agent starts at the advisory state, its default entry, and its plans earn it authority through evaluation as they prove right. Coordination inside the graph stays with its contributor, as part of its logic, and its conflicts with other agents go to the conflict fabric, like those of every other agent.
- **Scale.** A hierarchy of such graphs becomes one local agent per site, plus a global agent (@sec:scopes).

The contributor keeps its design, and the agent it becomes is held to the contracts of every agent: what reaches the network is an intent within the action space, mediated by the fabric, executed by a deterministic Actuator and verified by read-back.

## Agent-based functions elsewhere in the architecture {#sec:in-others}

Other components of the architecture use agents or closed loops of their own: the cognitive loop of the Intent Manager, the agentic orchestration of the Service Orchestrator, with its intent, observability, planning and action agents, the training, inference and evaluation pipelines of the AI/ML domain, and the energy loops of the Virtual Power Plant. The framework gives these functions one common footing. A function that changes network resources shared with other agents enters as an agent, through the same descriptor, admission and mediation, and its observing, planning and acting parts map onto the capabilities and composition classes of @sec:classes, as @sec:in-orch shows for a graph of language-model agents. A function that keeps to its own resources, or acts on parameters reserved for it, coexists with the agents under the rules of @sec:coexist. The Intent Manager's translation of customer intents into resource-facing services is part of service orchestration, which runs in parallel with the lifecycle of agents (@sec:lc-chain).

## What the framework adds to each part of the architecture {#sec:in-adds}

The framework is built on top of the UNITY-6G architecture as a set of components, each placed beside an existing part, and every part of the architecture keeps doing what it does. A duty the framework gives to a part of the architecture toward agents is carried by the component beside that part, which reaches it through messages, read interfaces and adapters. Each part receives the following.

- **Beside the IDMO**, an agent-support function carries the IDMO's duties toward global agents: it takes the registration of each global agent from its owning AI/ML domain, assigns the agent's identity and generations, issues its delegations, one per domain, all or none and in two steps, each after checking the request against its own copy of the agent's authority (@sec:delegations), and gives the owning AI/ML domain its read link. It reads the IDMO's service map, and the decomposition of customer-facing services stays with the IDMO.
- **Beside each DMO**, the DMO's agent host runs the domain's local agents on the domain's own platform: it realizes them, sets up their bindings, runs their activation gate, holds the enforced copy of their authority and bounds and keeps the holds on their scopes (@sec:coexist). Beside it, a local endpoint of the conflict fabric serves the mediation of the conflicts within the domain.
- **In each AI/ML domain**, admission, the registry, the type catalog, evaluation, the endpoint of the conflict fabric for the cross-domain resolution and the host of the global agents the domain owns sit beside the domain's own model registry, pipelines and serving, which carry the lifecycle of every model the agents use.
- **On the service-based management bus**, the agents' message types travel within the bus's existing structure and on its existing topics, and each agent instance has one topic of its own for its lifecycle and authority events and the reports of its assurance (@sec:ic-topics).
- **At the controllers**, southbound adapters with read-back sit in the runtime of each Actuator, which submits its changes through them; the controllers stay as they are.
- **On the Data Continuum**, the framework adds the agents' subscriptions, which the DMO makes, and the agents' data products, carried by the Data Continuum's own brokers and streams.
- **For the Digital Twin domain and the Trust Layer**, the framework adds a client of the twin's evaluation interface and its own audit records, anchored in the ledger the Trust Layer already keeps.

Each component that others own is reached through one adapter, and the exchanges across it are held to a contract suite agreed with the component's owner, so that the framework and the component are tested against one contract. What the framework asks of these owners is therefore attachment — access, an interface to each service it uses, the handling of its messages and the declarations of what each component offers — and each part keeps its owner and its behavior.

## The eight seams {#sec:in-seams}

Eight seams join this framework to the rest of the architecture. Each has an owner and a closed contract.

1. **The agent service tree.** The descriptor declares, for each tuple, the services that the tuple requires in order to perform its capability, together with the bindings that interconnect the tuples into a closed loop, and declares the agent's scope as local or global. Once an AI/ML domain has admitted the agent, that scope determines the orchestrator that realizes it: the DMO of its domain for a local agent, and for a global agent its owning AI/ML domain, with the IDMO issuing its delegations. The resource-facing services of the service orchestration pipeline carry no agent content and are realized independently. *Owners: orchestration — the IDMO, the DMOs and the AI/ML domains — and the agent framework.*
2. **Instantiation of the tuples and return of the resolved configuration.** The domain's service adapter maps the block of the domain service onto the radio, core or transport controller, and the DMO instantiates the tuples and the services their part of the service tree declares, from the artifacts of the catalog, returning the identity of the agent instance, its endpoints and a summary of the realization. *Owners: the DMOs.*
3. **Realization of bindings and topics.** Each edge is realized by a binding of a permitted kind, set up by the DMO, with binding records carrying their measured status, and each agent has a topic of its own on the bus. *Owners: the DMOs, or the owning AI/ML domain for a global agent.*
4. **The path from the Decision Engine to the conflict fabric**, as specified in Chapter 10: register, submit, verdict and notify; screening; bounded approval with stored validity; and the token checked at the Actuator. *Owners: conflict resolution and the agent framework.*
5. **The path from the Analytics Engine to model logistics and to the evaluator**, both hosted in the AI/ML domain. Models are resolved by digest through bindings of the Data Continuum, carrying their input and output schemas, the version of their feature set and the metadata of their approved use. The evaluator consumes the platform's own evidence, decides the agent's promotions and its demotions on divergence, which the enforced copy applies (@sec:lc-evaluation), and recommends every change to infrastructure and network, on which the DMO, or the owning AI/ML domain for a global agent, acts. *Owners: the AI/ML domain, which hosts model logistics and the evaluation function, and the agent framework.*
6. **The mapping from application to tuple**, which is the classification of @sec:in-classes together with the role contracts. *Owners: the agent framework and the providers of applications.*
7. **Proof of control and actuation**: read-back independent of acknowledgement, with actions that lack a proven path of verification declared unverifiable and their authority capped. *Owners: the owners of the domain controllers.*
8. **Northbound exposure.** Service interfaces expose service-level objectives and assurance to consumers, and agents are exposed through these service interfaces only. *Owners: the network exposure framework and the intent layer.*

## Capability and interface as the basis of selection {#sec:in-selection}

Functions are selected by their capability and interface contract, independently of the name of any implementation. This is the concrete content of the claim to be a platform.

A contributor may replace one routing algorithm with another, or one forecasting model with another, without any change to the service tree, the bindings or the guardrails, provided the declared capability and interface contract are satisfied. This is why substitution requires no re-admission of the whole agent, and it is the difference between a platform and an integration.

Admission resolves the requirements of capability against the domain's catalog, and the binding contract fixes the semantic type and the version of the schema, leaving the vendor and the image free.

## Admission at the authority the evidence supports {#sec:in-spectrum}

A contribution that cannot satisfy a role contract in full is admitted at the authority its evidence supports. Falling short of full authority leads to a lower authority, and the contribution is held to every contract it is admitted under.

The spectrum runs, in decreasing authority:

- **closed loop with full authority** — the full declared authority, where every check of the gate is satisfied, including a proven path of verification and a route of rollback for every declared action;
- **closed loop with reduced authority** — a narrowed scope, tighter bounds and a lower priority in arbitration, where the gate is satisfied with capped actions, where sustained conformance is not yet demonstrated, or where the decision logic is not declared interpretable;
- **advisory** — decisions emitted as recommendations, with actuation requiring approval, for a new experimental agent or where the path of verification is unproven for the actions the agent would take;
- **monitoring only** — the Monitoring System and the Analytics Engine active, with no emission of decisions, where no authority to actuate is sought or the gate's outcome is observation only;
- **rejection at admission** — where a structural or semantic check of admission failed.

The four outcomes of the activation gate of Chapter 9 implement this spectrum directly.

This is what makes the platform genuinely open while keeping it safe. A contributed algorithm that cannot yet prove verified actuation, or cannot yet express validity conditions that machines can evaluate, still has somewhere to run and a path to promotion, and the network is exposed only to authority the contribution has earned. Both alternative arrangements fail: refusing everything that falls short produces a platform with one tenant, and exempting contributions that fall short produces a platform whose guarantees mean nothing.

## Requirements {#sec:in-reqs}

**Classes of contribution**

- **One contribution class for every contribution.** Every contribution shall be registered in the catalog as exactly one contribution class — role implementation, platform service, reused capability or supporting application — and shall be held to the contract of that class; only a role implementation shall be described by an agent descriptor and admitted as an agent.
- **A platform service holds no role.** A contribution classified as a platform service shall hold no control scope over network resources and shall submit no intent for mediation. The conflict management service shall be bound at the activation gate as the endpoint of mediation, and its availability shall be a precondition of other agents being granted the emission of decisions.
- **Trust consumed at admission and registration.** Where a trust service is present, trust scores and attestations shall be inputs to admission and registration, and may gate the acceptance of a domain or an artifact; where the trust evaluation sets the highest authority state it allows an agent, that limit shall join the agent's authority ceilings, and a limit below monitoring only shall refuse the agent; a change of trust at runtime shall act on the agent as a change of authority initiated by orchestration, through the mechanism of suspension, with no call to the trust service on the path of decisions.

**Generative components**

- **Generative components bounded by role.** A generative or non-deterministic component shall be admissible as an aid or query interface of the Monitoring System with generated content traceable to collected data; as an Analytics Engine with declared uncertainty, validity conditions and declared read-only tools; and as a Decision Engine where its output is confined to the registered action space with bounds that machines can check, entering at the advisory state by default.
- **Deterministic translation of commands.** Translation into controller-native commands shall be performed by deterministic logic, so that every command can be re-validated against declared bounds at the last mile; generative components serve the other roles, under the conditions above.
- **Language-model logic within its capability.** Where the logic of an Analytics Engine or a Decision Engine is built on a language model, its memory shall be a declared, bounded context kept by the platform with the condition on which it is reset, its skills shall be packaged with the logic and shall leave every contract and bound as declared, and its tools shall be declared, read-only, resolving in the catalog and reached through the runtime.

**Attachment to the architecture**

- **Additions beside existing parts.** Every component the framework adds shall be placed beside an existing part of the UNITY-6G architecture and shall leave what that part does unchanged; each component that others own shall be reached through one adapter, whose exchanges shall be held to a contract suite agreed with the component's owner.

**Selection and authority**

- **Selection by capability and interface contract.** Functions shall be selected by their declared capability and interface contract; admission shall resolve the requirements of capability against the domain's catalog, the binding contract shall fix the semantic type and the version of the schema, and the substitution of a conforming implementation shall proceed without re-admission of the whole agent.
- **Admission at the authority the evidence supports.** A contribution that cannot satisfy a role contract in full shall be admitted at the authority its evidence supports, along the spectrum from the closed loop with full authority through the closed loop with reduced authority, advisory and monitoring only to rejection, and shall be held to every contract it is admitted under.

**Exposure**

- **Services exposed northbound.** Northbound service interfaces shall expose service-level objectives and assurance to consumers, and agents, their descriptors and their internal state shall remain behind those interfaces.

## Contribution to the UNITY-6G KPIs {#sec:in-kpis}

Integration contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** Four contribution classes, each held to its own contract, let heterogeneous contributions share the platform, with none of them treated as a special case or bypassing registration.
- **70% shorter deployment of AI-based algorithms.** Selection by capability and interface contract means that a contributor may substitute an algorithm without re-admission of the whole agent, and admission at the authority the evidence supports lets a new contribution run from the start.
- **A 20% lower performance penalty from conflicts.** Conflict management is a platform service, which keeps the mediator structurally separate from the agents it mediates and lets its verdicts terminate.
- **More tenants.** Trust based on distributed ledgers, consumed at admission and registration, lets more tenants be admitted with a chain of audit behind them.
- **Real-time reconfiguration within 10 ms.** Keeping trust and conflict management off the fast path preserves the loop budget for the tightest latency classes.
- **Service availability at 99.99999%.** A generative component is refused precisely where its output would be the command, and admitted where its output space is bounded and checkable, so commands reaching a live service are always bounded.
