<!-- fw8 -->
# The Actuator {#sec:act}

The Actuator is the fourth capability of the tuple and the only one whose output leaves the platform. Monitoring observes, analytics infers and decision forms intent, and all three produce records; the Actuator changes the network. Everything the framework asserts about containment is asserted finally here, because an agent contained everywhere else and unconstrained at the last mile would be uncontained.

Two positions govern the whole chapter. The first is that actuation is a role, performed by every agent at the same level of trust: the Actuator executes for normative and extension agents alike, through the same controller path, and containment lives in the declared control scope, the bounds of the action space and mediation. A framework that gave experimental agents a separate execution path would be asserting that the path itself carries safety, and would leave the production path unexamined. What makes a common path acceptable is that responsibility for an agent's behavior rests with its contributor, and that this responsibility is evidenced: every actuation transaction records the agent instance that performed it, so each change to the network is attributable to a named contributor and to the descriptor under which it was admitted. The platform bounds what an agent may reach, and the contributor answers for the correctness of the logic inside it.

The second position is that an acknowledgement is a claim, which only verification turns into evidence of change. This is a finding: a controller driver examined in the design of this framework acknowledges configuration keys it does not recognize without effecting any physical change, and accepts monitoring subscriptions without collecting anything. A framework that treated acknowledgement as success would report a healthy service over a network that had done nothing. Verification against physical state is therefore built into the structure of this chapter.

## Role and scope {#sec:act-role}

The Actuator translates intent into enforceable action against domain controllers, verifies the result against state observed independently of the controller's answer, and publishes typed feedback on the execution. It holds no objectives of its own. It executes the intent it receives, as received: choosing between candidate actions, deferring an action it judges unwise and substituting one action for another are the Decision Engine's to do. Where the intent cannot be translated within the agent's registered bounds, the transaction ends as a rejection with a reason code.

Its functions are the translation of intent into action, checks of the state before acting, staging of commands, enforcement of guardrails at the last mile, rate limiting, handling of idempotency, read-back verification, planning of rollback and the publication of feedback. Of these, only translation is, in general, contributed logic. Rate limiting, the counting of retries, the re-validation of bounds and the emission of feedback are held by the platform runtime, for the same reason as elsewhere in the framework: a control enforced by the code it constrains offers no guarantee.

## Controller bindings {#sec:act-binding}

The Actuator reaches the network through the controller of its domain, which in turn drives the devices: for example the SDN controller of a transport domain, which applies configuration and drives the devices; the near-real-time RAN intelligent controller of a radio access domain, over its standard control interface where near-real-time control is required, with the configuration-management interface beside it; the network function orchestrator of a core domain; or, at the level of orchestration, the DMO and the lifecycle operations of the orchestrator.

Every Actuator declares its controller binding and the version of that controller's interface, with a pinned range of compatible versions. A binding whose observed version falls outside that range is a binding fault: actuation is blocked and the fault is raised. The version is checked before every transaction, so a version outside the range blocks the transaction before any command is submitted; where a controller reports no interface version of its own, the release declared for the deployment stands in for it. A best-effort call against an interface whose semantics have shifted is precisely the condition that produces an acknowledgement without an effect, and the framework declines to create deliberately the condition it found occurring by accident.

## Capability declarations {#sec:act-modes}

The Actuator is declared in one of four modes. In full mode the capability performs its own translation and execution across its declared action space. In partial mode it executes a listed subset of that action space, and an action outside the list is rejected before any attempt. In delegated mode the execution is performed by a domain controller or another agent, which is named in the descriptor and which itself satisfies the requirements of this chapter. Without an Actuator the agent does not actuate, and its intents remain recommendations.

Delegation is the case that most often hides an unexamined path. A delegate named in the descriptor is admitted on its own terms, and the requirements of this chapter apply to it as to any Actuator, so that delegation transfers the work and carries every obligation with it. The same holds for a global agent, whose Actuator requests delegations through the IDMO's delegation interface: the changes it seeks are executed by the local agents that act on those delegations, each with an Actuator held to this chapter, and it verifies the outcome of each delegation from the DMOs' reports, read through the IDMO's read link.

## The four outcomes {#sec:act-outcomes}

Every actuation transaction ends in exactly one of four outcomes, and the set replaces the binary of success and failure that most management interfaces present (@fig:actoutcomes).

