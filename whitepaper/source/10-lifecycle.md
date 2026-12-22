<!-- fw8 -->
# Lifecycle {#sec:lc}

An agent that has been admitted is not yet an agent that may act. Between the acceptance of a descriptor and the first decision that reaches the network there is a sequence of checks, and this chapter specifies it. The preceding chapters described contracts an agent declares; this chapter is where those declarations become verified bindings, because a declaration remains an assertion of its contributor until the platform has tested it, and only then becomes a property of the system.

The chapter also specifies what happens after activation: the authority states an agent can occupy, how it moves between them, what the party that instantiated the agent is told, and what happens when the objective cannot be met.

## From descriptor to running agent {#sec:lc-chain}

The chain has seven steps, in a fixed order:

1. **Issue.** A descriptor is issued for instantiation to the shared platform pipeline of an AI/ML domain, together with the values it leaves to that moment: the target values of the objectives bound at instantiation and the concrete identities of its scopes.
2. **Admit.** The pipeline admits the descriptor against the checks of @sec:lc-admission, grants the agent its authority and records the grant in the authority records of the registry.
3. **Resolve.** A local agent then goes to its DMO. A global agent stays with the AI/ML domain that admitted it, its owning AI/ML domain, which registers it with the IDMO; the IDMO resolves the service tree into one delegation per domain and issues each to the domain concerned. Resolution happens once, at instantiation, and a change is made by a new agent (@sec:lc-replace).
4. **Realize.** The DMO runs the checks that need the domain's facts and instantiates the tuples and the services that its part of the service tree declares, assigning identity, generation, endpoints, credentials and the agent's topic, setting up the bindings of its loops, and holds the enforced copy of the agent's authority and bounds. For a global agent its owning AI/ML domain does the same, while the IDMO assigns the agent's identity and generation and keeps its own copy of the agent's authority. Realization is all or nothing and is recorded before it acts: creation begins only once every check of the realization has passed, each element is entered in the resolved configuration before it is created, so that a realization stopped at any point leaves a record naming everything that may exist, and a realization that fails closes every element entered, in reverse order, and revokes the credentials of its generation.
5. **Gate.** The activation gate of @sec:lc-gate runs, and only on its outcome is the agent permitted to emit decisions.
6. **Run.** The loop cycles locally, without a round trip to an orchestrator in each cycle, and assurance is reported throughout to the requester — the party that issued the descriptor — as @sec:lc-assurance describes.
7. **End.** At termination the agent's topics and bindings are closed, each checked off its resolved configuration, and the generation retired.

Throughout this chapter, the owning AI/ML domain of a global agent takes the place that the DMO holds for a local agent, and reports each lifecycle operation on the agent to the IDMO before it takes effect. Service orchestration, in which a customer-facing service is decomposed into resource-facing services per domain, runs in parallel with this chain.

For a contributor, this chain is a short path: the contributor's algorithm becomes the logic of capabilities, and the platform does the rest. The algorithm supplies one or more of an agent's capabilities and may reuse capabilities that others have contributed. Its logic ships as a signed package — a software image, code or a script — identified by its digest, with the descriptor that declares what the platform must know. Admission checks the descriptor and registers what the agent touches with the conflict fabric, the DMO realizes the agent's capabilities and their bindings, and past the gate a newly contributed algorithm typically enters advisory and earns authority through evaluation (@sec:lc-evaluation); the gate outcome sets the first state. For a global agent, its owning AI/ML domain does the same.

## Admission {#sec:lc-admission}

Admission checks the descriptor in the admission service of the AI/ML domain to which it is issued; the checks that need a domain's facts — free resources, support of the controller and the loop latency the proposed placement achieves — run at the DMO at realization. Every check rejects on failure, and none produces a warning that lets the agent through.

The structural checks establish that the descriptor is well-formed and authentic: a supported version of the descriptor structure with its compatibility satisfied, a valid hash and signature, the attestations of the artifacts where the trust domain requires them, and every dependency available at the required version.

The semantic checks establish that the declared agent is one the framework permits:

