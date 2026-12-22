<!-- fw8 -->
# The Decision Engine {#sec:de}

The Decision Engine is the capability through which an agent decides what shall change. It consumes insight, objectives, policy and current state, and emits intent: a desired outcome, with the scope over which it applies, the constraints under which it holds and the window through which it remains valid. It is the capability that carries authority, and it is therefore the capability the framework constrains most tightly.

Two boundaries define it. The first is that the Decision Engine emits intent and the Actuator produces commands. Translating intent into device-specific configuration belongs to the Actuator, whose guardrails surround that translation; a Decision Engine emitting controller-native payloads would absorb the Actuator's work into a capability that implements none of its guardrails. An intent contract whose schema carries controller-native command fields is therefore rejected at admission.

The second boundary is the one on which the framework's safety rests, and it holds without exception: a Decision Engine's decisions are approved outside it. Every intent affecting a shared or contended resource is mediated by the conflict fabric before it can reach an Actuator, and coordination takes place outside the decision. This is what makes cooperation across domains safe without any global reasoning entity, and it holds for every Decision Engine, experimental ones included.

## Topology {#sec:de-topology}

Decisions on the resources of a domain are taken in that domain, by the Decision Engines of its agents, each within its own authority envelope and within the delegation its domain received. An agent that spans domains is a federation of closed loops, one per domain, and its global part decides how responsibility is divided between the domains, on the non-real-time timescale; its decisions reach the domains as delegations issued by the IDMO. No global Decision Engine acts at runtime on the resources of the domains.

Coherence across domains comes from two mechanisms. When a global agent is instantiated, its end-to-end objective is resolved once by the IDMO into one delegation per domain, which establishes what each domain is to achieve. At runtime the conflict fabric arbitrates between decisions that contend, whether over a shared control parameter or between objectives that pull against each other. The first mechanism aligns objectives before anything runs; the second resolves contention while things run.

Decisions may be exchanged between domain agents. Such an exchange is a proposal: a decision received from a peer binds nothing, confers no authority over the receiving agent, and leaves the receiving agent answerable for whatever it applies within its own scope. Where a binding decision across domains is required, it is taken by the global agent concerned and reaches the domains through the IDMO. Authority descends from the level that holds it.

## Capability declarations {#sec:de-modes}

In full mode the Decision Engine decides within its declared action space. In partial mode it is restricted to advisory or bounded decisions, and the restriction on its decision space is listed; a partial declaration without its list is rejected at admission. In delegated mode the decision is taken by another agent or service, which is named. Without a Decision Engine the agent holds no decision capability and is an observation agent, an analytics agent or an actuation service.

The tier at which the Decision Engine is deployed follows the decision latency the loop requires, bounded by the effective latency class computed at admission. A Decision Engine of the radio access network commonly runs as an application of the near-real-time RAN intelligent controller, which shapes how conflict mediation is realized; a Decision Engine of the transport domain runs regionally or centrally, against the transport controller.

## The egress gate {#sec:de-gate}

### Mediation as a property of the runtime {#sec:de-mediation}

The Decision Engine runtime submits each intent to the conflict fabric through the fabric's own interface, which returns one of four verdicts: allow, modify, defer or deny, and hands the mediated intent to the Actuator over the loop's binding. The fabric's interface is bound at activation and is a precondition of the agent being granted the emission of decisions at all; an agent whose conflict binding is unresolved is granted no emission. While the agent runs, the loss of that binding stops at once in the runtime every decision apart from the intents within an action envelope valid at the loss: the loss is reported as a fault of the binding, the authority state is left as it is, and decisions resume as soon as mediation returns (@sec:running). The intents within such an envelope hold their verdict already, given in advance, and they continue until the envelope's expiry (@sec:advance).