- **Acknowledged and verified** means that the controller acknowledged the command and an independent read-back confirms that the state of the device matches the intent. It is the only success state in the framework.
- **Acknowledged but unverified** means that the controller acknowledged the command while the read-back was absent, inconclusive or mismatched. It is a failure pending confirmation: it is reported as unverified, it earns no credit toward an objective, and it is not taken as evidence that the network changed.
- **Rejected** means that the controller explicitly refused the command. It is the cleanest of the failure states: nothing was applied, the state of the network is known, and a retry under the declared policy is legitimate.
- **Unresolved** means that the command timed out or the transport was lost. The state of the network is unknown and the command may still be in flight. The transaction is resolved by reading the state back before anything else is attempted, because a blind retry from an unknown state risks applying a change twice.

The asymmetry among the four is deliberate. Two of them leave the state known, one leaves it known but different from the intent, and one leaves it unknown; the behavior the platform permits in each case follows from which of these conditions holds, whatever the number of attempts made.

![Four outcomes of an actuation, established by read-back, and what may follow each](/home/claude/d24v8/figs/act_outcomes.png){#fig:actoutcomes width=15.5}

### Read-back is independent by construction {#sec:act-readback}

Verification reads the state of the network or device through a path independent of the acknowledgement: an observation supplied by the Monitoring System, or a query of the controller's state that reflects the configuration applied. A controller's confirmation that it received a request establishes delivery, and the distinction between delivery and effect is the whole substance of the set of outcomes.

Where a controller cannot expose verifiable state for a given action, the action is declared unverifiable in the action space. Such an action is admitted with its targets listed individually, with a rate at or below the ceiling its catalog entry sets for unverifiable execution, with every execution reported to the DMO as it occurs, and under elevated scrutiny in evaluation. Its outcome is acknowledged but unverified by construction. These restrictions bound where and how often such an action is taken, and leave the authority of the agent taking it unchanged.

## Retry, rollback and idempotency {#sec:act-retry}

Whether a retry is safe depends on whether the command may already have been applied. The number of attempts cannot establish that; only declared idempotency and read-back can. The platform therefore derives the permitted retries from the declarations, and enforces them in the runtime.

After a rejection, a retry is permitted under the declared policy, because the state is known and nothing was applied. After an unresolved outcome, read-back comes first: a retry follows only if the read-back shows that the command did not apply, and otherwise the command is treated as applied and proceeds to verification. After an acknowledged but unverified outcome, a retry is permitted only where the command is declared idempotent, and otherwise the transaction holds and escalates. A command that is not idempotent, whose application is uncertain, is held and escalated under every declared policy.

Rollback is itself an actuation, and performed into an unknown state it compounds damage. Rollback is therefore permitted only from a state that has been read back. Before a change is submitted, the runtime stores the state it read, so that a rollback has a known target; the rollback sends the reverse command and is verified by a read-back of its own, as any other actuation. After an unresolved outcome, rollback waits until read-back establishes the actual state, and where read-back cannot establish it the Actuator holds and escalates. Where a declaration is absent or ambiguous, holding and escalating is the default.

Retry counters, backoff and rate limits are held and applied on the path of actuation, outside the contributed code. An agent that declares three attempts and whose implementation attempts thirty has the fourth and later attempts suppressed, and a conformance fault is recorded against it.

## One transaction at a time, and a silent controller {#sec:act-concurrency}

Two transactions may reach the same target at once. Within one agent instance the runtime runs one transaction at a time for each target: a second intent for the same target waits in the target's queue until the first closes, and then starts with a fresh check of the target's state, so that it acts on the target as the first transaction left it. Transactions on distinct targets run in parallel, up to the concurrency the agent declares. The queue and the table of open transactions are held in the state store with the rest of the runtime's safety state (@sec:state), so the order survives a restart of the runtime. Between agents, the order is settled before either change reaches the target, by the conflict fabric, whose verdict allows one change and defers, modifies or denies the other (Chapter 10).

A controller may stop answering in the middle of a transaction. The actuation timeout then runs out and the outcome is unresolved: the command may still be in flight. The runtime reads the state back first, on a path independent of the controller where the action type declares one, such as an observation of the Monitoring System. Where the read-back shows the command applied, the transaction proceeds to verification; where it shows nothing applied, a retry waits for the controller to return. Where no read-back can establish the state, the runtime holds the target and escalates: retry and rollback wait for a known state, and so do later intents for the same target. The hold reaches beyond the instance: the DMO places a target hold on the object, held by the transaction, and the object is withdrawn from every agent whose scope contains it until the same transaction releases the target (@sec:coexist), since a state that one Actuator cannot establish is unknown to every agent that could act on it. The platform records the condition as a fault of the controller binding, apart from the agent's logic, so that the agent's record stays clean of an infrastructure failure, and the originating Decision Engine receives the outcome as unresolved, which earns no credit. When the controller answers again, its interface version is checked against the pinned range before any command is sent (@sec:act-binding), and a read-back through it resolves the held transaction.

## Last-mile guardrails {#sec:act-lastmile}

Immediately before submission, the Actuator validates every command again against the agent's registered action space and control scope, including commands that arrive from a modified verdict of the conflict fabric, and checks the token of the verdict against the live grant in the enforced copy (Chapter 10). The last mile is the final point of enforcement, and it relies on no upstream role, the fabric included. A command outside the bounds is refused with an explicit reason for rejection and raises a conformance fault.

This is the third place where the same envelope is checked, after admission and after mediation, and the repetition is intentional. Each check has a different failure mode available to it, and the last is the only one placed after every transformation the intent has undergone.

## Declared failure behavior {#sec:act-failure}

How persistent an Actuator is in the face of failure is declared, because the right persistence differs between a rapid radio adjustment and a transport reconfiguration. What stays the same is the set of invariants within which the declaration operates: every retry from an unknown state follows a read-back, every rollback starts from a known state, a command that is not idempotent is retried automatically only when its application is known, and an unverified outcome is reported as unverified. The policy varies; the invariants hold.

The failure policy of an Actuator declares the idempotency of each action type, which determines which modes of retry are legal at all; the retry policy, with its largest number of attempts, its window and its backoff, and its precondition, which is a read-back or, for an idempotent command only, a direct retry; the behavior after an unresolved outcome, which is to read back and decide, or to hold and escalate; the behavior after an unverified outcome, which is to retry with read-back, to hold and escalate, or to roll back subject to the precondition of read-back; the behavior on terminal failure, which is to hold or to roll back, naming the target of escalation; and the rate limits per target, held and applied on the path of actuation.

An aggressive agent declares more attempts and a tighter backoff; a cautious one declares single attempts, each gated by a read-back. Both conform. Neither can declare its way past an invariant, because the runtime enforces the invariants independently of the policy.

## Execution feedback {#sec:act-feedback}

Every actuation outcome is published as typed feedback carrying the correlation with the intent, the outcome, the configuration applied where it is known, a reference to the read-back evidence, the timing and a reason code. The read-back evidence is itself an observation, and it stays on the Data Continuum; the feedback refers to it.

Feedback is emitted by the actuation runtime when the transaction ends, as part of the platform's duty. A transaction that ends without published feedback is itself a conformance fault, and the platform detects it because the correlation of the intent remains open beyond the declared actuation timeout. Silence is therefore a detectable state, which matters because the failure this chapter exists to close is precisely one that looks like nothing happening.

Routing is dual, and is set up by the DMO independently of the agent. Feedback reaches the originating Decision Engine over the loop's binding, where it is evidence for re-decision within the budget of Chapter 6, and the outcome is published on the Data Continuum, where the path of lifecycle and evaluation consumes it as data: the DMO, and the AI/ML domain that holds the agent's record, where it feeds evaluation and the reporting of assurance; for a global agent that path runs within its owning AI/ML domain. A route to the Decision Engine alone would leave the requester blind to repeated unverified actuation, the exact condition under which an agent appears healthy while achieving nothing physically. The management bus carries only what may follow, on the agent's own topic: control events, such as a lowered authority or a suspension, and the reports of the agent's assurance (@sec:lc-assurance).

## The action contract {#sec:act-contract}

The action contract of an Actuator declares its controller binding, with the controller's interface and its version and the pinned range of compatible versions; the action space, expressed over managed objects and their attributes with their permitted ranges; for each action type, its verification method — observation by the Monitoring System, a query of the controller's state, or unverifiable — and its idempotency; the control scope within which the capability may act, checked again at the last mile; the staging sequence and preconditions of actions applied in steps; and the ceiling on actions per window and target, at or below what the catalog entry permits for the action type. An action type whose verification method is unverifiable carries the restrictions of @sec:act-readback.

## The execution envelope {#sec:act-envelope}

Every transaction, when it ends, publishes an execution envelope: the identity of the transaction, the correlation with the intent actuated and the instance that performed it; the action type and the managed objects acted upon; the outcome; the configuration as applied, absent where the outcome is unresolved; references to the read-back evidence; the verification method; the position of the attempt within the declared retry budget; the reason code; and the times at which the command was submitted and the transaction reached its outcome.

The outcome is written by the actuation runtime alone, on the same principle that governs the verdict in the intent's envelope: the party whose conformance is assessed does not write the assessment. The read-back evidence carries references to the observations that established the verified state, so that every claim of verification is traceable to the measurements that support it.

## Requirements {#sec:act-reqs}

**Role and pinned controller**

- **Actuation as a role.** The Actuator shall execute for normative and extension agents through the same controller path, and containment shall be established by the declared control scope, the bounds of the action space and conflict mediation.
- **Controller binding and version pinning.** The Actuator shall declare its controller binding and the controller's interface version, with a pinned range of compatible versions. An observed version outside that range shall be a binding fault that blocks actuation; the version shall be checked before every transaction and again when a controller that stopped answering returns, and where a controller reports no version of its own, the release declared for the deployment shall stand in for it.

**Read-back**

- **Acknowledgement verified before success.** Every transaction shall end in exactly one of the four outcomes; only acknowledged and verified shall be reported as success, and an unverified outcome shall earn no credit toward an objective.
- **Independent read-back and declared unverifiability.** Verification shall read state through a path independent of the controller's acknowledgement. An action type whose state a controller cannot expose shall be declared unverifiable and admitted only with targets listed individually, the catalog's rate ceiling for unverifiable execution, reporting of every execution to the DMO and elevated scrutiny in evaluation, and its outcome shall be acknowledged but unverified.

**Retry and rollback**

- **Retry derived from idempotency and read-back.** The platform shall permit a retry after a rejection under the declared policy; shall require a read-back before a retry after an unresolved outcome, retrying only where the read-back shows the command did not apply; shall permit a retry after an unverified outcome only for an idempotent action type; and shall hold and escalate a command that is not idempotent whose application is uncertain. Where the controller stops answering, the runtime shall hold the target until a read-back establishes its state, the object shall be held for every agent whose scope contains it until the same transaction releases it, and the condition shall be recorded as a fault of the controller binding.
- **Rollback only from a known state.** Rollback shall start only from a state established by read-back; after an unresolved outcome it shall wait until read-back resolves the actual state, and where read-back cannot resolve it the Actuator shall hold and escalate. Holding and escalating shall be the default where the declaration is absent or ambiguous.

**Last mile and counters**

- **Last-mile re-validation.** Immediately before submission the Actuator shall validate every command again against the agent's registered action space and control scope, including commands from a modified verdict; a command outside them shall be refused with an explicit reason and shall raise a conformance fault.
- **Counters and rate limits held by the runtime.** Retry counters, backoff and rate limits shall be held and applied on the path of actuation; attempts beyond a declared limit shall be suppressed and a conformance fault recorded.

**Feedback**

- **Typed feedback at the end of every transaction.** Every transaction shall publish typed feedback carrying the correlation with the intent, the outcome, the configuration applied where known, the read-back evidence, the timing and a reason code, emitted by the actuation runtime.
- **Unclosed transactions are conformance faults.** A transaction that ends without published feedback shall be a conformance fault, detected by the platform from a correlation that remains open beyond the declared actuation timeout.
- **Feedback to the Decision Engine and to evaluation.** Feedback shall reach the originating Decision Engine over the loop's binding, and the outcome shall be published on the Data Continuum for the path of lifecycle and evaluation from the DMO to the AI/ML domain that holds the agent's record, or within the owning AI/ML domain for a global agent; both routes shall be set up by the DMO.

**Delegation**

- **Delegated actuation carries the same obligations.** A delegate shall be named in the descriptor and shall itself satisfy the requirements of this chapter; delegation shall transfer the execution together with every obligation.

## Contribution to the UNITY-6G KPIs {#sec:act-kpis}

The Actuator contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** It supplies the Actuator of the tuple, executing for normative and extension agents through one controller path.
- **Real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms.** Re-validation at the last mile and rate limiting held by the runtime sit on the path of reconfiguration below 10 ms, with the same contract of verification and feedback in both domains.
- **A 20% lower performance penalty from conflicts.** Commands from a modified verdict are validated again before submission.
- **Service recovery below 180 s.** Typed feedback at the end of every transaction, with unclosed correlations detected as faults, keeps recovery within its budget without waiting on silence.
- **Service availability and continuity at 99.99999%.** Verification against independently observed state makes an outcome evidence, and the rules of retry and rollback prevent double application and rollback into an unknown state, the two failures that turn an incident into an outage; unverifiable actions are declared and bounded, so proactive management is credited only with effects it demonstrated.
- **70% shorter deployment of AI-based algorithms.** Extension agents actuate through the same path at declared bounds, requiring no bespoke integration of execution.