- **Scopes contained.** The control scope lies within the scope its observations justify, which lies within the declared domain scope, which lies within the trust domain.
- **Capabilities resolved.** Every delegated capability names a resolvable provider whose declared scope covers the consumer's, with a pinned interface profile and range of compatible versions, and every partial capability lists its subset.
- **Clean contracts.** Insight contracts carry no action-shaped fields, intent contracts no controller-native commands, and observation contracts no model outputs.
- **Behavior declared.** Validity conditions are conditions over observable features that a machine can evaluate; a typed failure policy without ambiguous values is present for every capability the agent performs; the effective loop latency can be computed from the distribution of the capabilities, and the effective class is assigned; and a conflict-resolution policy is present with its priority rules.
- **Actions bounded.** Every permitted action carries bounds on its parameters, rate limits and a declared verification method, and unverifiable actions are declared as such, with the authority they allow capped accordingly.

The consistent shape of these checks is that the platform is flexible about what may be declared and strict in requiring that it be declared. A contributor may describe an unusual agent; a contributor may not describe an agent incompletely and have the gaps filled by defaults of the platform, because a default unseen by the contributor would be behavior for which nobody had taken responsibility.

## The activation gate {#sec:lc-gate}

A running container proves only that an agent exists. Placement establishes nothing about whether the agent can observe what it claims to observe, reach what it claims to control, or have its actions verified. The activation gate is where each of those is proven, and the emission of decisions is enabled last.

Nine checks run in order, operated by the DMO on evidence the platform verifies itself, and the outcome of the gate is recorded in the authority records of the AI/ML domain (@fig:lcgate):

1. **Live observation.** The Monitoring System is publishing within its scope, with coverage at or above the declared minimum: data has been observed, beyond a process having started.
2. **Model availability and compatibility.** The declared artifacts and endpoints can be resolved, within their pinned ranges of versions, and every model and the feature set an Analytics Engine pins match their pins, a model its logic loads without a pin failing the check (@sec:ae-models).
3. **Actuation authority.** The control scope and the action space are registered and consistent with the authority granted at admission, within what the descriptor declares.
4. **Controller reachability.** The southbound controller is reachable and its interface version lies within the pinned range.
5. **Verification path.** A read-back route is proven for every action declared verifiable. An action that fails this check is either declared unverifiable, with its authority capped, or rejected.
6. **Rollback capability.** A rollback route is proven wherever the failure policy declares one.
7. **Conflict binding.** The endpoint of mediation is bound and responding, which turns approval outside the agent from a stated rule into a property that cannot be bypassed.
8. **Feedback route.** The path of actuation feedback is proven to both the Decision Engine and the DMO.
9. **Correlated dry run.** One end-to-end cycle is completed with the Actuator inhibited and the feedback correlated.

