<!-- fw8 -->
# Integration {#sec:in}

The claim this framework makes is that any contribution can be admitted, bounded and assured through the same interfaces. A claim of that kind is worth making only if it is tested against the contributions that actually exist, including those that do not fit neatly, because a platform that accommodated only the convenient contributions would be a platform in name only.

This chapter tests the claim against the applications and network-intelligence algorithms of UNITY-6G, and specifies the seams at which the framework meets the rest of the architecture.

## Four contribution classes {#sec:in-classes}

Every contribution enters as exactly one of the four contribution classes of @sec:contributions, declared when it is registered in the catalog, and each class is held to its own contract.

- A **role implementation** supplies the behavior of a Monitoring System, Analytics Engine, Decision Engine or Actuator for an agent. This is the ordinary case, and it covers change scheduling, failure prediction, wireless transport reconfiguration, energy-aware load balancing, multi-radio time-sensitive networking, terrestrial and non-terrestrial traffic engineering, probabilistic forecasting, monitoring based on language models and on KPIs, traffic steering and the monitoring of radio access technologies, together with the routing and link-estimation algorithms contributed for network intelligence. It is held to the full role contract of the relevant chapter, together with admission and the activation gate.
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

Where present, trust scores and attestations are inputs to admission and registration. They may gate whether a domain or an artifact is accepted, and they enrich the chain of audit. Individual decisions proceed without them: a trust evaluation on the path of each decision would add a cost to every cycle for a property that changes on the timescale of registration, while keeping it at admission preserves the loop budget and still obtains the accountability.

Continuous trust, in which a trust controller lowers an agent's trust at runtime, acts on the agent in the same way: as a change of authority initiated by orchestration, through the same mechanism of suspension as a migration driven by a service-level agreement. Trust enters at admission, and continuous trust is enforced on the agent from outside; in both cases the fast path carries no call to the trust service.

## Generative and non-deterministic components {#sec:in-generative}

A generative component that converts a user's intent into the interfaces of low-level components is a real contribution in the catalog, and the framework's position on it follows from the guardrails, independently of any judgment about the technology.

- **As an aid or query interface of the Monitoring System** it is admissible normally. It produces evidence or views for people, and the rule that measurements are only what was measured holds unchanged: generated content remains traceable to collected data.
- **As an Analytics Engine** it is admissible with declared uncertainty and validity conditions that machines can evaluate, exactly as any other model.
- **As a Decision Engine** it is admissible where its output is confined to the registered action space with bounds that machines can check. Structured rationale and re-validation at the last mile apply unchanged, and the advisory entry of Chapter 9 is its default starting authority.
- **As an Actuator** it is excluded from generating commands. Translation into controller-native commands is deterministic, because the last mile re-validates every command against bounds, and a free-form command cannot be bounded in the general case.

The reasoning is uniform. The framework's guardrails are indifferent to how a decision was produced; they check what it asks for against declared bounds. That indifference is exactly what allows a generative component to be admitted safely where its output space is bounded, and exactly why it is refused where its output would itself be the command.

## Agent-based functions elsewhere in the architecture {#sec:in-others}

Other components of the architecture use agents or closed loops of their own: the cognitive loop of the Intent Manager, the agentic orchestration of the Service Orchestrator, with its intent, observability, planning and action agents, the training, inference and evaluation pipelines of the AI/ML domain, and the energy loops of the Virtual Power Plant. The framework gives these functions one common footing. A function that changes network resources shared with other agents enters as an agent, through the same descriptor, admission and mediation, and its observing, planning and acting parts map onto the capabilities and composition classes of @sec:classes. A function that keeps to its own resources coexists with the agents under the rules of @sec:coexist. The Intent Manager's translation of customer intents into resource-facing services is part of service orchestration, which runs in parallel with the lifecycle of agents (@sec:lc-chain).

## The eight seams {#sec:in-seams}

Eight seams join this framework to the rest of the architecture. Each has an owner and a closed contract.

1. **The agent service tree.** The descriptor declares, for each tuple, the services that the tuple requires in order to perform its capability, together with the bindings that interconnect the tuples into a closed loop, and declares the agent's scope as local or global. Once an AI/ML domain has admitted the agent, that scope determines the orchestrator that realizes it: the DMO of its domain for a local agent, and for a global agent its owning AI/ML domain, with the IDMO issuing its delegations. The resource-facing services of the service orchestration pipeline carry no agent content and are realized independently. *Owners: orchestration — the IDMO, the DMOs and the AI/ML domains — and the agent framework.*
2. **Instantiation of the tuples and return of the resolved configuration.** The domain's service adapter maps the block of the domain service onto the radio, core or transport controller, and the DMO instantiates the tuples and the services their part of the service tree declares, from the artifacts of the catalog, returning the identity of the agent instance, its endpoints and a summary of the realization. *Owners: the DMOs.*
3. **Realization of bindings and topics.** Each edge is realized by a binding of a permitted kind, set up by the DMO, with binding records carrying their measured status, and each agent has a topic of its own on the bus. *Owners: the DMOs, or the owning AI/ML domain for a global agent.*
4. **The path from the Decision Engine to the conflict fabric**, as specified in Chapter 10: register, submit, verdict and notify; screening; bounded approval with stored validity; and the token checked at the Actuator. *Owners: conflict resolution and the agent framework.*
5. **The path from the Analytics Engine to model logistics and to the evaluator**, both hosted in the AI/ML domain. Models are resolved by digest through bindings of the Data Continuum, carrying their input and output schemas, the version of their feature set and the metadata of their approved use. The evaluator consumes declared evidence and recommends; the DMO, or the owning AI/ML domain for a global agent, acts. *Owners: the AI/ML domain, which hosts model logistics and the evaluation function, and the agent framework.*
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
- **Trust consumed at admission and registration.** Where a trust service is present, trust scores and attestations shall be inputs to admission and registration, and may gate the acceptance of a domain or an artifact; a change of trust at runtime shall act on the agent as a change of authority initiated by orchestration, through the mechanism of suspension, with no call to the trust service on the path of decisions.

**Generative components**

- **Generative components bounded by role.** A generative or non-deterministic component shall be admissible as an aid or query interface of the Monitoring System with generated content traceable to collected data; as an Analytics Engine with declared uncertainty and validity conditions; and as a Decision Engine where its output is confined to the registered action space with bounds that machines can check, entering at the advisory state by default.
- **Deterministic translation of commands.** Translation into controller-native commands shall be performed by deterministic logic, so that every command can be re-validated against declared bounds at the last mile; generative components serve the other roles, under the conditions above.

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