Many intents require no arbitration. Where the parameters an intent touches lie in an action space held exclusively by one agent, and no KPI they affect is registered as another agent's objective, there is no contention to resolve, and the fabric returns allow without an arbitration cycle. Exclusive control of a parameter is, however, only half of the condition: two agents acting on distinct parameters conflict in their intents when the KPIs those parameters move are objectives the agents pursue against each other. The platform makes this determination from the action spaces and objectives declared in the intent contracts of the admitted agents, and the emitting agent has no say in it; an agent permitted to judge its own decision uncontested would hold self-approval under another name. Exclusivity is therefore a property the platform computes. Where it holds, the step of mediation is structurally absent, which is what keeps the fast path viable for the tightest latency classes. The Decision Engine checks its candidates against the screening basis that the fabric maintains, and the check approves nothing: a verdict comes only from a submission, and while the runtime holds no current screening basis, every intent is submitted (@sec:cg-screening).

The Decision Engine's work is the same either way. It forms intents, accumulates them against its objectives and hands them to actuation whether or not an arbitration cycle intervened; mediation governs egress, and the formation of decisions remains the agent's.

This turns approval outside the agent from a rule into a property. A rule can be disregarded by an agent that does not implement it; a path to the Actuator that runs only through a verdict cannot. Mediation is a property of the platform's runtime at egress, a step no agent is trusted to perform, and no misconfiguration, experimental status or choice of implementation by a contributor can bypass it.

The contract is identical across domains; only its realization differs. Where a Decision Engine runs as an application on the near-real-time RAN intelligent controller, the control actions it emits are observed natively by the conflict management function of that controller. Where a domain has no such controller, as in transport, mediation is an explicit synchronous call to the conflict management function local to the DMO, made before egress. The descriptor expresses the choice through the conflict-resolution policy defined for the framework — priority, arbitration, negotiation or hierarchical, with its priority rules — and requires no additional field.

### The gates around every decision {#sec:de-gates}

The runtime surrounds the decision logic with gates that apply in a fixed order (@fig:degate): the evidence is evaluated before the logic runs; each proposal is checked against its contract and against the stability controls after the logic runs; and the intent is then mediated. The sections that follow describe each gate.

