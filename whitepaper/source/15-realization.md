# From specification to realization {#sec:real}

The framework is specified at the level of concepts, obligations and their reasons, and it is being realized as a platform that hosts agents on the UNITY-6G architecture. This chapter describes, at the same level, how the realization proceeds and how what it reveals returns to the framework. The formats, interfaces and software choices of the realization belong to its companion implementation specification and stay out of this paper.

## Decisions as the path of change {#sec:real-change}

Three records carry the framework through its realization, each with its own way of changing.

- **The framework specification** states the concepts, the obligations and their reasons. It changes by decision of its owner, on findings raised against it.
- **The implementation specification** states the formats, interfaces, behavior and practice of every component. It is the baseline of the realization: a difference found in the realization is corrected in the realization, and a change to the baseline is a change request with its reason, approved by the owner, recorded and released with the next version at the end of a phase.
- **The decision log** records every decision taken while building, as written and in order, with its source: the owner, a review, the implementation, or a finding that only the real systems revealed. Such a finding may take effect at once, by a recorded decision the owner approves.

Two rules keep the realization faithful to the architecture it builds on. The framework attaches to what others own: the IDMO, the DMOs and their adapters, conflict resolution, the trust architecture, the Data Continuum and the testbeds belong to their implementers, and the framework reaches them through messages, interfaces and modules beside them, sending its needs as recommendations. And where a source is incomplete or silent about a component others own, the realization states its assumption, where the assumption lives and what changes if it does not hold, and states as a requirement what the framework is certain it needs of that component.

## Contracts first {#sec:real-contracts}

Every structure that crosses a boundary is defined first as a machine-readable contract: the descriptor, the envelopes and the four semantic objects, the runtime configuration, the entries of the type catalog and the interfaces of the platform services and of the conflict fabric. Everything that handles a structure follows from its contract, so a change starts in the contract and reaches the rest by derivation. An absent or malformed field is rejected with a diagnostic for a person to correct at its source; the platform supplies no default in its place.

The guardrails are platform code. Each capability of an agent instance runs as two isolated parts: the runtime supplied by the platform, which holds the workload identity, the credentials, the bindings and the connection to the state of the loop, and the contributor's logic, which computes and holds none of them. The logic reaches everything through its runtime, and the runtime passes every message through the five stages of @fig:cycle: ingress, the gate before the logic, the call to the logic under its deadline, the gate after it, and egress. Gates, counters, limits, timers, tokens and southbound submissions therefore live where no contributed logic can reach them, which is what makes the obligations of the framework enforceable whatever technique the logic uses.

Every guarantee of the framework that the realization touches is checked by a test that names the clause it checks, so that the guarantees and their evidence stay traceable to each other.

## Built piece by piece {#sec:real-phases}

The platform is built in phases under one rule: the shared parts come before the parts that use them, and every phase leaves a platform that runs and meets the acceptance criteria of that phase.

1. **Foundations.** The contracts and their derivation, the type catalog of the first domain, the descriptor toolchain, an automatic pipeline and a complete local environment.
2. **One domain, one agent.** The runtime of the four capabilities, the state of the loop and the enforced copy of authority, realization in the domain, and admission, the registry and a first evaluation in one AI/ML domain. Transport comes first, because its controller offers a read-back of the state it changes, so one tuple can close its loop and verify its own actions from the start.
3. **Conflicts and a second domain.** Mediation with screening, envelopes and distributed policies, the conflict-resolution work behind the fabric's interface, and the RAN domain beside transport.
4. **Across domains.** Global agents with their owning AI/ML domain, the delegations of the IDMO, a second AI/ML domain with read-only mirrors of the registry, the operation and return of an unreachable domain, and handover.
5. **Hardening.** The runtime of the real-time class, the complete conformance trace, security in full and performance measured against the KPIs, leading to the agents of the use cases.

The first milestone follows the tuple: one agent of link assurance on a transport link, closing its loop against the domain's controller. Its Monitoring System reads the link's quality and state, its Analytics Engine forecasts the capacity the link will sustain, its Decision Engine chooses a change within its action space and submits it for mediation, and its Actuator executes the approved change, reads the state back and reports one of the four outcomes.

## Every failure path, tested {#sec:real-tests}

Every change passes one automatic pipeline: it is checked, tested, built and signed, tried on a temporary lab, measured for speed, and only then published. The whole platform runs on one machine, with a controller placed behind a proxy that injects the failures the Actuator must handle: a rejection, a timeout, silence, a change of the controller's interface version, and an acknowledgement without effect. Each failure path of the framework is therefore exercised before it is met on a live network, and the outcomes the Actuator reports in each case are the ones @sec:act-outcomes specifies.

The overhead of the runtime is measured apart from the time of the contributed logic and checked against the share of the loop budget that the framework assigns to the platform's overhead (@sec:assign), and a release is compared with the one before it.

## What realization fed back into the framework {#sec:real-feedback}

Realization tests the concepts against real systems, and a few of its findings refine the framework. Each refinement below was decided by the owner and is stated in the chapter it belongs to; this section gathers them.

<!-- refinements: filled from the decision log -->
