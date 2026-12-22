<!-- fw8 -->
# Key performance indicators and value indicators {#sec:kp}

The preceding chapters each state what their subject contributes to the UNITY-6G indicators. This chapter adds what those statements leave open: an account of what the framework costs.

The premise is that the framework does more than host algorithms that meet the UNITY-6G targets. If the platform itself fails on latency, scalability or reliability, the targets are missed however good the contributed algorithms are. The overhead of the platform is therefore a first-class constraint of design, and this chapter states it as one.

Three things follow. The indicators that directly constrain the framework are identified, with what binds about each. Every guardrail specified in the preceding chapters is classified by where its cost falls. And the two places where a guardrail and an indicator are in genuine tension are resolved explicitly, so that no implementer has to discover them.

## The primary commitment {#sec:kp-primary}

UNITY-6G defines the reduction of real-time control-loop timescales below 10 ms as an indicator of its own, and its definition of a control loop is decisive for this framework: the time elapsed across observation and the collection of measurements from the radio access network, decision making by the control function, and enforcement of the control action on the network.

That is exactly the path this framework specifies. The baseline is the range from 10 ms to 1 s of the near-real-time controller in the reference architecture; operation below 10 ms is a target on top of it.

The classification of costs in @sec:kp-classes is therefore more than an internal preference. It is the mechanism by which the commitment is met: inference stays on the path of each decision, and every other guardrail is placed off it.

## The indicators that bind {#sec:kp-bind}

Several indicators constrain this framework directly, and each binds in a different way:

- **Open RAN real-time control loops below 10 ms** — the primary commitment, whose definition of a loop is the path of Monitoring System, Analytics Engine, Decision Engine and Actuator that this framework specifies.
- **Reconfiguration of a domain within 10 ms from the moment a decision is taken** — the binding constraint on the path of actuation. The wording matters: the budget starts when the decision is taken and ends at reconfiguration. The mitigation that UNITY-6G states is that decisions be prepared in advance and triggered ahead of observed failures, staging actions proactively to relieve the time pressure on the path of actuation; @sec:kp-envelope specifies the mechanism.
- **Cross-domain end-to-end latency below 20 ms** — a bound on the whole federated loop.
- **Cross-domain jitter within 2 ms, with fewer than 10% of deadlines missed** — a bound on variance, which platform gates and retries threaten more than they threaten the mean.
- **Reduced reaction time from identification to resolution** — which charges the overhead of the loop directly.
- **A 20% reduction of the performance penalty from conflicts** — owned by the conflict fabric and measured from the counters of verdicts of Chapter 10.
- **Service continuity at 99.99999%** — a bound on the availability of the platform, which means that the fabric, the registry and the gates must stay more available than the services they govern.
- **Digital-twin-validated outputs that keep time-sensitive operation intact in 99% of cases** — which ratifies guarded deployment directly, since it calls for unsafe or low-confidence actions to be rejected or replaced by a baseline.
- **Service creation and termination time, link utilization and operational expenditure** — bounded by the cost of lifecycle and admission.
- **Energy efficiency, the power of radio links and the cost of energy** — relevant because the platform's compute is part of the energy budget, and a guardrail that runs in every cycle spends energy in every cycle.

## Where the KPIs are measured {#sec:kp-measure}

The framework is also where the KPIs of UNITY-6G are measured. Each of its parts records the figures behind a KPI, on the platform's own evidence and in the course of its own work, so that the KPIs are measured from the same records by which the platform governs its agents. The KPIs and their targets are those of UNITY-6G; the method of recording is the framework's.

- **The runtimes' loop records.** The capability runtimes record every cycle of the loop, with its loop time, any deadline it missed and the latency of each binding on its path, and these records give the loop KPIs: Open RAN real-time control loops below 10 ms, cross-domain end-to-end latency below 20 ms, and cross-domain jitter within 2 ms, with fewer than 10% of deadlines missed.
- **The read-back of every action.** The Actuator confirms by read-back that each change took effect, and the outcomes it establishes give service recovery below 180 s, timed from the detection of a failure to the restoration of the service, and service continuity at 99.99999%. Continuity keeps the bound on the platform's availability (@sec:kp-bind) as its condition, by which the fabric, the registry and the gates stay more available than the services they govern, and takes the outcomes of read-back as its measurement.
- **The fabric's verdict records.** The fabric records every verdict with its reason and its time (@sec:cg-evidence), and these records give the 20% lower performance penalty from conflicts, measured against a baseline of first come, first served in the digital twin, where the same conflicts can be played out both ways.
- **The records of publication and authority.** The catalog records when a capability is published and the registry when its agent is first given authority, and the time between the two gives the 70% shorter deployment of AI-based algorithms.

