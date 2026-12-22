# Use cases {#sec:uc}

The four use cases of UNITY-6G exercise the architecture where operating it is hardest: sustainable networks for disaster handling across terrestrial and non-terrestrial segments (UC1), real-time XR and holographic communication (UC2), a digital twin of the integrated network for evaluation and safe change (UC3), and a multi-RAT non-public network for time-sensitive industrial applications (UC4).

Their support is described at two layers. The first is the architecture as a whole: the domains and their DMOs, the IDMO, the management bus, the Data Continuum, the AI/ML and Digital Twin domains, the Network Exposure Framework, the Trust Layer and the energy functions. At this layer a use case is a set of services and resources that the architecture deploys, connects, exposes and secures. The second layer is the AI-native approach (@sec:approach), realized by the agentic framework (@sec:framework) on top of the first: its agents observe, analyze, decide and act on what the architecture provides. At this layer a use case is a set of closed loops: which agents run, where and at what timescale, with what authority, and how their actions are mediated when they compete for the same resources.

Each use case follows the same order, and its account of the agentic framework closes with one loop, followed from observation to verified action. The agents named for each use case form a proposed mapping onto the framework: each is a role that contributed logic fills. @sec:uc-meet then draws both layers across the four use cases.

## UC1: sustainable networks for disaster handling {#sec:uc1}

### Definition and scope {#sec:uc1-scope}

Natural disasters, and unintended events such as a major power shutdown, can leave parts of the communication infrastructure unavailable exactly when it is needed to coordinate rescue, keep emergency services on and let affected people reach each other. UC1 answers with a network that is both resilient and sustainable, whose reserve capacity is drawn from an integrated, resource-shared edge-cloud continuum of terrestrial and non-terrestrial segments at low cost and energy. Three outcomes define it:

- **Rapid restoration**: emergency connectivity (MEC units, RAN elements on non-terrestrial platforms, satellite backhaul) deployed in real time, with critical flows kept prioritized.
- **Sustainable operation**: renewable supply used to the full through forecasts exchanged with local microgrids, so that power criticalities are handled before any outage.
- **A managed return** to the pre-disaster state or to a new sustainable state, with minimal downtime.

Mobile, internet and satellite operators share scarce capacity and microgrid energy, so fair sharing rests on a distributed ledger, smart contracts and conflict resolution whose decisions can be explained. The scope spans the O-RAN, Core, NTN and Transport domains, the edge-cloud continuum, the AI/ML and Digital Twin domains, the Virtual Power Plant of each domain and the Network Exposure Framework.

### Operational lifecycle {#sec:uc1-life}

UC1 runs through three stages that follow the pre-disaster, moment-of-disaster and post-disaster phases (@fig:uc1life). In Stage 1, *prepare and operate sustainably*, planning, prediction and energy-aware operation run side by side, and recovery actions are staged within authority granted in advance. In Stage 2, *respond*, detection, protection and restoration run under that authority, and domains cut off from the rest operate on their own. In Stage 3, *recover and return*, emergency configurations are replaced and the network moves to its pre-disaster state or to a new sustainable one.

Stage 2 begins when an event is detected, or when a predicted one crosses the threshold of its recovery plan; Stage 3 when critical services are covered again and the affected domains are reachable from the IDMO; and Stage 1 when the network meets its targets and every lowered authority has been regained, by promotion on evaluation within the active states and, for a suspended agent, by a review on record. A new event during Stage 3 returns the network to Stage 2.

