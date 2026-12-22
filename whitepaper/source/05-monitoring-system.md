<!-- fw8 -->
# The Monitoring System {#sec:ms}

The Monitoring System is the capability through which an agent acquires evidence about the objects it is registered to observe. It converts the telemetry, counters, events, state reports, logs and probe results produced by the network and its management planes into typed, scoped observations annotated with their quality, carried to the Analytics Engine of the same agent or exposed to other agents through a declared observation contract. Every proposition an agent later asserts, every decision it reaches and every action it applies rests on what its Monitoring System produced; the evidential quality of the loop is therefore fixed here, and later stages can only preserve it.

One boundary governs the whole chapter: the Monitoring System produces evidence, and conclusions belong to analysis. A measured value, a counter increment, a state transition, a threshold crossing declared in the observation contract and a log line are evidence. A score, a forecast, a classification, an anomaly judgment and a root-cause hypothesis are the output of analysis and belong to the Analytics Engine, whatever function produced them and wherever that function resides. This boundary is what makes the distinction between measurement and inference auditable at the point where an agent's conclusions are challenged.

## Role and scope of the Monitoring System {#sec:ms-role}

### Position in the loop {#sec:ms-position}

The Monitoring System occupies the first position of the loop and holds two relationships with the rest of the framework. Toward the network it is a consumer of management services, telemetry interfaces and data products, bound to the sources its descriptor declares. Toward the agent it is a producer of observations, delivered over the local runtime binding where the capabilities are co-located, or through the Data Continuum where they are not. The management bus carries control, and observations travel on the Data Continuum.

The Monitoring System also serves the Actuator. Where the verification method of an action type reads the network back after an action has been applied, that read is performed through the Monitoring System of the same agent, against the same scope and under the same quality rules as any other observation, and what it reads is the device's own current state at the moment of the read. Verification evidence is therefore of the same kind and the same provenance as the evidence on which the decision was taken.

The Monitoring System serves the Decision Engine of its agent as well. The Decision Engine reads the current state of its targets — their metrics, and the current value of each control parameter whose catalog entry reads it back by observation — through the Monitoring System of its own agent, by a read like the verification read. The Monitoring System answers at once with the latest reading it holds of each target and keeps the read unpublished, because what the Decision Engine decides on reaches the Data Continuum as the rationale of its intent and its events. A target of which it holds no reading is answered as unknown, and the checks of the Decision Engine that need the state of that target fail closed (@sec:de-state).

### How evidence reaches the agent {#sec:ms-travel}

Each domain keeps a live store of its own latest state, a context broker, which runs beside its DMO and is operated by the domain. Sources and controllers write the domain's live state into the broker, consumers query it or subscribe to its changes, and the domain decides who may read what. Linked together, the brokers of the domains form the Data Continuum (@fig:mstravel): a query is answered where the data lives, a subscriber receives each change as it occurs, and evidence published once can be read wherever it is authorized, while the fastest loops keep their Monitoring System beside its sources and close locally. The Monitoring System is the only publisher of a domain's observations on the Data Continuum. It reads the live state of the broker as one of its sources, and a controller's telemetry reaches the Data Continuum through a Monitoring System alone, published as observations with their envelopes, so that every consumer receives them with the guarantees of this chapter: scope, coverage, loss, flags and provenance. The descriptor names no address or topic. It declares the scope, the metrics, the windows and the sources; admission checks the declaration against the type catalog; and the DMO creates each subscription through read-only source adapters, limited to the granted scope and meeting the declaration.