The KPI on reconfiguration within 10 ms from the moment a decision is taken is measured as reconfiguration time, which runs from that moment, the formation of the intent, to the enforcement of the change that verification confirmed, timed by the application time reported in the read-back evidence or, where the managed object reports none, by the controller's acknowledgement of the change (@sec:looptime).

## Guardrail cost classes {#sec:kp-classes}

Every guardrail in this framework is classified by where its cost falls (@tbl:costclasses). The classification is normative: an implementation that moves a guardrail into a more expensive class recomputes the effective latency of the affected agents first.

- **Class A** is paid at admission only, with no cost per cycle: the checks of schema, compatibility, integrity and attestation; scope nesting and the coverage of delegations; listed partial capabilities; the prohibitions on the shape of contracts; validity conditions that machines can evaluate; typed failure policy; the registration of conflict policy and priority; the bounding of the action space; and the registration of control parameters with the fabric. These are the bulk of the framework's checking, deliberately placed here.
- **Class B** is paid for each message, locally and in constant time, at the order of a microsecond or less: populating the fields of envelopes, validating types and schemas at the boundary of each binding, stamping provenance, generation fencing, evaluating the gate of degraded evidence, re-validating bounds at the last mile, retry counters and rate limits, and emitting feedback. These are arithmetic and checks of fields over data already at hand, with no network hop and no blocking call. They are charged to the loop budget as a fixed local overhead and are kept on every loop, fast ones included, because their cost is not what threatens the latency targets.
- **Class C** is paid for each decision and involves a network hop, at the order of milliseconds. Conflict mediation is its only member: the only guardrail placing a remote synchronous call in the path of decisions, and therefore the only one subject to the envelope tiering of @sec:kp-envelope.
- **Class D** is paid for each actuation and involves the southbound path, at a variable cost: read-back verification and rollback, subject to the verification tiering of @sec:kp-verification.