![UC1 lifecycle: three stages, the triggers between them, and what the agents hold and do in each](figs/f71_uc1life.png){#fig:uc1life}

### Functional flow by stage {#sec:uc1-flow}

#### Stage 1: prepare and operate sustainably {#sec:uc1-s1}

1. **Intents and agents.** The operator, or a public authority through the Network Exposure Framework, states the readiness and sustainability objectives of an area as service intents, which the Intent Manager translates and the IDMO decomposes. The agents of UC1 are admitted in the AI/ML domain, where their global parts run, and the IDMO issues the delegations for their local parts, all or none. Each DMO realizes its agents, with a full tuple (@sec:patterns) wherever a domain must operate when cut off, and every agent passes the activation gate (@sec:lc-gate) and starts in the authority state its gate outcome sets.
2. **Evidence and prediction.** Monitoring Systems publish load, coverage, power draw, link state and the energy status they read from the Virtual Power Plant of each domain, each with its coverage and loss; the forecasts of the Virtual Power Plants reach the prediction agent through its Analytics Engine as inference (@sec:ms-analyticsout), and the agent turns both into insights that carry confidence and input quality.
3. **Sustainable operation.** The energy coordination agent aligns consumption with the forecast renewable supply, redistributes service load across the continuum and sets energy-saving targets per domain; its local agents, within their envelopes, put cells to sleep, consolidate functions and lower link power, mediated against the coverage and capacity objectives of other agents.
4. **Plans and agreements.** The preparedness planning agent evaluates hazard scenarios in the twin and recommends recovery plans: which emergency nodes to deploy and where, which capacity to redistribute and which flows to protect. The global part of the restoration agent takes up the validated plans in its delegation requests, and the delegations the IDMO issues carry authority envelopes that cover the actions of the local restoration agents, so that those actions are authorized before the event; sharing terms become smart contracts, and the priority of emergency services is registered with the conflict fabric, within the band that governance allows for their service tier.

#### Stage 2: respond {#sec:uc1-s2}

1. **Detection and protection.** Monitoring Systems detect the event through lost sources, power alarms and degraded links, and report what they still observe, with its coverage, so a partly blind domain is known as such; where the prediction agent foresaw the event, its insight informs the restoration agents' choice of the matching recovery plan. Agents with degraded evidence apply their declared behavior, diverging agents are demoted, energy saving is withdrawn, and the critical-flow assurance agent raises the priority of critical flows through the exposure services.
2. **Restoration with prepared authority.** Local restoration agents trigger the staged actions within their envelopes, and the DMOs deploy MEC units, activate RAN elements on non-terrestrial platforms and satellite backhaul, re-home functions and redistribute capacity among the nodes still active; because each action lies inside envelopes granted in advance, among them an action envelope that is itself a verdict of the fabric, it proceeds at once, at local latency, without a new verdict in its cycle.
3. **Operation when cut off.** A domain cut off from the IDMO keeps operating (@sec:ic-unreachable): its DMO holds the enforced authority and delegations, its conflict fabric stays reachable, and a change needing a verdict from beyond the domain waits for contact, which realizes partial network activation.
4. **Sharing under scarcity.** Competing demands are mediated within a domain (Type 1) and across domains (Type 2), and negotiated between the IDMO and a DMO (Type 3), under registered priorities and smart contracts, with outcomes on the ledger.
5. **Verified outcome.** An action counts as restoration once acknowledged and verified (@sec:act-outcomes), and an unresolved one is read back first, so the progress reported to the authorities is the state of the network.

#### Stage 3: recover and return {#sec:uc1-s3}

1. **Target state.** The restoration and energy agents assess the network against its targets and report the gaps with their confidence, and the planning agent evaluates in the twin whether to restore the pre-disaster configuration or move to a new sustainable state, and recommends one; the chosen state is stated as new service intents.
2. **Seamless transition.** Emergency configurations are replaced in parallel, with authority passing at a gated handover (@sec:lc-replace); lowered authority is regained by promotion on evaluation or, for a suspended agent, by a review on record; emergency agents release their bindings and envelopes; and isolated domains are re-confirmed.
3. **Sustainable operation resumes.** Energy-saving targets return as the area stabilizes, and the energy coordination agent restores the alignment between consumption and renewable supply.
4. **Learning.** Actuation, conflict and prediction outcomes become evidence for retraining and for the next recovery plans.

### Operational assumptions and policies {#sec:uc1-policy}

UC1 is governed by declared policies, each held and enforced at a defined place:

- **Priority of critical services**, registered from the service tier and bounding every arbitration; held in the registry, enforced by the conflict fabric and checked at the last mile through the verdict's token.
- **Energy policy**: renewable supply first, a stored reserve at each site and a bound on cost, held as objectives of the energy agents.
- **Prepared authority**: which actions proceed on their own at the onset, within which envelopes and windows, held in the delegations of the IDMO and enforced by the DMO.
- **Degraded behavior** for lost sources, stale evidence or a model outside its validity, declared in each failure policy.
- **Sharing terms** held as smart contracts, and a **restoration target** with acceptance criteria and stability controls enforced at the egress gate.

The use case assumes Virtual Power Plants that update their energy status and forecasts at a declared cadence, satellite capacity contracted in advance, a common time base for each loop, and DMOs able to run their domains autonomously for the recovery window.

### How the agentic framework supports UC1 {#sec:uc1-agentic}

The architecture deploys, connects, exposes and secures what UC1 needs (@tbl:ucarch), and the agents of the framework decide and act on it. @tbl:uc1agents lists them, and @fig:uc1map places them in the architecture.

Table: The agents of UC1 {#tbl:uc1agents}

| Agent | Scope and placement | Capabilities and latency class | Authority | Stages |
|-----------------|---------------------|-------------------|-----------------------------|--------------|
| **Hazard and impact prediction** | Global, in its owning AI/ML domain | MS and AE; non-real-time, with an offline variant | Monitoring only; insights published as data products | 1, 2 |
| **Preparedness planning** | Global, with the Digital Twin domain | MS, AE and DE, open loop; offline | Advisory: its validated plans are recommendations, which the restoration agent's global part takes up in its delegation requests to the IDMO | 1, 3 |
| **Energy coordination** | Hybrid: global part in the AI/ML domain, local parts in each domain | All four; non-real-time globally, near-real-time locally | Closed loop within authority envelopes, mediated against coverage and capacity | 1, 3 |
| **Restoration** | Hybrid: global part in the AI/ML domain, a full local tuple in each domain at risk | All four; near-real-time and non-real-time | Closed loop within envelopes staged in Stage 1; keeps acting when its domain is cut off | 2, 3 |
| **Critical-flow assurance** | Local, in the Core domain, through the Network Exposure Framework | All four; near-real-time | Closed loop; emergency priority bounded by the registry | 1 to 3 |
| **Multi-tenant sharing** | Global, in its owning AI/ML domain | All four; non-real-time | Closed loop through delegations; its intents mediated under the registered priorities and the smart contracts, outcomes kept on the ledger | 1 to 3 |

These agents add eight operations to what the architecture provides:

1. **Prediction with declared confidence**, so a decision taken on a weak forecast is known to be one.
2. **Coordination across domains** through delegations issued all or none (@sec:delegations).
3. **Authority prepared in advance**: recovery actions validated in the twin and authorized in envelopes (@sec:advance), so that at the onset they proceed at local latency.
4. **Operation in isolation** within the authority a cut-off domain holds.
5. **Mediated sharing** under registered priorities and smart contracts, with every outcome auditable.
6. **Energy actions bounded by service levels**, checked against the coverage and capacity objectives of other agents.
7. **Verified restoration and assurance**: restoration counts once read back, and the requester receives objective status, outcome counts and changes of authority (@sec:lc-assurance).
8. **Seamless replacement and learning**, with a gated handover and every outcome kept as evidence.

![UC1 in the UNITY-6G architecture: global agents in the AI/ML domain, local agents in the domains at risk, and the paths that join them](figs/f72_uc1map.png){#fig:uc1map}

@tbl:uc1stages maps each stage to the architecture and to the operations it relies on.

Table: UC1 stages mapped to the architecture and to the agentic framework {#tbl:uc1stages}

| Stage | Architecture | Agentic operations |
|----------------|------------------------------------|--------------------------------------------|
| **1 Prepare and operate sustainably** | Intent Manager and IDMO; Virtual Power Plant; Data Continuum; Digital Twin domain; Trust Layer for smart contracts | Prediction with declared confidence; energy coordination through delegations; what-if planning in the twin; recovery actions authorized in envelopes; priorities registered |
| **2 Respond** | DMOs of the affected domains; NTN and satellite backhaul; MEC deployment; Network Exposure Framework; conflict management; distributed ledger | Degraded-evidence behavior and demotion on divergence; staged actions within envelopes; operation in isolation; sharing mediated (Types 1 and 2) or negotiated (Type 3); verified outcomes |
| **3 Recover and return** | Digital Twin domain; IDMO and DMOs; Virtual Power Plant | Assessment against targets; parallel replacement with gated handover; authority restored by promotion or, for a suspended agent, by review; termination; outcomes kept as evidence |

**One loop of UC1.** A terrestrial link fails, and its traffic moves over the satellite link. The Monitoring System of the local restoration agent observes the lost link, with its coverage; its Analytics Engine localizes the failure and estimates the time to recovery, with its confidence; and its Decision Engine picks the action the recovery plan staged for this case, offloading the traffic onto the satellite link. The intent lies within the authority envelope of the agent's delegation and within an action envelope, itself a verdict that the domain's conflict fabric gave in advance when the plan was staged, so it proceeds at once; a larger move, such as one taking another tenant's satellite capacity, would go to the fabric for a fresh verdict. The Actuator moves the traffic through the domain's controller and reads the path back, and the restoration counts once the read-back shows the traffic on the satellite link.

### Non-functional considerations and cross-use-case interactions {#sec:uc1-nfr}

Safety comes from the bound stack (@sec:bounds), which keeps every action within its declared contract, granted authority, authority state, mediation and class and KPI bounds, with the last mile checking every command again; accountability from the rationale every intent carries (@sec:de-rationale) and from the ledger of sharing outcomes. Location data used to protect critical flows reaches agents only through the exposure services, within their scope, and the cost of the guardrails is itself bounded: mediation is organized by domain and envelopes keep the onset of an event clear of per-action checks, so that the energy spent on governance stays small beside the energy the use case saves. UC1 relies on the twin of UC3 for planning and for the choice of the target state. In an affected area, XR sessions of UC2 receive *modify* or *defer* verdicts within their priority bands until Stage 3 ends, and an industrial network of UC4 keeps the envelopes of its deterministic flows while its capacity is shared under the terms its operator agreed.

## UC2: real-time XR holography in 6G networks {#sec:uc2}

### Definition and scope {#sec:uc2-scope}

UC2 targets real-time, multi-user XR collaboration over 6G networks: holographic and immersive 3D content, rendered on GPUs at the edge or in the cloud, is streamed to XR clients under stringent constraints of latency and quality of experience (QoE). The use case coordinates orchestration, network resources, multi-user sessions and closed-loop adaptation, so that each session keeps its targets for latency, bandwidth and frame rate. The session runs over a mobile network sliced end to end across the RAN, Transport and Core domains, and UNITY-6G instantiates the XR server as a vertical application on GPU compute near the users.

### Operational lifecycle {#sec:uc2-life}

UC2 runs as a continuous loop of four stages, shown as A to D in @fig:uc2life: a session is requested and translated (Stage 1), deployed on compute and network resources (Stage 2), run with several users (Stage 3), and monitored and adapted throughout (Stage 4).

![UC2 lifecycle: the four stages of a real-time XR holography session, the transitions between them and the loop back from monitoring to the next request](figs/f73_uc2life.png){#fig:uc2life}

### Functional flow by stage {#sec:uc2-flow}

#### Stage 1: intent-based service request and translation {#sec:uc2-s1}

An XR service intent with its service-level agreement and compute needs reaches the IDMO, is authenticated and given its session profile and target QoE, and is decomposed into resource-facing services for the RAN, Transport, Core and the GPUs of the XR application. Domains that can jointly meet the agreement are matched with the help of the exposure services for location and QoS, admission control checks slice, transport and GPU capacity, and control parameters are prepared for each domain.

#### Stage 2: cross-domain resource orchestration and service instantiation {#sec:uc2-s2}

A slice spans the RAN, Transport and Core, with the user-plane function placed for low delay and satellite backhaul available where terrestrial resources are constrained. Lifecycle management starts the rendering and session functions with their GPUs on the chosen edge or cloud site, preloads 3D assets and confirms readiness.

#### Stage 3: multi-user XR session establishment and operation {#sec:uc2-s3}

Clients connect to the XR server over the slice and further users join. GPU rendering keeps a consistent shared state, while near-real-time radio control and adaptive bitrate or semantic level preserve QoE as users move and load fluctuates.

#### Stage 4: monitoring and dynamic adaptation {#sec:uc2-s4}

Application, compute and network telemetry (latency, frame rate, GPU load, jitter, loss) reveals degradation. Decisions choose mitigations under the agreement and policy, such as scaling GPUs, migrating to a closer edge or adjusting the slice; Actuators apply them through the prepared control parameters and confirm the new steady state, and logged outcomes improve future placement.

### Operational assumptions and policies {#sec:uc2-policy}

UC2 assumes intent-based requests, one sliced network orchestrated across domains and adjustable control parameters in every component, and rests on two constructs that make translation and adaptation systematic, neutral to technology and free of hard-coded thresholds.

**Session profiles** are versioned service classes, such as interactive multi-user holography, single-user immersive XR, broadcast holography and mission-critical XR assist, each stating a slice and QoS treatment with its priority, a compute profile, placement constraints, a state model and a security posture.

**The adaptation policy ladder** orders the actions from least to most disruptive: (1) encoding and application adaptation; (2) slice and QoS adjustment; (3) horizontal scaling; (4) placement change or migration, after checks of state transfer and session continuity. Cooldowns, hysteresis, rate limits and change budgets keep the ladder steady: escalation follows only a risk that persists after stabilization, and de-escalation is conservative. Where resources cannot satisfy a session profile, graceful degradation rejects new joiners, reduces the fidelity of the session or moves it to a lower profile, as policy states.

### How the agentic framework supports UC2 {#sec:uc2-agentic}

On top of the architecture (@tbl:ucarch), agents realize the closed-loop assurance UC2 relies on. Each rung of the ladder is the action space of an agent in the domain that owns the resources the rung adjusts, and escalation between rungs is decided by one hybrid agent, the session assurance agent, whose local parts act at their own timescale within the envelopes they receive. @tbl:uc2agents lists the agents, and @fig:uc2map places them in the architecture.

Table: The agents of UC2 {#tbl:uc2agents}

| Agent | Scope and placement | Capabilities and latency class | Authority | Rungs and stages |
|------------------|-----------------------|------------------|---------------------------|--------------|
| **QoE prediction** | Local, in the Vertical App domain, beside the XR server | MS and AE; near-real-time | Monitoring only; semantic-aware insights on QoE risk, with confidence and input quality | Stages 3, 4 |
| **Session assurance**, global part | Global, in its owning AI/ML domain | All four, its Actuator acting through the IDMO's delegation interface; non-real-time | Acts through delegations: per-session objectives and an envelope for each rung in each domain; decides escalation and placement | Rung 4; Stages 1, 2, 4 |
| **Application adaptation**, local part | Local, in the Vertical App domain | All four; near-real-time | Closed loop within an action envelope: bitrate, representation, error resilience, stream priority | Rung 1; Stage 4 |
| **Network QoS**, local parts | Local, in the RAN, Transport and Core domains, through their controllers and the exposure services | All four; near-real-time | Closed loop within the slice and QoS bounds of the session, mediated against other sessions and tenants | Rung 2; Stages 3, 4 |
| **Compute scaling and migration**, local part | Local, in the edge domain with GPUs, through orchestration | All four; non-real-time | Closed loop for scaling; migration by replacement in parallel with a gated handover | Rungs 3, 4; Stages 2, 4 |

With these agents, UC2 gains eight operations:

1. **Stabilization that holds whatever logic decides**: the cooldowns, hysteresis, rate limits and change budgets of the ladder are the stability controls of each Decision Engine, enforced by the platform at the egress gate and on the path of actuation (@sec:de), so they hold for rules, solvers and learning agents alike, and intents in excess of them are suppressed and recorded.
2. **Each rung at its own timescale**: application adaptation in the near-real-time class; slice and QoS adjustment through the controllers of each domain, the RAN intelligent controllers among them, and the exposure services; scaling and migration in the non-real-time class; and escalation to a higher rung decided by the global part when the risk persists after stabilization.
3. **Session profiles as registered objectives and priorities**, whose bands hold in every arbitration.
4. **Mediation among sessions and tenants**: within a domain the conflict fabric mediates them (Type 1), its *modify* and *defer* verdicts realizing graceful degradation, and a migration that touches several domains is mediated at the AI/ML domain (Type 2).
5. **Control parameters as a registered action space**, checked again at the last mile.
6. **Verified adaptation**, so that learning draws on confirmed steady states.
7. **Migration with continuous service**: replacement in parallel, a gated handover and rollback from a state established by read-back.
8. **Safe introduction of new codecs and models**: new adaptation logic, codecs and semantic-aware models typically enter at the advisory state, can be validated in the twin of UC3 and earn authority through evaluation, while the requester of the XR service receives the status of its QoE objectives and the counts of verified and unverified adaptations through the Network Exposure Framework.

![UC2 in the UNITY-6G architecture: the rungs of the adaptation ladder placed on the agents of the domains that own them, under one hybrid session assurance agent](figs/f74_uc2map.png){#fig:uc2map}

**One loop of UC2.** Latency rises in a session, and the rendering moves to an edge node. The Monitoring System of the compute scaling and migration agent sees the latency of the session climbing while its site's GPUs run near their limit, and its Analytics Engine forecasts that the session will soon miss its latency target, with its confidence. The lower rungs have absorbed what they can, and the global part of the session assurance agent has escalated to rungs 3 and 4 through the delegation of the edge domain, so the Decision Engine of the compute agent proposes moving the rendering to an edge node closer to the users, within the authority envelope of that delegation. The conflict fabric of the edge domain weighs the intent against the other sessions holding GPUs there, within their priority bands, and allows it. The Actuator starts the rendering on the new node beside the running one, hands the session over at a gated handover, and reads back that the session runs there within its latency target.

### Non-functional considerations and cross-use-case interactions {#sec:uc2-nfr}

UC2 demands low latency, stable throughput, reliability, scalability and security, met by coordinated slices, domain-aware placement, elastic scaling, authenticated intents and tenant isolation. Its sessions yield radio capacity and edge compute to the emergency services of UC1 within their bands, share non-terrestrial capacity with UC1, and have their placement and adaptation policies validated in the twin of UC3.

## UC3: digital twin for integrated 6G network evaluation {#sec:uc3}

### Definition and scope {#sec:uc3-scope}

UC3 defines a lifecycle driven by a digital twin to evaluate, optimize and safely evolve an integrated 6G network. The twin replicates the infrastructure of UNITY-6G from modular libraries, one for each domain and function. It runs what-if scenarios and conflict resolution, evaluates KPIs and supports the controlled deployment of validated changes, while service evolution improves models, policies and libraries over time. Its objectives are a realistic environment for training AI/ML models, including online reinforcement learning; rapid and safe testing of new services and configurations; preventive maintenance; and simpler resource management across the edge-cloud continuum.

In UC3 the twin is a service that other agents use: an agent of any use case can have its candidate changes tested on the twin before it acts, and the conflict resolver can simulate candidate actions there before a verdict.

### Operational lifecycle {#sec:uc3-life}

Five stages, from design and setup to service evolution, run across three parties (@fig:uc3life): the Network Application, an agent or application that invokes what-if scenarios and applies the changes it approves; the Digital Twin Repository, which runs the scenarios; and the Integrated Network. Five flows connect them: what-if requests (a), simulative scenarios (b), results with their metrics (c), approved changes applied to the network (d), and the repository updated to the new state of the network (e), which keeps the twin aligned with reality.

![UC3 lifecycle: the Network Application, the Digital Twin Repository and the Integrated Network, the five flows between them and the five stages](figs/f75_uc3life.png){#fig:uc3life}

### Functional flow by stage {#sec:uc3-flow}

#### Stage 1: modular digital twin design and setup {#sec:uc3-s1}

Modular libraries for each domain, with their observability exposed through the Network Exposure Framework, are composed by a DT Core through event-driven interfaces. A versioned composition profile per scenario fixes the libraries, parameters and coupling from the topology, policies and baseline telemetry, so that every run is reproducible, and Network Applications invoke what-if scenarios (flow a).

#### Stage 2: scenario simulation and conflict resolution {#sec:uc3-s2}

Scenarios test allocations, service requirements and limits under faults, traffic, mobility, energy constraints and emergency priorities (flow b). Conflicts in the twinned network, such as incompatible xApps and rApps, are detected before execution, and candidates are ranked by their predicted KPI impact.

#### Stage 3: performance evaluation and KPI assessment {#sec:uc3-s3}

Results return to the Network Application (flow c), where KPIs are scored against baselines and targets with regression and sensitivity checks, and the assessment produces an acceptance gate for each candidate and guidance for refining those that fall short.

#### Stage 4: safe deployment and live synchronization {#sec:uc3-s4}

The Network Application applies what it approved (flow d): an agent through its own Actuator, mediated and read back, and a new artifact through controlled rollout under orchestration and the domain controllers. Monitoring confirms each change, and continuous synchronization keeps the twin aligned with the network (flow e).

#### Stage 5: machine learning and service evolution {#sec:uc3-s5}

Models and policies are retrained on curated live and simulated data and validated in the twin before promotion, and improved libraries feed back into Stages 1 and 2.

### Operational assumptions and policies {#sec:uc3-policy}

**A hybrid twin.** Simulated components serve where behavior is well characterized, emulated ones where the realism of implementations matters, and learned surrogates, as fast approximators, where behavior is too complex or costly to simulate. The coupling model declares the mode of each subsystem, its validity and the fallback when fidelity falls short.

**Alignment with live telemetry.** An observability contract, consistent time semantics, state reconciliation and calibration with drift tracking keep the twin synchronized; the results of UC3 support promotion once a twin-validity gate is passed, and they reach live agents as recommendations, which confer no authority.

**Promotion of artifacts.** rApps, xApps, dApps, models, policies and configuration bundles follow an auditable path: versioned with their scope, bounds and owners; bound to a declared control contract stating who may change what; passed through four gates (provenance, safety, validation in the twin, operational readiness); introduced by canary and staged rollout with rollback; and checked after promotion against what the twin predicted.

### How the agentic framework supports UC3 {#sec:uc3-agentic}

The architecture supplies the twin, the data, the pipelines and the controls (@tbl:ucarch); the agents run the loops that use them, and the lifecycle of the framework carries the promotion of what UC3 validates. An agent of any use case asks the advisory scenario evaluation agent to test its candidate changes and receives a ranked recommendation, which is evidence for its decision and confers no authority; it decides, has its intent mediated, the verdict staying with the conflict fabric, and acts with its own Actuator. @tbl:uc3agents lists the agents of UC3, and @fig:uc3map places them in the architecture.

![UC3 in the UNITY-6G architecture: the twin, the agents that use it, and the path by which validated artifacts reach the live network](figs/f76_uc3map.png){#fig:uc3map}

Table: The agents of UC3 {#tbl:uc3agents}

| Agent | Scope and placement | Capabilities and latency class | Authority | Stages |
|------------------|---------------------|--------------------|---------------------------|--------------|
| **Twin synchronization** | Local, in the Digital Twin domain | All four; near-real-time, with a non-real-time variant | Closed loop over the twin's own state; its authority stays within the twin | 1, 4 |
| **Scenario evaluation** | Global, in an AI/ML domain, working with the twin | MS, AE and DE, open loop; offline | Advisory: a ranked recommendation to the agent that asked, which confers no authority, with predicted KPIs and conflicts and, when asked, a check of the candidates against the fabric's screening basis, which approves nothing | 2, 3 |
| **Promotion assessment** | Global, in an AI/ML domain | MS, AE and DE, open loop; non-real-time | Advisory: recommends promotion, expansion or rollback; the AI/ML domain decides and the DMOs apply | 4, 5 |
| **Artifacts under promotion** | Local or global, in the domain each one serves | As declared by each artifact | Typically enter at the advisory state, the gate outcome setting the first state, and earn authority through evaluation | 4 |

Their Analytics Engines score KPIs, check regressions, run sensitivity analyses and track the drift of the twin, predicting KPIs with surrogate models and a network simulator, and their Decision Engines test candidates on the twin under capacity, policy, safety and energy constraints and rank them. UC3 gains eight operations:

1. **Twin validity enforced as authority**: the results of the twin reach live agents as recommendations, which confer no authority, and support promotion once its alignment is proven (@sec:ceilings); the input quality and validity state that every insight carries make a twin outside its validity visible to every consumer.
2. **Promotion through the gates of the framework**: the provenance gate maps onto the integrity, digests and catalog references checked at admission, the safety gate onto the declared action space, bounds and invariants, the twin-based gate onto validation in the twin together with a correlated dry run with actuation inhibited, and the readiness gate onto the activation gate, whose checks include live observation, a read-back path, a rollback path and a feedback route (@sec:lc-gate).
3. **Progressive introduction as earned authority**: a canary is an agent at reduced authority over a narrowed control scope, staged rollout is promotion on sustained evaluation, replacement runs in parallel with a gated handover of authority, rollback starts from a state established by read-back, and the safe default posture is the declared failure behavior, with silence as the default.
4. **Post-deployment verification as evaluation**: an objective not met over evaluation's whole window lowers an artifact's authority one state, down to advisory at the lowest (@sec:lc-evaluation), and the observed outcomes, compared with what the twin predicted, return to the twin as evidence for its calibration.
5. **The control contract, declared and enforced** in the registry, with escalation by conflict type (@sec:cg-escalation) and override by priority bands.
6. **The twin as a service of every use case**, for agents that test candidates before they act, through the advisory scenario evaluation agent, whose recommendation confers no authority, and for the resolver before a verdict.
7. **Envelopes from validated regions**: regions of action that the twin has validated can be granted in advance, by the conflict fabric as action envelopes or by the IDMO as authority envelopes (@sec:advance), so that real-time loops and sudden events act at local latency within bounds the twin has explored.
8. **Evolution under model governance**: each retrained model enters as a new generation, validated in the twin.

In @fig:uc3map, the letters are the flows of @fig:uc3life: the scenario evaluation agent sends what-if requests to the twin (a), the scenarios run in the twin (b), and their results return through the validity gate (c); an artifact recommended for promotion passes the provenance, safety and twin-based gates in the AI/ML domain and reaches the domains over the bus (d), where the activation gate of each DMO checks its readiness and the artifact holds the authority it has earned so far; and the live state returns through the Data Continuum (e), where the twin synchronization agent recalibrates the twin.

@tbl:uc3stages maps each stage to the architecture, to the operations it relies on and to its outputs.

Table: UC3 stages mapped to the architecture and to the agentic framework {#tbl:uc3stages}

| Stage | Architecture | Agentic operations | Outputs |
|-------------------|--------------------------|-------------------------------|------------------------|
| **1 Design and setup** | DT Core and libraries; Data Continuum for inventories and baseline telemetry; observability exposed through the Network Exposure Framework | Twin synchronization builds the baseline snapshot; composition profile per scenario | Versioned configuration of the twin |
| **2 Simulation and conflict resolution** | Scenario runner of the Digital Twin domain; conflict management | Scenario evaluation tests and ranks candidates and predicts conflicts, and, when asked, checks the candidates against the fabric's screening basis, which approves nothing; the resolver simulates the candidate actions of live agents | Ranked candidates with predicted KPI impact |
| **3 Evaluation** | Evaluation harness; AI/ML domain | KPI scoring, regression and sensitivity checks; the twin-validity gate decides between advisory use and promotion | Ranked recommendation to the agent that asked; acceptance gates and refinement guidance |
| **4 Deployment and synchronization** | Admission and registry; IDMO and DMOs; SMO and RAN intelligent controllers; Data Continuum | The agent that asked acts through its own mediation and Actuator; artifacts promoted through admission and the activation gate, as a canary at reduced authority, with a gated handover and rollback from a known state; recalibration of the twin | Applied changes, deployed artifacts and a synchronized twin |
| **5 Service evolution** | Model lifecycle of the AI/ML domain; Data Continuum with curated and synthetic data | Retraining under model governance; validation in the twin; promotion on evidence | Updated models, policies, libraries and templates |

**One loop of UC3.** A candidate change is tested on the twin first, then applied by the agent that asked. The session assurance agent of UC2, choosing between two edge sites, asks the scenario evaluation agent for an evaluation. The twin synchronization agent has kept the twin in step with the network. The Monitoring System of the scenario evaluation agent observes the live state that the twin replicates, its Analytics Engine predicts the KPIs of each candidate with surrogate models and a network simulator, in insights labeled as simulated that carry the twin's validity, and its Decision Engine tests the candidates on the twin, ranks them and, as asked, checks them against the screening basis that the conflict fabric maintains (@sec:cg-screening), a check that approves nothing. Holding the advisory state, the agent returns a ranked recommendation, which is evidence for the decision and confers no authority. The agent that asked decides, has its intent mediated, the verdict staying with the fabric, and acts with its own Actuator, which verifies the outcome.

### Non-functional considerations and cross-use-case interactions {#sec:uc3-nfr}

UC3 is a shared capability that the other use cases consume to validate changes and govern their rollout, and its agents are governed like any other: audit through the Trust Layer, authority held in the registry, and every promotion, demotion and rollback attributable to the artifact, its version and its contributor. It pre-validates the recovery playbooks of UC1 and quantifies their survivability under stress, and the recovery actions it validates are granted as the authority envelopes staged in UC1's first stage; it validates the placement and capacity policies of UC2 and regression-tests the adaptation strategies of UC2 before they enter its ladder; and it validates the multi-RAT switching and QoS policies of UC4 before rollout.

## UC4: multi-RAT O-RAN enabled NPN for time-sensitive Industry 4.0 applications {#sec:uc4}

### Definition and scope {#sec:uc4-scope}

UC4 addresses time-sensitive Industry 4.0 traffic over a non-public network (NPN) that combines several radio access technologies (RATs) under O-RAN-enabled control. Its target is deterministic, dependable connectivity, with bounded latency and jitter and high reliability, obtained by combining at least two RATs, the cellular RAT and IEEE 802.11 access, with closed-loop monitoring, configuration and traffic steering that keep QoS under load, coverage changes and mobility.

### Operational lifecycle {#sec:uc4-life}

The lifecycle runs through four stages with explicit feedback loops (@fig:uc4life): Stage A deploys the multi-RAT NPN, Stage B establishes time-sensitive connectivity over both RATs, Stage C monitors the traffic flows in real time, and Stage D reconfigures each RAT, switching and steering traffic as needed, before the loop returns to connectivity and monitoring.

![UC4 lifecycle: the four stages of the multi-RAT NPN, the transitions between them and the return from reconfiguration to connectivity](figs/f77_uc4life.png){#fig:uc4life}

### Functional flow by stage {#sec:uc4-flow}

#### Stage A: deployment of the multi-RAT O-RAN enabled NPN {#sec:uc4-sa}

Time-sensitive classes, targets and critical endpoints are defined. RAN nodes for each RAT, a local core and edge compute are deployed under the SMO and near-real-time control, with IEEE 802.11 access points onboarded as O-RAN-manageable elements; time synchronization, determinism budgets and admission control are set up, devices and flows are registered with their policies, and readiness is verified.

#### Stage B: TSN connectivity via both RATs {#sec:uc4-sb}

Time-sensitive paths are bound to the flows on each RAT, with per-flow shaping, scheduling and admission control. Standby or parallel paths with duplication, a preferred RAT, client logic for fast switchover transparent to the application, and the exposure of the flows through the Network Exposure Framework are put in place, and baseline KPIs are recorded for each flow.

#### Stage C: monitoring traffic flows in real time {#sec:uc4-sc}

Per-flow and per-RAT latency, jitter, loss and queue depth, with radio, mobility and IEEE 802.11 indicators, reveal load spikes, coverage holes and interference. Correlated telemetry locates where the determinism budget is consumed, and thresholds or forecasts of a violation trigger reconfiguration.

#### Stage D: (re)configuration of each RAT to maintain QoS {#sec:uc4-sd}

RAT parameters are tuned, scheduling is adjusted or traffic shifts to the alternate RAT while the constraints of the flows hold, and per-RAT policies such as handover thresholds, power and channel are reconfigured. Post-action KPIs are verified, the system iterates or escalates while the issue persists, and updated baselines feed back into Stages B and C.

### Operational assumptions and policies {#sec:uc4-policy}

**Time and determinism.** Predictable delivery needs accurate time across endpoints, network elements and loops, from a hierarchy of time authority with redundant sources. Time health is correlated with flow performance to tell congestion apart from time instability, and a policy sets the posture when it degrades. Determinism is a budget decomposed per segment (endpoint, access per RAT, transport, processing and the impact of control), and a flow is acceptable while each segment stays within its share.

**Safe RAT switching.** A per-flow policy states whether a flow may switch or stays pinned to its RAT, whether it switches make-before-break, and whether duplication is its default. Hysteresis permits a switch on a sustained advantage of the candidate RAT and a sustained risk on the current one; hold-down timers restrict repeated switching; a safety ladder tries tuning, transport treatment and redundancy first; and post-switch verification triggers a rollback when behavior worsens.

### How the agentic framework supports UC4 {#sec:uc4-agentic}

On top of the architecture (@tbl:ucarch), the agents of UC4 follow its loops at three timescales (@tbl:uc4agents): their Monitoring Systems collect per-flow latency, jitter and loss with time health, and their Analytics Engines attribute the consumption of the budget to segments.

Table: The agents of UC4 {#tbl:uc4agents}

| Agent | Scope and placement | Capabilities and latency class | Authority |
|----------------|--------------------------|------------------|--------------------------------------|
| **Flow monitoring** | Local to the NPN, per flow across both RATs | MS and AE; near-real-time | Monitoring only: per-flow latency, jitter and loss, and the share of the budget each segment consumes |
| **Cellular RAN tuning** | Local, beside the distributed unit of the cellular RAN | All four; real-time, with a near-real-time variant | Closed loop within action envelopes that cover every real-time action type |
| **IEEE 802.11 tuning** | Local, at the IEEE 802.11 access points and their controller | All four; real-time, with a near-real-time variant | Closed loop within action envelopes that cover every real-time action type |
| **Multi-RAT steering** | Local to the NPN, or hybrid across the two RAT domains | All four; near-real-time | Closed loop: preconditions checked first, each switch mediated against the objectives of each RAT domain, its new path confirmed before traffic moves and the switch verified by read-back, with flapping bounded by stability controls |
| **TSN configuration** | Local, through the controller of the deterministic segments | All four; non-real-time | Closed loop over the configuration of the deterministic segments, within the bounds of the deployment |

With these agents, UC4 gains eight operations:

1. **Loops at their timescale**: real-time tuning of each RAT, near-real-time steering and non-real-time configuration of the deterministic segments (@sec:latency).
2. **Coordination across domains**: steering across the cellular and IEEE 802.11 domains within one deterministic service.
3. **Authority prepared in advance**: action envelopes for every real-time action type (@sec:advance), so both RATs are reconfigured within 10 ms of the decision.
4. **Mediation** of each switch against the objectives of each RAT domain.
5. **Guarded introduction** of new steering logic, which typically enters at the advisory state, the gate outcome setting its first state, and earns authority through evaluation.
6. **Verified actuation**: the new path is confirmed before traffic moves, and each switch is verified by read-back.
7. **Continuity under faults**: mediation fails closed, so traffic stays on its current path until a switch holds its verdict.
8. **Evidence that keeps the tail visible**: missed deadlines and jitter reported apart from the mean.

The switching safety of UC4 maps onto the framework: hysteresis and hold-down timers are stability controls enforced at the egress gate of the multi-RAT steering agent, the per-flow policy bounds its action space, the posture for degraded time health is declared failure behavior, and post-switch verification is the read-back of the Actuator.

**One loop of UC4.** The quality of the IEEE 802.11 access drops, and the flows switch to the cellular RAT without breaking. The Monitoring System of the multi-RAT steering agent sees latency, jitter and retransmissions rising on the time-sensitive flows of the IEEE 802.11 access, with time health within bounds, and its Analytics Engine attributes the overrun to the access segment and predicts a violation, with its confidence. Tuning has absorbed what it can and the risk outlasts the hysteresis, so its Decision Engine chooses to switch the flows to the cellular RAT, make-before-break, as their policy allows. The conflict fabric mediates the switch against the objectives of the cellular RAT domain, whose cells take the load, and allows it. The Actuator checks the preconditions, sets up the cellular path and confirms that it meets the budget of the flows before traffic moves, then switches each flow without breaking it and reads back that every flow runs on the cellular RAT within its budget, and the hold-down begins.

### Non-functional considerations and cross-use-case interactions {#sec:uc4-nfr}

UC4 demands determinism above all: its loops preserve bounded latency and jitter for critical flows, NPN policies define which industrial application functions may invoke exposure or influence QoS, changes are auditable, and switching is constrained against oscillation, with fallback policies that keep operation safe. Where its coverage overlaps UC1, its deterministic flows keep their envelopes while shared capacity is negotiated under the terms its operator agreed; it contends with UC2 for radio capacity, and the twin of UC3 validates its policies before rollout.

## Where the use cases meet {#sec:uc-meet}

The use cases exercise the same architecture in different ways: resilience and sustainability in UC1, low latency and QoE in UC2, a faithful twin and safe change in UC3, and determinism across two RATs in UC4. This section draws both layers across them.

### What the architecture provides {#sec:uc-meet-arch}

@tbl:ucarch summarizes how each use case exercises the main elements of the architecture.

Table: Architectural support across the four use cases {#tbl:ucarch}

| Element | UC1 Disaster handling | UC2 XR and holography | UC3 Digital twin | UC4 Multi-RAT NPN |
|----------------|---------------------|---------------------|---------------------|---------------------|
| **IDMO and DMOs** | Readiness and restoration services across domains; domain autonomy when cut off | XR service composed across RAN, transport, core and edge | Validated changes applied to live domains | End-to-end deterministic service across two RAT domains |
| **Domains** | O-RAN, NTN, Core, Transport, edge continuum | O-RAN, Transport, Core, edge with GPUs, Vertical App | All domains, as twinned | O-RAN, non-3GPP RAN, Core, TSN segments |
| **Data Continuum** | Measurements, energy status, forecasts | Network, compute and QoE telemetry | Live telemetry for calibration and synchronization | Per-flow latency, jitter and loss per RAT |
| **AI/ML domain** | Prediction, planning and sharing models; global agents | QoE and semantic-aware models | Evaluation and promotion agents; training, including online reinforcement learning | Steering and scheduling models |
| **Digital Twin domain** | What-if planning; choice of target state | Optional evaluation of placements | The core of the use case, a service to every agent | Evaluation of multi-RAT policies before runtime |
| **Network Exposure Framework** | QoS and location for critical flows | QoS sessions for XR flows | Twin and KPI status exposed to consumers | QoS monitoring and traffic influence for TSN flows |
| **Trust Layer** | Smart contracts and ledger for sharing | Authorization of sessions and APIs | Audit of promoted artifacts | Authorization of industrial application functions |
| **Energy functions** | Virtual Power Plant and microgrids | Energy efficiency of rendering and streaming | Energy as an evaluated KPI | Energy within determinism constraints |

### What the AI-native approach adds {#sec:uc-meet-adds}

The agentic framework turns the closed loops of every use case into governed operations, eight in all, each resting on a mechanism of the framework:

1. **Closed loops at the timescale of the problem**, each in the latency class its effective latency supports (@sec:latency).
2. **Coordination across domains** through delegations that the IDMO issues all or none (@sec:scopes and @sec:delegations).
3. **Authority prepared in advance** in action envelopes, authority envelopes and distributed policies, so that real-time loops and sudden events proceed at local latency (@sec:advance).
4. **Mediation of competing intents** through the four interactions of the conflict fabric, with priorities bounded by the registry (@sec:cg).
5. **Guarded introduction of new logic** through admission and the activation gate, with authority earned through evaluation (@sec:lc and @sec:in).
6. **Verified actuation and assurance**: four outcomes established by read-back, and assurance assembled from the platform's own events (@sec:act-outcomes and @sec:lc-assurance).
7. **Continuity under faults**: declared failure behavior, mediation that fails closed with the authority state left as it is, operation when cut off, and replacement with a gated handover (@sec:cg-sync, @sec:kp-degradation, @sec:ic-unreachable and @sec:lc-replace).
8. **Evidence for learning and accountability**: rationales and outcomes kept for evaluation, model governance and audit (@sec:de-rationale and @sec:cg-evidence).

@tbl:ucops shows how each use case relies on these operations.

Table: Operations of the AI-native approach used by each use case {#tbl:ucops}

| Operation | UC1 Disaster handling | UC2 XR and holography | UC3 Digital twin | UC4 Multi-RAT NPN |
|----------------|---------------------|---------------------|---------------------|---------------------|
| **Loops at their timescale** | Near-real-time restoration; non-real-time energy and sharing | Near-real-time QoE loops in RAN and edge; non-real-time placement | Twin synchronization in near-real-time; offline, advisory evaluation | Real-time scheduling; near-real-time steering; non-real-time policy |
| **Coordination across domains** | Energy and restoration agents with local parts in every domain at risk | Session assurance across RAN, transport, core and edge | Changes promoted to several domains at once, all or none | Steering across the cellular and IEEE 802.11 domains |
| **Authority prepared in advance** | Recovery actions staged in authority envelopes | Adaptation ladder within action envelopes | Envelopes derived from what the twin validated | Action envelopes for every real-time action type |
| **Mediation** | Tenants, objectives and domains, under contracts | Sessions competing for GPUs and radio capacity | Candidate actions simulated by the resolver; candidates checked against the screening basis on request | RAT switching against the objectives of each RAT domain |
| **Guarded introduction** | Plans and models admitted before the season of risk | New codecs, models and adaptation logic | Twin-trained agents typically enter at advisory, the gate outcome setting their first state, and are promoted on evidence | New steering logic typically entering at advisory, the gate outcome setting its first state |
| **Verified actuation** | Restoration counted once read back | QoE outcomes verified against session profiles | Observed outcomes compared with the predictions of the twin | New path confirmed before traffic moves; each switch verified by read-back |
| **Continuity under faults** | Domains cut off keep acting; parallel replacement | Session migration with gated handover | Rollback from a known state; safe default posture | Failing closed keeps deterministic traffic flowing |
| **Evidence** | Outcomes and prediction errors feed the next plan | QoE outcomes feed the models | Evidence is the product of the use case | Missed deadlines and jitter reported apart from the mean |

The weights differ: UC1 leans on authority prepared in advance, operation in isolation and mediated sharing; UC2 on loops at their timescale and mediation among sessions; UC3 on guarded introduction and on the twin as a service; and UC4 on real-time loops within envelopes and on reporting that keeps the tail visible. One framework, with one descriptor, gate, set of bounds and mediation, serves all four.

### Contended resources, one mechanism {#sec:uc-meet-shared}

The use cases share four contended resources, and there the agentic layer matters most (@fig:ucmeet):

- **Radio capacity**, between the emergency flows of UC1, the XR sessions of UC2 and the deterministic flows of UC4.
- **Edge compute**, between the MEC units of UC1, the GPU rendering of UC2 and the evaluation workloads of UC3.
- **Energy**, through the Virtual Power Plant of each domain, which every use case draws on and UC1 optimizes explicitly.
- **Non-terrestrial capacity**, which UC1 uses for restoration and UC2 for backhaul.

One mechanism settles every contention. The agents of every use case have their control parameters and target KPIs registered with the conflict fabric of the domain concerned, which mediates their intents within the priority bands of their service tiers; conflicts between domains are escalated to the AI/ML domain (@sec:cg-escalation), and the twin of UC3 lets the resolver simulate candidate actions before a verdict. An emergency in UC1 therefore changes the verdicts that UC2 and UC4 receive while their agents stay exactly as they are: their intents are modified or deferred within their bands, deterministic flows keep their envelopes, and normal verdicts resume after the emergency. The conflict outcomes, kept per agent and per service (@sec:cg-evidence), are how UNITY-6G measures the reduction of the performance penalty caused by conflicts (@sec:kp).

![Where the use cases meet: agents of the four use cases on shared resources, mediated by the conflict fabric of each domain and, across domains, at the AI/ML domain](figs/f78_ucmeet.png){#fig:ucmeet}