![The gates around every decision: evidence before the logic, contract and stability after it, then mediation, with a modified intent checked again against the agent's own bounds](/home/claude/d24v8/figs/de_gate.png){#fig:degate width=15.5}

### Bounded modification {#sec:de-modify}

Where the fabric returns modify, the modified intent is checked again against the agent's own declared action space and constraints before it proceeds. A modification falling outside those bounds is treated as a denial, and the agent's declared behavior for an unresolved conflict executes.

Without this check, arbitration would become a route around the bounds an agent was admitted under: the fabric could hand an agent an intent beyond what it was permitted to form, and the agent would apply it on the fabric's authority. The check keeps the agent's admitted envelope binding on everything the agent emits, whatever the source of a modification.

### Stability controls {#sec:de-stability}

Declared stability controls — the cooldown between changes, hysteresis, the largest rate of change and changes applied in stages — are enforced by the platform at the egress gate and again on the path of actuation. A publisher that declares a thirty-second cooldown while its logic emits every second has its excess intents suppressed at egress, and a conformance fault is recorded against the agent.

The general principle is the one the framework applies throughout: a declared bound is a guarantee where someone other than the declaring party enforces it. A cooldown an agent enforces on itself describes the agent's intentions; a cooldown enforced by the platform is a property of the system.

## Evidence gating {#sec:de-evidence}

The Decision Engine runtime evaluates the input quality of the insight it consumed before the decision logic runs. Where the degraded-input flag is set, or coverage falls below the minimum the agent declared, the declared behavior for degraded evidence executes, and the contributed decision logic is not invoked for that cycle.

The ordering is the substance of the rule. Were the evaluation of input quality left inside contributed logic, a publisher could ignore the field, and the chain that begins with coverage computed at the Monitoring System would end one step short of the capability that acts. Gating before the logic runs makes the check unskippable and completes the propagation of evidence quality across the whole loop: the Monitoring System computes coverage against a resolved scope, the Analytics Engine derives input quality from the envelopes consumed, and the Decision Engine acts on it structurally, whatever the model's cooperation.

## The current state of the targets {#sec:de-state}

The Decision Engine reads the current state of its targets — their metrics, and the current value of each control parameter whose catalog entry reads it back by observation — through the Monitoring System of its own agent, by a read like the one through which the Actuator verifies its actions (@sec:ms-position). The Monitoring System answers at once with the latest reading it holds, and the read stays unpublished: what the Decision Engine decided on reaches the Data Continuum as the rationale of its intents and their events. Where the agent has no Monitoring System of its own, the hosting domain supplies the state, and a Decision Engine with neither source is refused at realization.

A target without a reading is unknown, and a read that is refused or left unanswered leaves every target unknown. A constraint or a stability control that needs an unknown state fails, so a proposal proceeds only where the state it depends on was observed.

## Decision rationale {#sec:de-rationale}

Every emitted intent carries a structured rationale: the identities of the insights consumed, the constraints applied, the objectives targeted and a reason code. Free text alone does not qualify, and an intent without a rationale is rejected at the boundary of publication.

The framework requires traceable provenance of every agent, and interpretability of the agents holding the highest authority. Provenance is achievable universally: every agent can supply the inputs it consumed, the constraints it applied and a reason code, because those are properties of the context of the decision, independent of the model's internals. Interpretability is achievable only for some techniques, and requiring it of every agent would exclude most contributed algorithms, and with them most of the work the platform exists to host.

The descriptor therefore carries interpretability as a declared property of the decision logic: whether the agent can produce, for an individual decision, an account of which inputs determined the outcome and in what direction. An agent that declares it supplies that account alongside the rationale on request. An agent that does not declare it remains admissible at a ceiling of the closed loop with reduced authority, under guarded automatic execution, where an external guard stands between its intent and the network. Authority over the network comes together with an account of why each decision was taken, and each property on its own is admissible at the authority that matches it.

Rationale makes three things possible: audit after the fact, arbitration between agents whose intents contend, and the assurance record on which an agent's continued authority rests.

## Actuation feedback and the budget of re-decisions {#sec:de-redecide}

The Actuator publishes typed outcomes — acknowledged and verified, acknowledged but unverified, rejected, or unresolved — and the Decision Engine consumes them as evidence. An intent that was rejected or could not be verified is information about the network that the agent did not have when it decided, and deciding again on that basis is legitimate: the decision that was taken has proved unavailable, and the agent reassesses.

Re-decision is bounded. The failure policy declares the largest number of re-decisions per objective in a window, and the counter is held by the platform runtime. On exhaustion the agent stops deciding for that objective and raises a lifecycle event to its DMO recording that the objective is unachievable.

This closes the oscillation in which an agent decides, fails and decides again indefinitely, while permitting the re-evaluation that a changed network legitimately requires. An objective that cannot be achieved becomes a matter for the management layer, and the loop ends.

## Declared failure behavior {#sec:de-failure}

The failure policy of the Decision Engine declares five responses:

- **to low confidence**: a declared safe intent, no action, or a request for arbitration, together with the confidence threshold that triggers the response;
- **to degraded evidence**, declared independently of the confidence threshold, since the two express different things and a model confident on degraded evidence is exactly the case the framework guards against;
- **to an unresolved conflict**, when arbitration times out: deferral, a safe intent, or abandonment;
- **to failed actuation**, including the largest number of re-decisions per objective in a window;
- **to unavailable insight**: no action or a safe intent.

One invariant governs all five: where a declared failure behavior is ambiguous or absent at runtime, the Decision Engine emits no intent. Silence is the safe default, and no action is always a permitted outcome: an agent that cannot establish what it ought to do does nothing, and the framework treats that inaction as a valid result.

## Experimental Decision Engines {#sec:de-extension}

A Decision Engine whose logic the normative structure cannot yet describe — a reinforcement learner that keeps learning, for instance — is admitted as an extension: it enters at the advisory state and, once promoted, acts at reduced authority, with a narrower control scope, tighter bounds on its action space and a lower priority in arbitration. It uses the same egress path, the same conflict mediation, the same enforcement of stability and the same requirements of rationale as any other agent.

The freedom applies to the algorithm, and the guardrails are those of every agent. The extension path exists so that an unsupported algorithm can be tried on the platform, and it offers no weaker safety: containment that varied with conformance would make the extension path the cheapest route past the constraints. Sustained conformant operation under evaluation is the route to promotion into the normative structure and to full authority, so the extension path leads into the standard.

## The intent contract {#sec:de-contract}

An intent contract declares what a Decision Engine emits: the objectives it may pursue; the action space within which its intents fall, expressed over managed objects and their attributes with their permitted ranges; the constraints it holds itself to, as structured conditions; the stability controls it declares, which the platform enforces; the conflict-resolution policy under which it is mediated, with its priority rules; any listed restriction of its decision space; the window through which an emitted intent remains valid; and the schema of the intent's payload.

A contract whose schema carries controller-native command fields — device configuration payloads, names of controller operations, vendor parameter identifiers — is rejected at admission, whatever else it declares. The action space is expressed in terms of managed objects and their attributes, the shared vocabulary of the catalog, because an action space stated in one controller's own vocabulary could be checked against an agent's admitted bounds only by that controller.

## The intent envelope {#sec:de-envelope}

Every intent carries an envelope populated by the Decision Engine runtime, and an intent reaching the egress gate without a complete envelope is rejected there, before mediation. The envelope records what the agent decided, on what evidence, under which constraints, and what the fabric returned: the identity of the intent and of the instance that formed it; the contract under which it is emitted; the objective pursued; the managed objects concerned and the outcome sought; the constraints applied; the validity window; the urgency, which orders the agent's own intents within its registered priority band; any alternative candidates meeting the same objective; the rationale; the input quality of the insight consumed; the verdict; for a modification, the intent as modified, carried alongside the intent as formed, with the result of its check against the agent's own bounds; the position within the budget of re-decisions; and the time the intent was formed.

The verdict is written by the runtime after mediation, so that the record of what was permitted is kept apart from the record of what was requested.

## Requirements {#sec:de-reqs}

The requirements of this section apply to every agent that declares a Decision Engine, in any mode, and to the platform that admits and runs it.

**Intent with its reasons**

- **Intent, with commands left to the Actuator.** The Decision Engine shall emit intent expressed as a desired outcome with scope, constraints and a validity window, over managed objects and their attributes. An intent contract whose schema carries controller-native command fields shall be rejected at admission.
- **Mandatory structured rationale.** Every emitted intent shall carry a rationale naming the insights consumed, the constraints applied, the objectives targeted and a reason code; an intent without one shall be rejected at the boundary of publication. The descriptor shall declare whether the decision logic is interpretable; an agent declaring it shall supply the account of an individual decision on request, and an instance whose descriptor does not declare it shall hold a ceiling no higher than the closed loop with reduced authority.

**Approved outside the agent**

- **Approval outside the agent.** A Decision Engine's decisions shall be approved outside it: every intent affecting a shared or contended resource shall be mediated by the conflict fabric before it can reach an Actuator, for every Decision Engine, extensions included. Contention shall be determined by the platform from the declared action spaces and objectives of the admitted agents, and an intent that touches only an action space held exclusively by one agent shall be allowed without an arbitration cycle.
- **Mediation as a property of egress.** Intent shall leave the Decision Engine only after mediation through the conflict fabric's interface, bound at activation as a precondition of the emission of decisions, and shall reach the Actuator over the loop's binding. Where the binding to mediation is lost while the agent runs, every decision shall stop at once in the runtime, apart from the intents within an action envelope valid at the loss, which shall continue until the envelope's expiry; the loss shall be reported as a fault of the binding, and the authority state shall be left as it is.
- **Bounded modification.** A modified intent shall be checked again against the agent's own declared action space and constraints before egress; a modification outside them shall be treated as a denial and shall trigger the declared behavior for an unresolved conflict.

**Held by the platform**

- **External enforcement of stability controls.** Declared stability controls shall be enforced by the platform at the egress gate and on the path of actuation; intents exceeding a declared control shall be suppressed and a conformance fault recorded.
- **Evidence gating before the decision logic.** The runtime shall evaluate input quality before the contributed decision logic runs, and where the degraded-input flag is set or coverage falls below the declared minimum, the declared behavior for degraded evidence shall execute and the logic shall not be invoked for that cycle.
- **Current state through the agent's own Monitoring System.** The Decision Engine shall read the current state of its targets through its own agent's Monitoring System, which shall answer with the latest reading it holds and leave the read unpublished; where the agent has no Monitoring System of its own, the state shall be supplied by the hosting domain, and a Decision Engine with neither shall be refused. A target without a reading shall be unknown, and a constraint or a stability control that needs an unknown state shall fail.

**Fails safe**

- **Bounded re-decision on actuation feedback.** Outcomes of the Actuator shall be consumed as evidence for re-decision; the failure policy shall declare the largest number of re-decisions per objective in a window, the counter shall be held by the platform runtime, and on exhaustion the Decision Engine shall stop and raise a lifecycle event recording the objective as unachievable.
- **Declared failure behavior, with silence as the default.** The failure policy shall declare the responses to low confidence with its threshold, to degraded evidence independently of that threshold, to an unresolved conflict, to failed actuation with its largest number of re-decisions, and to unavailable insight. Where a declared behavior is ambiguous or absent at runtime, the Decision Engine shall emit no intent, and no action shall always be a permitted outcome.

**Decisions per domain**

- **Decisions per domain.** Decisions on the resources of a domain shall be taken by the Decision Engines of that domain's agents, each within its authority and the delegation its domain received; a global agent's decisions shall reach the domains only as delegations issued by the IDMO. Coherence shall come from the resolution of end-to-end objectives at instantiation and from arbitration by the conflict fabric at runtime.
- **Decisions exchanged between peers bind nothing.** A decision exchanged between domain agents shall be a proposal conferring no authority over the receiving agent, which shall remain answerable for what it applies within its own scope; a binding decision across domains shall be taken by a global agent and issued through the IDMO.

**The same guardrails for all**

- **Identical containment for extension agents.** A Decision Engine admitted as an extension shall enter at the advisory state and, once promoted, act at reduced authority, through a narrower control scope, tighter bounds and a lower priority in arbitration, and shall use the same egress path, mediation, enforcement of stability and rationale as any other agent; sustained conformant operation under evaluation shall be the route to promotion.

## Contribution to the UNITY-6G KPIs {#sec:de-kpis}

The Decision Engine contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** It supplies the Decision Engine of the tuple in each domain, with authority bounded by the platform.
- **Real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms.** The egress gate and the enforcement of stability sit on the fast path, so reconfiguration below 10 ms remains mediated.
- **A 20% lower performance penalty from conflicts.** Every decision reaching actuation is mediated, and modification is bounded by the agent's own admitted envelope.
- **More management tasks resolved locally.** Decisions per domain allow a task to be resolved by local components, without escalation.
- **Service recovery below 180 s.** Bounded re-decision turns an unachievable objective into a lifecycle event within the recovery budget.
- **Service availability and continuity at 99.99999%.** Silence as the default when failure behavior is unclear, and stability controls enforced outside the agent, protect availability against oscillating agents, and degraded evidence is gated before the decision logic runs, so proactive action rests on evidence that supports it.
- **70% shorter deployment of AI-based algorithms.** Extension agents are admitted without bespoke integration and with identical containment, which shortens the deployment of new algorithms.
- **Digital-twin-validated AI algorithms that keep time-sensitive operation intact.** Every intent carries a structured rationale naming the evidence consumed, the constraints applied and a reason code, and decision logic runs only on evidence of its declared quality, so a decision formed by AI can be validated and attributed before it acts.