Table: Guardrail cost classes {#tbl:costclasses widths=1,3,3,2}
| Class | Where the cost falls | Members | Cost per cycle |
|---|---|---|---|
| A | Admission only | Integrity and compatibility; scope nesting; clean contracts; validity conditions; failure policy; conflict registration; bounded action space | None |
| B | Each message, locally, in constant time | Envelope fields; schema checks; provenance; generation fencing; evidence gate; last-mile check; counters and rate limits; feedback | A microsecond or less; kept on every loop |
| C | Each decision, with a network hop | Conflict mediation | Milliseconds; reduced by envelopes |
| D | Each actuation, on the southbound path | Read-back verification; rollback | Variable; reduced by deferred verification |

The distinction prevents two opposite errors: weakening cheap local checks for an imagined gain in performance, and assuming that expensive remote checks are as free as local ones. It also tells an implementer precisely where optimization is worth the effort. The classes map onto the terms of the effective loop latency (@sec:assign): Class B is the term of platform overhead, Class C the term of mediation, zero for an action type covered by an envelope or a policy, and Class D the term of verification, zero where verification is deferred. Class A contributes nothing to that sum, which is why it carries the bulk of the checking.

An agent whose declared budget cannot absorb its own guardrails is rejected, or assigned a lower effective class, as its class policy declares (@sec:assign); every admitted agent carries all of its guardrails. A safety mechanism whose cost goes unbudgeted makes the system late, and lateness is itself a failure against these indicators.

## Envelope tiering resolves the tension of mediation {#sec:kp-envelope}

Synchronous mediation that fails closed is in direct tension with a budget for actuation below 10 ms. The resolution separates the authorizing decision from the executing action, and it keeps every invariant.

For hard real-time loops the fabric issues a verdict over an action envelope — a bounded region of the action space with a validity window and a rate limit — in place of a verdict on each individual command. The Decision Engine then actuates within that pre-authorized envelope at line rate, with no hop of mediation for each command. Actuation outside the envelope, or after its validity window expires, requires a fresh synchronous verdict.

The envelope is itself a verdict. Authority still originates with the fabric, so approval outside the agent holds exactly as stated: an agent acts only inside authority already granted to it.

This is the mitigation UNITY-6G states for the target of reconfiguration, and it is how policy guidance already works in the reference radio architecture, where a non-real-time controller issues bounding policy on a slow loop and a near-real-time controller acts quickly within it. Envelope grants, their bounds and their expiry are held in the registry, and re-validation at the last mile checks each command against the live envelope, which is the one in the enforced copy held beside the loop: that copy receives its grants from the authority records and applies any tightening at once. This is the action envelope of @sec:advance; the distributed policy of the same section gives the same shape where the permitted region cannot be listed in advance.

Mediation of each command on a 10 ms budget would either miss the target or be bypassed in practice, and the second outcome would be worse than the first. Tiering preserves the invariant at the timescale where it is enforceable, and the indicator at the timescale where it matters.

## Verification tiering protects the jitter bound {#sec:kp-verification}

Mandatory read-back is kept from serializing inside a loop bound by jitter.

For each action type, the action space declares whether verification takes place within the transaction or is deferred and, where deferred, the deadline within which it completes (@sec:actionspace). Within the transaction, the transaction stays open until the change is confirmed, which suits slow loops. Deferred, the command proceeds and verification completes within the declared deadline, which is what a hard real-time loop requires. The action reports acknowledged but unverified until confirmed, and a missed deadline is a conformance fault that feeds re-decision by the Decision Engine and assurance.

This follows the same pattern as the action envelope. The rule governing verification is granted in advance, with the admitted descriptor, and held by the Actuator's runtime, which enforces the deadline locally without a round trip. What distinguishes the tiers is whether confirmation is part of the transaction or bound to it by a deadline granted in advance.

The invariant is preserved: an acknowledgement remains a claim until verification confirms it. Tiering changes when the system learns, and the system checks in every case.

Blocking a 10 ms loop on a round trip of read-back would breach the target of reconfiguration and inflate jitter against the bound on variance. Deferring the check costs a bounded window of uncertainty, which is declared, counted and visible in assurance — an honest, measured exposure in place of a hidden one, which is the trade this framework makes repeatedly.

## Scalability is bounded by design {#sec:kp-scalability}

Seven nines of continuity and a bound on cross-domain latency together make the platform's components potential single points of failure and potential bottlenecks. Four properties bound this by design:

- **Mediation per domain.** Mediation is organized by domain, which keeps conflict resolution horizontally scalable as domains multiply.
- **Linear growth of messaging.** Topics per service and per agent scale with services and agents, and because agents exchange through the platform without subscribing to one another, the load of messages grows linearly.
- **Authority checks served locally.** Reads of the registry at the exit of intents are served from a replica that follows every version of the enforced copy under a lease (@sec:registryentry), so authority checks proceed without serializing on a central store and always act on the current grant.
- **Admission paid once.** The cost of admission is paid once, at instantiation, and stays out of each cycle.

That last property is the reason so many closures in this framework were placed at admission. It is what protects service creation time from the overhead of guardrails, and it is stated here so that future contributors keep checks out of the hot path, aware of what moving them would break.

## Degradation cheaper than failure {#sec:kp-degradation}

Behavior that fails closed protects correctness, but applied bluntly it could threaten continuity: suspending every agent on a hiccup of the fabric would itself breach the target of continuity.

Loss of the binding to mediation therefore stops at once, in the runtime, the emission of every decision apart from the intents within an action envelope, and keeps the service running: existing configuration persists and the data plane keeps carrying traffic. The runtime reports the cause, the loss of mediation also as a binding fault, and the agent's authority state is left as it is: the agent stays instantiated, with its monitoring and analytics continuing, and its decisions resume as soon as the binding returns, with nothing to restore and without instantiating it again, which would cost both service creation time and recovery time. An action envelope granted before the loss is a verdict given in advance and remains valid until its declared expiry despite the fabric's unavailability (@sec:advance), so an agent holding one continues to act within it until that expiry. A brief outage of the fabric therefore leaves a hard real-time loop running within its envelope, and leaves the agent's authority, its instance and the running service as they were. The loss of a runtime's state store or of its copy of the agent's authority stops every decision, since the stability controls and the check of authority need them, and leaves the authority state as it is in the same way.

Failing closed means that the agent stops deciding while the network keeps carrying traffic. Conflating the two would turn a fault of the control plane into an outage of the service, trading a guarantee of correctness for a breach of continuity, which is a bad trade in every operational circumstance this framework anticipates.

## Value indicators are addressed structurally {#sec:kp-values}

UNITY-6G names safety, security, trustworthiness, inclusiveness and sustainability as value indicators. Each is discharged by mechanisms already specified:

- **Trustworthiness** is evidence computed by the platform, mandatory provenance, verified outcomes of actuation, authority held in the registry and tamper-evident records of conflicts: a set of artifacts that can be checked.
- **Safety** is bounded action spaces, re-validation at the last mile, approval outside the agent, and guarded deployment that matches the rule of rejecting unsafe actions or replacing them by a baseline, which discharges the indicator on digital-twin-validated outputs directly.
- **Sustainability** is the overhead of the platform counted against the energy indicators, which is the reason for placing checks at admission instead of repeating them in each cycle.
- **Security** is the scoping of trust domains and pseudonymization at egress, with signed descriptors and attestation of artifacts at admission.
- **Inclusiveness** is the premise of the platform itself: any contributor may supply an agent through the same declared interface, including through the hardened extension route, without privileged access, so that participation by many vendors is an outcome as well as an architecture.

### Two value indicators justify the hardest machinery {#sec:kp-hardest}

Two of the value indicators UNITY-6G defines for its use cases bear directly on why this framework's most expensive mechanisms earn their cost, and UNITY-6G states them as outcomes of human value.

In the disaster use case, a named value indicator is the reduction of miscoordination and of threat to human life caused by outages of service, explicitly including outages caused by conflicting processes of resource management, with citizens as the stakeholder. That is the conflict fabric's reason to exist, expressed as a value of safety.

In the time-sensitive industrial use case, the named indicators are fewer accidents at work due to failures of communication, and less energy per unit of process.

So when a contributor asks why verified actuation, decision making that fails closed and conflict mediation justify their cost, the answer is in the value indicators of UNITY-6G: outages from conflicting management processes, and accidents from failures of communication, are the harms these guardrails exist to prevent.

## Assurance speaks the vocabulary of service levels {#sec:kp-assurance}

UNITY-6G frames service-level agreements as balancing deterministic, stochastic, tail and average guarantees, and the assurance this framework returns to the requester reports each kind.

A rate of missed deadlines is a tail guarantee and a jitter bound is a guarantee of variance, and both are distinct from mean latency. The four outcomes of actuation and the deferred tier of read-back verification preserve the behavior of the tail, which is what makes the assurance report usable against a deterministic or tail service-level agreement as well as against an average one.

## The framework's contribution, KPI by KPI {#sec:kp-table}

Each part of the framework carries some of the KPIs of UNITY-6G, and most KPIs are carried by several parts at once. @tbl:kpis gathers the contributions by KPI: for each, the parts of the framework that carry it and the mechanism by which they do.

Table: Contribution of the agentic framework to the UNITY-6G KPIs {#tbl:kpis}

| KPI | Carried by | How |
|-----------|----------|---------------------|
| **Four management entities deployable in each heterogeneous domain** | The agent model; the four capabilities; interconnection; lifecycle; integration | One contract per capability, independent of the domain's technology; fixed paths between the roles; the activation gate turns declared contracts into verified bindings; four contribution classes, each held to its own contract |
| **Open RAN real-time control loops below 10 ms, relaxed tenfold over non-terrestrial segments** | Timing rules; Monitoring System; Analytics Engine; cost classes | The effective class is computed from the placement and from measured inference latency; inference stays on the path of each decision and every other guardrail stays off it |
| **Reconfiguration within 10 ms of the decision, in the IEEE 802.11 and cellular domains** | Decision Engine; Actuator; interconnection; conflict fabric; envelope tiering | Envelopes separate the authorizing decision from the executing action; screening and stored approvals keep mediation off the ordinary cycle; flow latencies are bound at activation |
| **Cross-domain latency below 20 ms and jitter within 2 ms** | Common time base; Monitoring System; verification tiering | Latency is measured on one time base and one definition of windows; jitter is computed by the runtime; read-back is deferred off paths bound by jitter |
| **20% lower performance penalty from conflicts** | Conflict fabric; Decision Engine; Actuator; lifecycle; integration | Every decision that reaches actuation is mediated; modifications are bounded and validated again at the last mile; one holder of authority per action space; the counters of verdicts measure the penalty |
| **Ten-fold reduction of communication overhead** | Monitoring System; conflict fabric | Aggregation at the source, so summaries travel in place of raw telemetry; a mediation exchange only where a candidate needs a verdict |
| **More management tasks resolved locally** | Decisions per domain; local analytics; isolation of instances; topics per domain | Evidence, insight and decision stay inside the domain where the work arises; incoherence across domains surfaces as a Type 2 conflict |
| **More tenants on shared infrastructure** | Monitoring System; priority bounded by the registry; trust at admission | Scope tags are pseudonymized across trust boundaries; priority stays meaningful as tenants multiply; trust based on distributed ledgers backs each admission |
| **Service recovery below 180 s** | All four capabilities; lifecycle; failing closed | Health published apart from data; unachievable objectives raised as lifecycle events; unclosed transactions detected; automatic demotion and gated handover; an agent that fails closed or is suspended stays instantiated |
| **Service availability and continuity at 99.99999%** | Every part | Coverage computed against the resolved scope; degraded evidence propagated; silence as the default; verification by read-back; traffic keeps flowing when mediation is lost, and a valid action envelope carries a real-time loop through a brief outage of the fabric; tail and variance reported |
| **70% shorter deployment of AI-based algorithms** | Integration; lifecycle; the four capabilities; interconnection | Selection by capability and interface contract; entry at the advisory state; pinned models; flows declared and wired by the DMO |
| **Service creation and termination time; bus latency and throughput** | Interconnection; cost accounting | The bus carries only service intents and domain control; topics close with what they serve; admission is paid once, at instantiation |
| **Digital-twin-validated AI that keeps time-sensitive operation intact in 99% of cases** | Monitoring System; Analytics Engine; Decision Engine; conflict resolver | Evidence kept apart from inference; provenance and validity on every insight; a rationale on every intent; simulation of candidate actions held by the resolver |

## Requirements {#sec:kp-reqs}

**Cost accounting**

- **A declared cost class for every guardrail.** Every guardrail of this framework shall be classified as Class A, B, C or D by where its cost falls, and an implementation shall recompute the effective latency of every affected agent before moving a guardrail into a more expensive class.
- **Effective latency covers the agent's own guardrails.** The effective loop latency shall include the costs of Classes B, C and D as its terms of platform overhead, mediation and verification. Where the declared loop budget cannot absorb them, admission shall reject the agent or assign a lower effective class as its class policy declares, and every admitted agent shall carry all of its guardrails.

**Tiering**

- **Envelope tiering for hard real-time loops.** For hard real-time loops the fabric may issue a verdict over an action envelope, within which the Decision Engine actuates without a hop of mediation for each command; actuation outside the envelope, or after its expiry, shall require a fresh synchronous verdict, and the last mile shall re-validate against the live envelope in the enforced copy held beside the loop.
- **Verification tiering for loops bound by jitter.** Verification may be deferred for an action type whose action space declares deferred timing and a deadline; the command shall then proceed and verification complete within that deadline, enforced by the Actuator's runtime; the action shall report acknowledged but unverified until confirmed, and a missed deadline shall be a conformance fault. Tiering shall change when verification occurs, and verification shall occur in every case.

**Scale and continuity**

- **Recurring cost stays nearly constant.** Mediation shall be organized by domain; topics per service and per agent shall scale with services and agents, with agents exchanging only through the platform; reads of the registry at the exit of intents shall be served from replicas that follow every version of the enforced copy; and the cost of admission shall be paid once, at instantiation.
- **Failing closed stops decisions and keeps traffic flowing.** Loss of the binding to mediation shall stop at once, in the runtime, the emission of every decision apart from the intents within an action envelope valid at the loss, while existing configuration persists and the data plane continues; the cause shall be reported, the loss of mediation also as a binding fault; the agent's authority state shall stay as it is, so that decisions resume when the binding returns, with nothing to restore, and an action envelope valid at the loss shall remain valid until its declared expiry, the agent holding it continuing to act within it. Where a runtime loses its state store or its copy of the agent's authority, every decision shall stop and the authority state shall stay as it is.

**Assurance**

- **Assurance preserves tail and variance guarantees.** Assurance returned to the requester shall report the rate of missed deadlines and the jitter bound distinctly from mean latency, so that the report is usable against deterministic and tail service-level agreements.

## Contribution to the UNITY-6G KPIs {#sec:kp-kpis}

The accounting of costs in this chapter contributes to the UNITY-6G KPIs as follows.

- **Open RAN real-time control loops below 10 ms.** The classification of costs is the mechanism by which the loop below 10 ms is met: inference on the path of each decision, every other guardrail off it.
- **Real-time reconfiguration within 10 ms.** Envelope tiering separates the authorizing decision from the executing action, so a hard real-time loop actuates at line rate inside authority already granted.
- **Cross-domain jitter within 2 ms.** Verification tiering keeps read-back off the path bound by jitter, deferring when the system learns while keeping the check itself.
- **Service continuity at 99.99999%, and service recovery below 180 s.** Failing closed stops decisions and keeps traffic flowing: agents keep their authority state and stay instantiated, so their decisions resume as soon as mediation returns, with nothing to restore, and a valid action envelope carries a hard real-time loop through a brief outage of the fabric.
- **A 20% lower performance penalty from conflicts.** Mediation organized by domain keeps conflict resolution horizontally scalable as domains multiply.
- **Shorter service creation and termination, and lower latency and higher throughput on the service bus.** The cost of admission is paid once at instantiation, and messaging grows linearly with services and agents.
- **Service availability and reliability at 99.99999%.** Assurance preserves tail and variance guarantees, so claims of availability and reliability can be checked against deterministic and tail service-level agreements.