![From descriptor to running agent: seven steps, the nine checks of the activation gate, and the first authority state each gate outcome sets](/home/claude/d24v8/figs/lc_gate.png){#fig:lcgate width=15.5}

Each of these is a precondition of a safe decision. Enabling decisions before they hold would mean that the first decision of a new agent's life is taken under unverified conditions, at the single moment of highest risk in the agent's lifecycle. Failure of the gate leaves the agent admitted but not active, with nothing partly enabled.

Each check that needs a runtime is run by that runtime on the gate's call, within the check's deadline, and answered as passed or failed with its evidence and a reason; a check left unanswered within its deadline fails. The Actuator stays inhibited for as long as the agent is admitted but not active. The gate's own traffic leaves the network and the evidence untouched: the runtimes carry the gate's messages without effect, and every budget, every statistic and the evidence that evaluation reads leave them out. A gate belongs to its generation: its result is recorded and published only if that generation is still the one being gated when the checks end.

### The correlated dry run {#sec:lc-dryrun}

A binding that carries executable intent is tested with actuation inhibited before it is activated, and acceptance requires one correlated end-to-end dry run. This is the platform's proof that the whole chain operates: observation, insight, decision, inhibited actuation and the correlation of feedback, exercised once with the network untouched. The cycle begins with an observation that the Monitoring System publishes and is followed as one trace to the correlated feedback. The dry run is what distinguishes eight checks that each pass on their own from a chain that actually carries a cycle end to end, since components can each be reachable and still fail to correlate.

### Gate outcomes {#sec:lc-outcomes}

The gate has four outcomes — full, restricted, advisory and observation only — which set the first authority state: full operation leads to the closed loop with full authority, restricted operation to the closed loop with reduced authority, advisory operation to the advisory state, in which intents are published as recommendations and proceed only when approved, and observation only to monitoring only.

Advisory is the right outcome for a newly admitted experimental agent, and is the adopted entry state of the extension path. An agent that must prove itself is better placed where its decisions are visible and inert than excluded until someone is confident enough to grant it authority, because only the first arrangement produces the evidence on which confidence can be based.

## Authority states {#sec:lc-states}

An agent occupies exactly one of the seven authority states of @sec:ceilings, held in the registry. In the state *admitted but not active*, admission has passed and the gate is unsatisfied, and no decision is emitted. In *monitoring only*, the Monitoring System and the Analytics Engine are active and the Decision Engine is not invoked. In *advisory*, intents are published as recommendations, and one proceeds only when approved, as an intent carrying the reference of the approval and after mediation; this is the entry state of experimental agents, and the lowest state to which evaluation lowers an agent whose objective is not met. In the *closed loop with reduced authority*, decisions are enabled within a narrowed control scope, tighter bounds and a lower priority band; this is also the state to which evaluation first lowers an agent with full authority whose objective is not met. In the *closed loop with full authority*, the agent acts within its full granted authority. In *suspended*, the emission of decisions is withdrawn and actuation is inhibited, except to complete the verification and permitted rollback of transactions in flight, while monitoring and analytics may continue. *Terminated* is the end state.

The transitions follow from the states. From admitted but not active, an agent moves to the state its gate outcome sets, or to termination. From monitoring only, it moves to a higher state within its ceiling on a gate outcome or a promotion. From advisory, it moves to the closed loop with reduced authority on sustained conformant evaluation, and from there to the closed loop with full authority on sustained conformance; each promotion raises it one state, after a whole window in its current state that meets the promotion criteria of its grant. From every active state it moves to a lower state automatically on its declared thresholds, and to suspension; from a closed-loop state it also moves one state lower, down to advisory, after a whole window over which evaluation finds an objective not met. From suspension, it returns to a state within its ceiling only by a decided act with a record — a review, which may be the evaluation function acting on declared evidence — or it is terminated.

Promotion requires the gate and, for experimental agents, sustained conformant evaluation as well; it is decided in the AI/ML domain and then sent to the enforced copy as a signed authority record. Demotion is automatic on the thresholds that the admitting AI/ML domain declares in the grant, each naming the events it counts, such as conformance faults or deadline overruns, the number of them within the declared window at which it holds, and the state to which it lowers the agent; where several thresholds hold, the agent drops to the lowest of their states. Such a demotion takes effect at once in the enforced copy held by the DMO, is then reported to the authority records and requires no human step. A demotion on divergence from the objective is decided by evaluation in the AI/ML domain and reaches the enforced copy as a signed authority record, as @sec:lc-evaluation describes. Every transition is a lifecycle event to the DMO and appears in assurance.

The states are deliberately reversible and deliberately explicit. An authority that could be granted, but withdrawn only by human intervention, would persist through exactly the conditions that should remove it.

Where mediation, the platform's state store or a runtime's copy of the agent's authority is lost, decisions stop at once in the runtime concerned, which fails closed, and the cause is reported, the loss of mediation also as a binding fault; on a loss of mediation, the intents within an action envelope valid at the loss continue until the envelope's expiry. The authority state is left as it is, so that decisions resume when the dependency returns, with nothing to restore.

### Isolation of instances {#sec:lc-isolation}

The unit of isolation is the agent instance, identified by its descriptor, its assigned domain and its own identity. Each instance holds separate policy state, model state, decision history, action correlation, evaluation windows and lifecycle, and its generation fence is its own. Instances that share physical resources remain separate agents. A read-only collector of the Monitoring System may be shared only where the service trees of the instances it serves declare it shared and read-only, with a separately scoped logical stream for each instance. The identity of the instance is what prevents state from colliding when several agent instances occupy one domain at the same time.

The capabilities realized in a domain are those the descriptors instantiated there declare, so a closed-loop agent in one domain may coexist with an observation agent in another. The monitoring flag of a resource-facing service provisions a monitoring capability for service orchestration; a closed loop exists only where a descriptor declaring one is instantiated.

## Evaluation {#sec:lc-evaluation}

Evaluation judges each agent on the platform's own evidence alone, and from that judgment come the agent's promotions, its demotions on divergence and the assurance reported to the requester. It runs in the AI/ML domain that admitted the agent, and reads from the Data Continuum the outcomes of the agent's actuation by kind (@sec:act-outcomes), the lifecycle and conformance events that the DMO publishes for the agent's runtimes, the statistics of the verdicts that the conflict fabric gave its submissions (@sec:cg-evidence), and the samples of its objectives' KPIs, each sample an observation of the metric that the KPI's catalog entry names; for a global agent it adds the DMOs' reports on its delegations. Each record counts once, and only final outcomes count. Evaluation runs in each period for every agent instance that is active or suspended, and an operator or an authorized management function may also request it on demand for one instance.

One rule judges every objective: it is met while its KPI stays safely within the target, at risk as the KPI nears the target within the declared margin, and not met beyond the target (@sec:objectives). For an objective that holds the loop time at the 99th percentile below a target of 20 ms, with a margin of 10%, the objective is met while that loop time stays at or below 18 ms, at risk above 18 ms and up to 20 ms, and not met beyond 20 ms. The status is judged over the objective's window, and among the objects of the agent's scope the worst sample decides. An objective is unknown where its window is empty of samples, where the catalog entry of its KPI leaves its samples undefined, or where its target is bound at instantiation and its value has yet to reach evaluation. An objective at risk or unknown leaves the agent's authority as it is.

Divergence lowers authority one state at a time. An objective not met over evaluation's whole window, a window spent wholly in the agent's current state, lowers the agent one state along the closed loop with full authority, the closed loop with reduced authority and advisory, and a further whole window not met in the new state lowers it once more. The demotion is decided by evaluation in the admitting AI/ML domain and sent as a signed authority record that names the objectives concerned and carries the summary of the window as its evidence; the enforced copy applies it. Advisory is the lowest state a divergence reaches, and there the agent's intents wait for approval. The floor is deliberate: an objective can be missed for a cause outside the agent, such as the weather on a radio link or the traffic offered, and an agent lowered for it stays observed and under approval, from where the promotion criteria of its grant raise it again. Suspension is left to the causes that @sec:ceilings lists, among them the declared thresholds on faults, which the DMO applies in the enforced copy, and operators.

Promotion runs the other way, on criteria that the admitting AI/ML domain declares in the grant where its policy names them: a window, a minimum number of final outcomes, a maximum share of unverified and unresolved outcomes and a maximum rate of unresolved conflicts, with every objective met and the window free of conformance faults. Evaluation judges the criteria over a window spent wholly in the agent's current state, and the AI/ML domain raises the agent by a signed authority record one state along monitoring only, advisory, the closed loop with reduced authority and the closed loop with full authority, up to its ceiling, so that each state is held for a whole window before the next. Authority lowered by a downgrade thus returns through a decided act on record: within the active states that act is a promotion on the criteria of the grant, and for a suspended agent it is a review, which may be the evaluation function acting on declared evidence.

Evaluation's own changes of authority are decided in the AI/ML domain and applied in the enforced copy, while for changes to infrastructure and network evaluation recommends and the orchestrators act, as @sec:lc-assurance describes.

## Assurance to the requester {#sec:lc-assurance}

The requester — the party that issued the descriptor for instantiation — is entitled to learn that the agent is meeting its objectives and fully handling what it acts on, without inspecting the internals of the agent. Five things are reported:

- **objective status** against the agent's declared objectives, as met, at risk, not met or unknown;
- **an outcome summary** of actuation, including the counts of acknowledged but unverified and of unresolved outcomes;
- **changes of authority state**, meaning any downgrade or suspension of a participating agent;
- **events of unachievable objectives**, raised when a Decision Engine exhausts its budget of re-decisions;
- **the rates of unresolved conflicts and of deferrals**.

The second of these carries the weight. Unverified and unresolved outcomes are precisely those that would otherwise present as success, and an agent that reports healthy while achieving nothing physically is the exact failure this reporting exists to expose. For each window, the summary gives the final outcomes by kind, with the unverified and the unresolved apart, the time from submission to outcome at the median and at the 99th percentile, the verdicts on the agent's submissions with the rates of deferrals and of unresolved conflicts, and the conformance faults by kind with the overruns of deadlines. Assurance is assembled by evaluation in the assurance records of the AI/ML domain from lifecycle and feedback events that the platform emits and the DMOs report, for the same reason the activation gate uses platform evidence: a component reporting on its own health reports the health it believes it has. The registry of the admitting AI/ML domain publishes each report on the agent's topic, from which the DMO and the requester receive it. For a global agent, its owning AI/ML domain assembles assurance end to end, adding the DMOs' reports on its delegations, which it reads through the IDMO's read link.

The vocabulary of assurance is adopted from the evaluation work of UNITY-6G. Its states and the recommendations associated with each are:

- **healthy** — the objective is met with no adverse indicators: continue;
- **observe** — indicators warrant closer watching: continue, or tune;
- **degraded** — the objective is at risk or partially unmet: tune, or scale;
- **restricted** — operating below the declared authority: tune, or restart a component;
- **unsafe** — conditions under which continued action is unwarranted: suspend actions;
- **failed** — the objective is not met, with no path to recovery within the binding: terminate.

Evaluation derives the state from the items reported, the first of the following that holds deciding it: failed, where an objective is not met and its budget of re-decisions was spent within the window; unsafe, where the agent is suspended; restricted, where its authority state lies below the ceiling of its grant; degraded, where an objective is at risk or not met; observe, where an outcome was left unverified or unresolved or a conformance fault occurred; and healthy otherwise.

The evaluator, hosted in the AI/ML domain, provides the evidence and the urgency and leaves changes to infrastructure and network to the orchestrators: the owning DMO, or the owning AI/ML domain for a global agent, applies the authorized lifecycle operation. This is the same separation Chapter 5 reached from the side of analytics, and the two agree.

## Replacement runs in parallel {#sec:lc-replace}

Where an agent cannot meet its objective, it reports degraded, and a change of objective, scope or service tree is made by instantiating a new agent from a new descriptor; for a global agent, the same holds where its delegations cannot meet the end-to-end objective. The framework provides no fast re-planner at runtime, because such a re-planner would be a global decision engine under another name, holding authority across domains that the federation model grants only through the delegations of the IDMO.

The objective remains served while the replacement is prepared. The incumbent continues operating throughout: it keeps observing, keeps deciding within its granted authority and keeps actuating, at the degraded objective it is able to meet. The replacement is admitted, instantiated and gated in parallel, against the same checks as any other agent. What the lifecycle path costs is therefore the cutover, while the preparation takes place alongside the running service.

### Handover {#sec:lc-handover}

Authority over an action space has one holder at a time. The incumbent instances retain authority until the replacement instances have satisfied the activation gate; only then is authority withdrawn from the incumbents and the replacements activated. Generation fencing on the agent instance is the mechanism: intents carrying a retired generation are refused at the conflict fabric, and delegation requests carrying a retired generation are refused by the IDMO as stale, so an incumbent that has not yet observed its own demotion cannot act after the point of handover.

Where a replacement instance fails its gate, the incumbents keep their authority and continue, degraded. A handover that demoted the incumbents first would turn a failed replacement into an unserved objective.

Should deployments later require adaptation faster than a gated handover allows, its natural home is a supporting orchestration application operating between domains, as the UNITY-6G architecture envisages; that decision is left to a later stage, and the framework is designed to accommodate it.

## Termination {#sec:lc-end}

Termination retires the generation, closes the agent's topics and bindings with their subscriptions, checking each off the agent's resolved configuration, and releases the identity; for a global agent, the owning AI/ML domain reports the termination to the IDMO first, which withdraws the agent's delegations and retires its generation. An agent in termination completes or abandons its outstanding transactions according to its declared failure behavior, and every action it takes to the end is mediated.

Outstanding actuation transactions that remain unresolved at termination are reported as unresolved. A terminated agent that leaves a known fault behind it is far preferable to one that leaves the network in a state nobody recorded.

## Requirements {#sec:lc-reqs}

**Admission and gate**

- **Admission rejects on failure.** Every structural and semantic check of admission shall reject the descriptor on failure; every element of a descriptor shall come from its declaration, with no defaults supplied by the platform.
- **Emission of decisions enabled last.** The platform shall enable the emission of decisions for an agent instance only once every check of the activation gate is satisfied; failure of the gate shall leave the instance admitted but not active, with nothing partly enabled.
- **The gate runs on evidence the platform verifies.** Every check of the gate shall be satisfied against evidence the platform observes; live observation shall mean data observed within scope at or above the declared minimum of coverage.
- **A correlated dry run precedes activation.** A binding carrying executable intent shall complete one correlated end-to-end cycle with actuation inhibited before activation, and newly admitted experimental agents shall enter at the advisory state.

**Authority states**

- **One authority state, held in the registry.** An agent instance shall occupy exactly one authority state, held in the registry, and the gate through which intents leave shall consult that state in every cycle.
- **Demotion automatic, promotion earned.** Demotion shall occur automatically on the thresholds declared in the grant, take effect at once in the enforced copy and require no human step, and an objective not met over a whole window of evaluation shall lower the authority one state, down to advisory at the lowest, by a signed authority record of the admitting AI/ML domain that the enforced copy applies. Promotion shall be decided in the AI/ML domain, shall require the gate and, for experimental agents, sustained conformant evaluation, and shall raise the authority one state for each whole window that meets the criteria declared in the grant. Every transition shall be emitted as a lifecycle event, recorded in the authority records and reported in assurance.

**Isolation**

- **Isolation of each instance.** The unit of isolation shall be the agent instance, identified by its descriptor, its assigned domain and its own identity, each holding separate state, history, correlation, evaluation windows and lifecycle, with generation fencing for each instance.

**Evaluation**

- **Evaluation on the platform's own evidence.** Evaluation shall judge each agent only on the platform's own evidence — its outcomes by kind, the lifecycle and conformance events of its runtimes, the statistics of the verdicts on its submissions, the samples of its objectives' KPIs and, for a global agent, the DMOs' reports on its delegations — for every active or suspended instance in each period, and for one instance on demand when an operator or an authorized management function requests it. The status of each objective shall be decided by the worst sample among the objects of the agent's scope over the objective's window, and shall be unknown where the window is empty of samples, the catalog entry of its KPI leaves its samples undefined or the value of a target bound at instantiation has yet to reach evaluation; an objective at risk or unknown shall leave the authority as it is.

**Assurance**

- **Assurance reaches the requester.** The platform shall report to the requester, without exposing the agent's internals, the objective status, a summary of outcomes including the counts of unverified and unresolved actions, changes of authority state, events of unachievable objectives, and the rates of unresolved conflicts and deferrals. Evaluation shall assemble each report in the AI/ML domain and derive its state of assurance from the items reported, and the report shall be published on the agent's topic.
- **Evaluation recommends, the orchestrator acts.** The evaluation path shall provide evidence, a state of assurance and a recommendation, and leave changes to infrastructure and network to the orchestrators: the owning DMO shall apply the authorized lifecycle operation to a local agent, and the owning AI/ML domain to a global agent after reporting it to the IDMO.

**Change and end**

- **Termination leaves no silent state.** Termination shall retire the generation, close the agent's topics, bindings and subscriptions and release the identity; transactions unresolved at termination shall be reported as unresolved, and every action of a terminating agent shall remain mediated.
- **Replacement runs in parallel with the incumbent.** A change of objective, scope or service tree shall be made by a new agent instantiated from a new descriptor, and the incumbent shall continue operating while the replacement is admitted, instantiated and gated in parallel.
- **Gated handover with one holder at a time.** Authority over an action space shall have one holder at a time: the incumbents shall retain authority until the replacements have passed the activation gate, intents and delegation requests of a retired generation shall be refused, and where a replacement fails its gate the incumbents shall keep their authority.

## Contribution to the UNITY-6G KPIs {#sec:lc-kpis}

The lifecycle contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** The gate turns declared contracts into verified bindings, which is what lets heterogeneous contributed agents share one platform.
- **A 20% lower performance penalty from conflicts.** The conflict binding is proven before decisions are enabled, the registry's authority state is consulted at the exit of every intent, and a gated handover keeps one holder of authority over each action space.
- **More management tasks resolved locally.** Isolation of each instance prevents state from colliding where several agent instances occupy one domain.
- **Service recovery below 180 s.** Automatic demotion withdraws authority without a human step, and a gated handover keeps the incumbent serving while a replacement is prepared, so recovery costs the cutover.
- **Service availability at 99.99999%.** Admission that rejects on failure keeps incompletely declared agents away from placement, and assurance assembled from platform events surfaces the outcomes that would otherwise present as success.
- **70% shorter deployment of AI-based algorithms.** Entry at the advisory state lets a new AI-based contribution be deployed at once and produce evidence, instead of waiting outside the platform until it has earned authority.