![The Monitoring System: sources bound under acquisition patterns, quality computed by the runtime, and evidence published with its envelope on the local binding and the Data Continuum](/home/claude/d24v8/figs/ms_travel.png){#fig:mstravel width=15.5}

### Observation scope {#sec:ms-scope}

An agent observes the objects named by its observation scope. The scope is declared in the descriptor, resolved at admission against the managed objects the assigned domain exposes, and held by the DMO as a versioned view. The Monitoring System runtime enforces it: an observation whose subject lies outside the resolved scope is rejected at the binding boundary, and the rejection is recorded.

The view of the scope carries a version issued by the DMO of the assigned domain. When the domain's inventory changes — an object is added, removed or re-parented — the DMO issues a new version, and observations published against a superseded version are marked as such. The version makes the difference between an object that was not observed and an object that did not exist at the time determinate.

### Capability declarations {#sec:ms-modes}

The Monitoring System is declared in one of four modes. In full mode the agent acquires and publishes its own observations across the whole of its declared scope. In partial mode it acquires a subset, which is listed in the observation interface; a partial declaration without its list is rejected at admission. In delegated mode the agent consumes a feed produced by another agent or by a platform service, and the delegation names both the provider and its interface profile. Without a Monitoring System the agent acquires nothing, which is permitted only where the declared function demonstrably requires no observation.

An agent that declares a Monitoring System and no further capability is an observation agent. It may be registered and it may publish, as a provider of evidence for others; it is registered outside the closed loops, and it holds no authority over any managed object.

## Measurement kinds {#sec:ms-kinds}

Every metric an agent observes is of one of seven kinds, declared in the type catalog and fixed for that metric across the platform. The kind determines which aggregations are meaningful, how the runtime treats discontinuities, and what the absence of a value means.

- A **gauge** is an instantaneous value that may rise or fall. It admits the mean, the minimum, the maximum and percentiles; summation over time is excluded.
- A **cumulative counter** increases monotonically from an origin and may reset. It admits the summation of increments. The runtime detects a reset as a decrease and reports the affected interval as indeterminate, leaving the missing increment unimputed.
- A **delta counter** reports the increment since the previous report and admits the summation of increments, with no handling of resets required.
- An **event** is a discrete occurrence with a timestamp and no duration, and admits counting.
- A **state** is a value that persists until it changes and is reported on change. It admits the duration in each state and the count of transitions.
- A **log** is a text record with structured fields, and admits counting and the extraction of fields.
- A **computed metric** is derived by the runtime from other metrics under the rules of @sec:ms-derivation, and admits the aggregations permitted for the kind of its result.

An aggregation that the kind does not permit is a validity failure at admission, caught before it can produce a misleading figure.

## Acquisition, windowing and quality {#sec:ms-acquisition}

### Acquisition patterns {#sec:ms-patterns}

A source is bound under one of six acquisition patterns, declared for each flow. A *periodic stream* delivers samples at a declared interval. A *poll* is a read the Monitoring System initiates on its own cadence. An *on-change* source reports only when a value changes. An *event-notification* source reports discrete occurrences as they arise. A *file* source delivers records in batches, at a declared or irregular cadence. An *active probe* generates traffic and measures the response.

The pattern carries meaning beyond deployment: it determines what completeness means for the flow, and therefore what the platform may say about missing data. A periodic stream sets its expectation by its interval, a poll by its attempted reads, a file source by the sequence identities its source supplies, where it supplies them, and an active probe by the probes it emits; for each of these, loss is determinable. On-change and event-notification sources establish no expected count, and their loss cannot be determined from the data alone.

### Windows {#sec:ms-windows}

Observations are aggregated into consecutive windows aligned to UTC, of a duration declared for each flow. A window closes at its boundary and is published once. A message arriving after its window has closed is delivered marked as late, carrying the window it belongs to, and the closed window keeps the content with which it was published. Consumers therefore see each value stay as it was, and a late arrival is visible as a late arrival.

An observation is stale when its age exceeds the lesser of the staleness threshold declared in the failure policy and the freshness required by the flow that consumes it. Staleness is a property carried in the envelope: a stale observation is flagged and still published, and each consumer decides what to do with it.

### Loss and coverage {#sec:ms-loss}

Loss is defined for each acquisition pattern, because only some patterns carry the information from which loss can be determined. For a periodic stream the runtime compares the samples received in a window against the samples the declared interval implies. For a polled source it compares completed reads against attempted reads. For a file source it uses the sequence identities the source supplies, where it supplies them. For an active probe it compares responses against probes emitted.

For an on-change source and for an event source no expected count exists. Silence from such a source cannot be told apart, at the Monitoring System, from a source that has stopped reporting. The runtime therefore reports loss for these patterns as not determinable: a quality field that admits what it cannot know is safer than one that asserts a completeness the platform cannot establish.

Coverage is reported for each metric and computed by the runtime from the resolved scope: the number of objects in scope, the number observed in the interval, and the identities of the objects in scope from which nothing was received. The runtime computes coverage itself, and contributed logic has no say in it. For metrics acquired on change or by event, coverage is established from the liveness of the source — its own health signal or its declared heartbeat — since for these patterns the arrival of no value is a legitimate observation.

### Quality signals and de-duplication {#sec:ms-quality}

Every published observation carries its loss, as defined above, its delivery latency as the median, the 99th percentile and the maximum over the window, and its jitter, computed as the difference between the 99th percentile and the median of delivery latency. These are properties of delivery, distinct from the measured quantity, and the runtime computes them.

Where the same quantity arrives from more than one source, duplicates are removed by managed object, metric and event time. The order in which sources are declared in the flow establishes precedence, so that the outcome of de-duplication follows from the descriptor, whatever the order of arrival.

One invariant governs all of the above and lies outside any declaration: the Monitoring System publishes measurements only. Interpolated values, values carried forward and synthetic fills are kept out of the measured record, and gaps are published as gaps.

## Derivation and computed metrics {#sec:ms-derivation}

### Where computation resides {#sec:ms-computation}

Aggregation over a declared window and the computation of the metrics defined in the catalog are performed by the Monitoring System runtime. The consequence is that a metric name carries one meaning across the platform: where two agents supplied by two contributors both publish the 95th percentile of a latency metric, the two values were computed by the same code over windows of the same definition, and are therefore comparable. A metric computed inside a contributed function would carry that function's conventions with it, and no consumer could establish what it meant.

Metric formulas of the kind standardized by 3GPP for end-to-end KPIs, and domain formulas such as the utilization of physical resource blocks and blocking probability, are held in the type catalog with their units and their permitted aggregations, and the runtime computes them from the catalog entry.

### The derivation scheme {#sec:ms-scheme}

A new metric is declared as a structured derivation, which the runtime evaluates. The structure is fixed, because an open expression language would admit constructs whose cost and behavior cannot be bounded at admission. A derivation takes one of two forms:

- an **arithmetic derivation** applies a rate, a difference between consecutive windows, a ratio, a difference, a sum or a scaling to operands that are metrics within the observation scope or literals;
- a **roll-up** aggregates one metric across the objects contained in a named object, as their sum, mean, minimum, maximum or count, optionally restricted by a structured condition on the attributes of the objects.

Derivations nest to a depth of at most three. A quantity that the scheme cannot express remains obtainable: it is either work for the Analytics Engine, where inference is permitted and its provenance is recorded as inference, or a measurement that the source itself supplies — as the fragmentation of physical resource blocks is supplied by the monitoring application that computes it, and left unreconstructed from utilization by the Monitoring System.

### Validity of a computed metric {#sec:ms-computedvalidity}

A computed metric is admitted only where four conditions hold together: every metric it refers to lies within the agent's resolved observation scope; the units of its operands and its result are those the type catalog declares; each aggregation it applies is permitted for the kind of the metric it is applied to; and every metric it refers to is supplied by a source of a kind the flow declares. A derivation that fails any of the four is rejected at admission, before it can produce at runtime a value whose meaning is undefined.

## Sources admitted {#sec:ms-sources}

### Analytics outputs enter through analytics {#sec:ms-analyticsout}

The Monitoring System takes its sources from measurement. Network data analytics, computed statistics, forecasts and predictions are inferences drawn from measurement, whichever function produced them: an analytics output of the core network's analytics function and an analytics output of a pipeline in the AI/ML domain fall under the same rule.

Such outputs reach an agent as data products of its Analytics Engine, or through a delegated Analytics Engine, where the framework records them as inference and where the agent's assurance record can show what rested on measurement and what rested on a model. An agent that consumed a prediction as though it were a measurement would present a conclusion with the provenance of an observation, and nothing downstream could recover the difference.

### Generative components within the Monitoring System {#sec:ms-generative}

A generative model may serve within the Monitoring System for two purposes: it may translate a query expressed in natural language into a query against a declared source, and it may extract fields from unstructured or semi-structured log records.

Every value a generative component extracts is a verbatim span of the source record, accompanied by a pointer that identifies the record and the position of the span within it. A value that is paraphrased, normalized, corrected or inferred is a result of interpretation, and is published, if at all, by the Analytics Engine. Diagnoses, summaries, severity judgments and explanations of what a log indicates are likewise the output of analysis: produced within the Monitoring System, they would be conclusions carrying the provenance of evidence.

## The global Monitoring System {#sec:ms-global}

An agent may be assigned to the inter-domain level, where its Monitoring System observes the management plane itself, above any single technological domain. Its sources are the registries the IDMO holds — the liveness signals and capability map of the registered domains, the service state registry and the outputs of service-level monitoring — together with the reports the DMOs send northbound under their delegations. Such an agent is a global agent and runs in its owning AI/ML domain: it reads these sources through the read link the IDMO gives that domain, and the summaries and data products the domains publish reach it over the Data Continuum.

The global Monitoring System is distinct from the service-level monitor, which is a function of the inter-domain management layer and a capability of no agent. The two stand in a defined relation: the monitor may consume the global Monitoring System's observations through its exposed contracts or as data products, and the global Monitoring System may treat the monitor's outputs as a source in the manner of any other management service. Each keeps its own role.

The scope of the global Monitoring System is the management domain, and the rules of this chapter apply to it in full: its sources are declared, its coverage is computed by the runtime against a resolved scope, its loss is determinable only where the acquisition pattern permits, and the substrate over which the underlying telemetry reaches it is a property of the binding.

## Declared failure behavior {#sec:ms-failure}

The Monitoring System's behavior under failure is declared in advance, because the same degradation is acceptable for one function and unacceptable for another. The failure policy declares four things:

- **the response to the loss of a source**: reduced sampling, publication of a gap indicator only, degradation to cached values explicitly marked as cached, or halting publication, one of which is always declared, since every value of the failure policy comes from its declaration;
- **the staleness threshold** beyond which an observation is marked stale;
- **the response to partial loss of scope**, which in every case publishes a coverage indicator, so that every narrowing of the scope is visible;
- **the cadence at which the Monitoring System publishes its own health**, independently of whether data is flowing, so that a silent capability can be told apart from an idle one.

## Delegated monitoring {#sec:ms-delegated}

Where an agent's Monitoring System is delegated, its evidence depends on a provider it does not own and whose configuration may change without reference to it. Three conditions turn that dependency into a checked contract. The delegation pins the provider's interface profile together with a range of compatible versions. Admission verifies that the provider's declared observation scope covers the consumer's, and rejects a provider whose scope is narrower. And the provider's health and coverage are forwarded to the consumer as part of the observation binding itself, alongside the data the consumer is reading.

A redeployment that narrows the provider's sampling or scope therefore surfaces at the consumer as a binding fault, at the moment it occurs, with its cause — well before it could become a slow degradation in the quality of the consumer's conclusions that nobody could attribute.

## Subscriptions are reading {#sec:ms-subscriptions}

Establishing a telemetry subscription is an act of reading. It lies outside the action governance of the Actuator, needs no mediation, and consumes none of the agent's granted control scope. It is nonetheless bounded: subscriptions are established through source adapters that the DMO provides, those adapters enforce read-only access to the underlying interface, and every subscription an agent holds is removed when its generation ends.

This keeps the distinction between observing a network and changing it structural: subscribing to the telemetry of a managed object gives an agent no control over it, whatever the underlying interface would otherwise permit.

## Admission consequences {#sec:ms-admission}

Two behaviors of admission specific to the Monitoring System determine what an agent may claim. The latency class the platform publishes for an agent is the class its placement achieves. Admission computes the effective loop latency from the declared distribution of the capabilities and the bindings between them, and compares it with the declared class; where the placement cannot achieve the declared class, admission either rejects the agent or admits it at the class it achieves, which composition and conflict logic then use (@sec:assign).

The monitoring flag of a service request provisions a monitoring capability in a domain, and serves that purpose only. The scope, the quality policy and the failure policy of an agent's Monitoring System are read from its descriptor alone, and a service request carries no agent content through which a monitoring role could be asserted.

## Scope tags across trust boundaries {#sec:ms-tags}

Observations carry scope tags — slice, tenant, region, site and technology — because conflict detection and routing depend on them. Where an observation crosses a trust boundary, the tag values that identify a tenant or a slice are replaced by pseudonyms at the egress of the trust domain. The mapping is held by the management layer and stays beyond the reach of subscribing agents. Conflict detection requires only that tags be comparable for equality, which pseudonyms preserve: every capability of arbitration remains, and tenancy stays undisclosed to agents that have no need of it.

## The observation contract {#sec:ms-contract}

An observation contract is the declaration under which a Monitoring System publishes. It names what is published, over which classes of managed object, from which sources, at what freshness and in which form, and it is the object against which a consumer binds. It lists the metrics published, each with its catalog entry, its kind — matching the catalog — and, where aggregated, its window and its aggregation, or, where computed, its derivation; the classes of managed object to which they apply; the sources, with their acquisition patterns, in order of precedence; the freshness at which a consumer may rely on an observation; and the permitted bindings, which are the local runtime and the Data Continuum. Every metric named in the contract resolves to a catalog entry whose kind, unit and permitted aggregations govern what the contract may declare for it.

A consumer pins the contract together with a range of compatible versions, so that a change in what is published surfaces as a binding fault, before any decision relies on a changed meaning. The contract is versioned independently of the descriptor that declares it. Adding a metric or widening a class of objects is a compatible change. Removing a metric, narrowing a class of objects, or changing a unit, a window duration or the kind of a metric is incompatible, and starts a new major version. This is what allows a provider to evolve while the conclusions of the agents that consume it remain valid.

## The observation envelope {#sec:ms-envelope}

Every observation carries an envelope populated by the Monitoring System runtime; an observation reaching a binding boundary without a complete envelope is rejected there. The envelope identifies the observation, the instance that produced it and the contract under which it is published; the version of the resolved scope; the managed object, the metric with its kind and unit, and the value, which is absent where the observation reports a gap; the event time, the window where the value is aggregated, and the ingest time; the acquisition pattern; the derivation evaluated, for a computed value; the scope tags; the scope coverage; the quality of delivery; the stale, late and gap flags; the sources that contributed to the value, in their order of precedence; and, for a value extracted by a generative component, its provenance.

Three properties of the envelope carry most of its evidential weight. The version of the scope and the coverage together establish what was observed against what was in scope to observe, so that an absence is attributable to a specific set of objects. The separation of event time from ingest time keeps the time at which something happened distinct from the time the platform learned of it, which is what allows late arrivals to be marked in place. And the gap flag, with the value left absent, is the envelope's expression of the invariant that the Monitoring System publishes measurements only.

Where an observation is computed, the reference to its derivation identifies the declared derivation the runtime evaluated, so that a consumer challenging a computed value can establish exactly what was computed from what. Where a value was extracted from a log by a generative component, its provenance identifies the source record and the position of the verbatim span within it, and a consumer can retrieve the original text.

## Requirements {#sec:ms-reqs}

The requirements of this section apply to every agent that declares a Monitoring System, in any mode, and to the platform that admits and runs it.

**Evidence for others**

- **Evidence only.** The Monitoring System shall publish only measurement: values, counter increments, events, states, declared threshold crossings and log records. Admission shall reject an observation contract whose schema carries model outputs, scores or confidence fields.
- **Sole publisher of observations.** The Monitoring System shall be the only publisher of its domain's observations on the Data Continuum: a controller's telemetry shall reach the Data Continuum through a Monitoring System alone, and the live state that sources and controllers write into the domain's context broker shall be read by the Monitoring System as a source.
- **Current state for its own Decision Engine.** Where the Decision Engine of the same agent reads the current state of its targets, the Monitoring System shall answer at once with the latest reading it holds of each target and shall keep the read unpublished; a target without a reading shall be answered as unknown.

**Measured sources**

- **Measurements only.** The Monitoring System shall present as measured only what was measured: interpolated, carried-forward and synthetic values shall stay out of the measured record, and gaps shall be published as gaps, under every failure policy.
- **Analytics outputs through analytics.** The output of an analytics function, whatever function produced it, shall reach an agent as a data product of its Analytics Engine or through a delegated Analytics Engine, recorded as inference, and shall be refused as a source of the Monitoring System.
- **Confinement of generative components.** A generative model within the Monitoring System shall be used only to translate queries against a declared source and to extract fields from log records; every extracted value shall be a verbatim span carrying a pointer to its record and position.

**Within scope**

- **Observation scope enforcement.** The Monitoring System shall acquire and publish only within the observation scope resolved at admission and held by the platform as a view versioned by the DMO. An observation about an object outside the resolved scope shall be rejected at the binding boundary and the rejection recorded, and observations published against a superseded version of the scope shall be marked as such.
- **Subscriptions are reading.** Establishing a telemetry subscription shall be treated as reading, outside mediation and the granted control scope. Subscriptions shall be established through source adapters of the DMO that enforce read-only access, and every subscription shall be removed when the agent's generation ends.

**Computed once**

- **Runtime aggregation and catalog metrics.** Aggregation over windows and the computation of the metrics of the catalog shall be performed by the Monitoring System runtime from the catalog entry, which shall carry the metric's kind, unit and permitted aggregations, so that a metric name denotes one computation across the platform.
- **Structured derivation only.** A computed metric shall be declared as a structured derivation — an arithmetic step over metrics of the scope or literals, or a roll-up across contained objects, optionally restricted by a structured condition — nested to a depth of at most three.

**True quality**

- **Loss by acquisition pattern.** Loss shall be computed from the expectation that the declared acquisition pattern establishes, and reported as not determinable where the pattern establishes neither an expected count nor sequence identities.
- **Coverage computed by the platform.** Coverage shall be computed for each metric by the runtime from the resolved scope, reporting the objects in scope, those observed in the interval and those from which nothing was received; for metrics acquired on change or by event, it shall be established from the liveness of the source.
- **Window discipline.** Observations shall be aggregated into consecutive windows aligned to UTC, of a duration declared for each flow. Each window shall be published once and keep its content, and a message arriving after its window has closed shall be delivered marked as late, carrying its window.

**Failures flagged**

- **Declared failure behavior.** The failure policy of the Monitoring System shall declare the response to the loss of a source, a staleness threshold, a response to partial loss of scope that always publishes coverage, and a cadence of self-health publication independent of the flow of data.

**Delegated**

- **Delegated monitoring as a checked contract.** A delegated Monitoring System shall pin the provider's interface profile and a range of compatible versions; admission shall verify that the provider's scope covers the consumer's; the provider's health and coverage shall be forwarded within the observation binding; and a provider change leaving the pinned range shall raise a binding fault at the consumer.

**Global**

- **Sources of the global Monitoring System.** A Monitoring System at the inter-domain level shall take as sources the registries of domain and capability registration, the service state registry, the outputs of service-level monitoring and the DMOs' reports on delegations, read through the IDMO's read link to its owning AI/ML domain, and the rules of this chapter shall apply to it in full.

## Contribution to the UNITY-6G KPIs {#sec:ms-kpis}

The Monitoring System contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** It supplies the Monitoring System of the tuple in every domain, under one capability contract independent of the domain's technology.
- **Real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms, and Open RAN real-time control loops below 10 ms.** Local binding, declared windows and quality computed by the runtime bound the evidence path, and the effective class is computed from the placement, so that a loop below 10 ms is one the topology can achieve.
- **Cross-domain end-to-end latency below 20 ms and cross-domain jitter of at most 2 ms.** Latency is measured on a common time base with a common definition of windows, so that an end-to-end figure means the same in both domains; jitter is computed by the runtime, and deadline misses remain countable because late messages are marked.
- **A ten-fold reduction of communication overhead.** Aggregation over the declared window is performed at the source, so summaries travel instead of raw high-rate telemetry, and a global Monitoring System reads the registries of the IDMO through the read link instead of collecting again what the domains already hold.
- **More management tasks resolved locally.** A local Monitoring System with a local Analytics Engine and Decision Engine keeps the evidence path inside the domain, which is what allows a task to be resolved there.
- **Service recovery below 180 s.** Detection within the recovery budget rests on declared windows, a declared staleness threshold and the publication of health independently of the flow of data.
- **More tenants.** Scope tags crossing a trust boundary are pseudonymized, so that multi-tenant observation discloses no tenancy while remaining comparable for conflict detection.
- **Service availability and continuity at 99.99999%.** Claims of availability rest on coverage computed by the platform against a resolved scope, on gaps published as gaps and on undeterminable loss reported as such; proactive management relies on evidence whose staleness and completeness are known.
- **Digital-twin-validated AI algorithms that keep time-sensitive operation intact.** Evidence is separated from inference at the boundary of the capability, and every value extracted by a generative component carries its verbatim span and provenance, so that no value derived by AI enters a time-sensitive loop presented as measurement.
