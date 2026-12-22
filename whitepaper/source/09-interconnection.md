<!-- fw8 -->
# Interconnection {#sec:ic}

The preceding four chapters described what each capability of the tuple does. This chapter describes how the capabilities reach one another, and how an agent reaches the platform that hosts it. The framework fixes these paths: an agent whose telemetry travelled by one route in the radio domain and another in transport would not be portable, and a control message whose delivery guarantee differed by deployment would not be a contract.

Two separations govern the chapter. The first is between three kinds of traffic, each on its own path: the service-based management bus carries service intents and domain control; the flows inside one loop, between the components of a tuple, travel the bindings the DMO sets up when it realizes the agent; and data travels the Data Continuum. The second is between what the platform provides and what the agent chooses. An agent declares which flows it needs and with what properties; the DMO, or the owning AI/ML domain for a global agent, selects the bindings, opens the topics and addresses the peers. Declared flows are bound at activation, which is what allows the same descriptor to be admitted in a domain whose substrate differs from the one it was written for.

## The bus and the bindings of a loop {#sec:ic-control}

Control among the domains and the IDMO travels the inter-domain service-based management bus, and the bus stays narrow: it carries service intents and domain control. For the agents this means the IDMO's exchanges with the DMOs; a global agent's cross-domain exchanges, which are its delegation requests to the IDMO, the delegations issued to the DMOs and the DMOs' reports on them; and, on an agent's own topic, its lifecycle and authority events, such as a suspension or a lowered authority, and the reports of its assurance.

The flows inside one loop travel bindings of their own. When the DMO realizes an agent, it binds the components of each tuple to one another: insight from the Analytics Engine to the Decision Engine, intent from the Decision Engine to the Actuator, and feedback from the Actuator to the Decision Engine each travel a binding set up for that loop. Submissions to the conflict fabric and its verdicts travel the fabric's own interface, in the domain for conflicts resolved there and at the AI/ML domain for the cross-domain resolution (Chapter 10). Observations, read-back evidence, outcomes consumed as data and the data products exchanged between agents travel the Data Continuum (@sec:ic-data).

The reason for the separation is capacity. A bus sized for control degrades under the volume of measurement and of the traffic of every loop, and the degradation appears first as delayed control at exactly the moment a service is in trouble.

### Topic hierarchy {#sec:ic-topics}

The bus is organized into topics, each with a lifetime of its own (@fig:ictopics). Two levels belong to the architecture of UNITY-6G and are taken as given: a fixed pair of well-known registration topics, by which a domain joins the system, and a pair of topics per domain, created by the IDMO when the domain registers, which carries its liveness heartbeats, resource updates and instantiation messages until the domain is deregistered. The framework relies on two further levels.

A topic per service request is created by the IDMO before it dispatches the first instantiation command, and each domain involved in realizing the request subscribes to it on receiving the command for its part of the service. It carries coordination and synchronization among the domains for the life of the service, including its termination, and the IDMO deletes it, with its subscriptions, once every participating domain has confirmed deactivation. It lives as long as the service instance.

A topic per agent instance is opened by the orchestrator that runs the agent — the owning AI/ML domain for a global agent, the DMO for a local one — before the first instantiation command, and each participating domain subscribes to it on receiving its delegation or its part of the service tree. It carries the agent's lifecycle and authority events — its instantiation status, the results of its activation, its changes of authority state, such as a suspension or a lowered authority, and its termination — and the reports of its assurance (@sec:lc-assurance). It disappears with its subscriptions when the instance is terminated, and it is distinct from the topic of any service. An instantiation that ends without an instance closes the agent's topic together with everything else opened for it, so its diagnosis goes back on the domain's own pair of topics.

The framework uses the bus as the architecture structures it: its lifecycle, activation and assurance messages travel inside the architecture's own message structure, as message types of the framework beside those of the IDMO, on the topics described here, and its additions to the bus are these message types and the topic per agent instance.

![Topics and bindings, each living as long as what it serves, and the four kinds of binding the DMO selects from](/home/claude/d24v8/figs/ic_topics.png){#fig:ictopics width=15.5}

The hierarchy matters to agents because it determines what an agent can be addressed by. An agent is addressable over the bindings of its own loops and on the topic of its own instance, which keeps containment at the layer of communication: the declarations of action spaces hold because no other route reaches the agent.

### Topics and bindings are opened and closed for the agent {#sec:ic-platformtopics}

Agents open no topics or bindings themselves. The DMO, or the owning AI/ML domain for a global agent, opens and closes every one through its service adapter, and the IDMO does the same for the topic of a service. An agent declares the flows its capabilities require, and the DMO binds those flows at activation and releases them at deactivation. An agent that opened a connection of its own would outlive its own containment, because the connection would survive a lifecycle action taken against the agent.

The mechanism is a record. Each topic and binding opened for an agent is entered in the agent's resolved configuration in the registry as it is opened. At termination the DMO closes each one and checks its entry off, so that the record ends empty, and the agent's generation is retired, so that a late message addressed to it is refused. Clean-up is therefore a duty of the platform, independent of the agents' hygiene, which prevents the leakage of resources that accumulates when teardown depends on well-behaved participants.

A binding may be realized more than once within a generation. The DMO records each realization of a flow's binding under a version above every earlier one of the instance, and each runtime follows the set of bindings realized for its capability — the kind of each binding, its endpoint or stream, and the identity of its peer — opening, re-opening and closing its end of each binding as the set changes. A binding realized again for the same flow therefore reaches the runtime under a new version of its realization, within the same generation; the generation increases when what a flow is bound to changes (@sec:definitions). Each binding is probed from its calling end with an authenticated message naming the version of its realization, and a runtime is ready, and emits, only while every binding its configuration names is realized and open (@sec:running).

### Unreachability and deregistration {#sec:ic-unreachable}

A domain that loses contact with the IDMO keeps its agents safe, and they come back without a new gate when nothing has changed. Contact is judged by the heartbeats of the architecture: a domain whose heartbeat is lost beyond the configured tolerance is unreachable. Unreachability is a condition of the domain, distinct from any judgment about the agents placed in it, and the distinction governs what the platform does next.

The agents of an unreachable domain retain their registered authority. A missed heartbeat is evidence about the path to the domain; it is evidence about the agents only on the assumption that the path and the agents fail together, which is false in the common case. A platform that withdrew authority on unreachability would strip healthy agents of it whenever the bus faltered, and would do so most often in exactly the deployments — testbeds and early integrations — where connectivity is least stable and the resulting churn least affordable.

Retaining authority is safe because what an agent can do inside the domain stays bounded by what the domain holds. The DMO keeps the enforced copy of each agent's authority and of the delegations it acts on, and the conflict fabric of the domain stays reachable through its own interface. An agent therefore keeps acting within its envelope, the bounds of its authority and of any delegation its domain received before contact was lost, while a command that needs a new verdict from beyond the domain, from the cross-domain resolution or from the global agent that holds the delegation, waits until contact returns. The containment is a consequence of where authority is held, so no lifecycle operation is warranted.

What the platform does is report. The domain is reported as unreachable, a global agent whose delegations run in it marks them as unverifiable, since the reports that verify them have stopped, assurance records the condition against every service with components in that domain, and the status of objectives shows those components as unverifiable for the duration. A service whose assurance remained healthy while a participating domain was unreachable would be asserting a level of service that nobody is currently observing.

Each agent declares the operational timeout within which it expects its own exchanges to complete, set against the operations it performs, so that an agent whose work legitimately takes long windows declares long ones. An agent that passes its declared timeout without obtaining what it needs is declared unhealthy by the DMO, on the platform's evidence of the exchanges that did not complete, as the activation gate relies on platform evidence (Chapter 9); an agent that can recover its own services does so without any action of the platform.

The platform's recovery window is therefore the outer clock, set wider than the agents' declared timeouts because it already accounts for them. It governs the cases an agent cannot resolve: the agent's own resolution has failed, or the agent is unreachable and cannot report at all. Uncertainty is always resolved. The window ends in one of two outcomes: the domain returns and its agents are re-confirmed, or the window expires and deregistration proceeds. The window is longer than the heartbeat tolerance. When it expires, the topics of the domain's agents are torn down and their generations retired, so that a late message is refused; the deregistration of the domain itself belongs to the architecture. The two parameters are values of the deployment: the tolerance states how long silence is treated as transient, and the window how long the IDMO holds a place for a domain that may return.

#### Return {#sec:ic-return}

When heartbeats return within the recovery window, the DMO re-confirms the agents of the domain. It checks the generation and the digest of the descriptor of each agent against the registry, and where both are unchanged the agents resume under the authority they already held.

A full run of the activation gate is required in three cases: the generation has changed, the digest of the descriptor differs from the one registered, or the agent missed evaluation cycles while unreachable such that its conformance is no longer established. Each of these is a change in what the agent is or in what is known about it, which is what the gate exists to assess. In their absence, a new gate would cost the service an outage and establish nothing new: the purpose of the gate is to prove that conditions hold before authority is granted, and where authority was retained and no condition changed, there is nothing to prove again.

## The Data Continuum {#sec:ic-data}

Data travels the Data Continuum: the measurements published by a Monitoring System and the observations an Analytics Engine consumes, the read-back evidence an Actuator relies on, the outcomes of actuation that the DMO and assurance consume as data, and the data products one agent offers another, such as a forecast. They are distributed by the Data Continuum of the architecture, whose streams carry them, and the framework adds to it only the agents' subscriptions, which the DMO makes for them, and the agents' data products. The Monitoring System is the only publisher of a domain's observations on the Data Continuum, so that every consumer receives them with the guarantees of their envelope; the domain's sources and controllers write its live state into the domain's context broker, which the Monitoring System reads as a source (@sec:ms-travel).

The framework defines that substrate by its properties. The unification of monitoring across domains is expected to define a broader capability for managing monitoring across the Data Continuum and other sources, and a chapter that fixed a product would either constrain that capability or be overtaken by it. What the framework does fix are the properties every data path satisfies: measurements carry the observation envelope of Chapter 4 unchanged, ordering is preserved within each metric and object, and delivery latency is observable, so that freshness is measured as well as declared.

### Flow declarations {#sec:ic-flows}

Each flow is declared in the interfaces of the descriptor (@sec:interfaces): its kind, its producer and consumer, and the schema of its object with its version; then its demands, which are the kinds of binding it permits, its highest rate and its freshness, together with its delivery guarantee and, on a real-time loop, the latency bound it achieves. The freshness, with the latency class the agent declares, states the timing a binding has to meet. A flow names no transport, address or topic. Selecting the binding is the responsibility of the domain's orchestrator, the DMO: it tests each kind of binding the descriptor permits against the demands, selects one that meets them all, and records the binding it resolved in the agent's resolved configuration. Every flow gets a binding that meets its demands in full, or the agent waits at the activation gate. A flow quietly bound to a slower path than it declared would produce an agent that appears conformant and misses its latency class under load.

The kinds of binding and what may use them follow from what each flow carries. The local runtime binding is in-process, available where producer and consumer are co-located. A direct binding joins two instances of one loop across a runtime boundary, and carries the loop's insight, intent and feedback. The Data Continuum carries streams of observations and derived artifacts between instances. The southbound binding is the Actuator's request-and-response interaction with its controller. Observation flows are bound to the local runtime or the Data Continuum, and the insight, intent and feedback of a loop to the local runtime or a direct binding.

## Paths between the roles {#sec:ic-paths}

Whatever roles an agent has, they connect in one order — Monitoring System, Analytics Engine, Decision Engine, Actuator — and only forward. An absent role is skipped: an analytics agent connects its Monitoring System to its Analytics Engine, an agent without an Actuator stops at its Decision Engine, whose intents remain recommendations, and a Decision Engine without an Analytics Engine consumes observations directly. Only feedback goes back, from the Actuator to the Decision Engine, and a path that skips the decision, from a Monitoring System straight to an Actuator, is refused at admission. The single order is what allows an agent's internal composition to vary while its interfaces stay the same.

A Monitoring System publishes observation envelopes on the Data Continuum, to the Analytics Engine of its agent and, where its descriptor declares the flow, to the DMO. An Analytics Engine publishes insight envelopes to the Decision Engine of its agent over the loop's binding, and knowledge crosses domain boundaries freely, as data products on the Data Continuum (Chapter 5). A Decision Engine's intents travel the loop's binding to its Actuator after mediation by the conflict fabric, which the Decision Engine reaches through the fabric's own interface (Chapter 6). An Actuator returns execution envelopes to the originating Decision Engine over the loop's binding, and publishes the outcome on the Data Continuum for the path of lifecycle and evaluation, from the DMO to the AI/ML domain that holds the agent's record, or within the owning AI/ML domain for a global agent (Chapter 7).

Intents are mediated by the fabric, and feedback is emitted by the runtime, apart from the agent; that is the substance of the containment described in the preceding chapters.

### Exchanges between agents {#sec:ic-lateral}

Agents exchange insights freely, as data on the Data Continuum: the energy agent's forecast may inform the link-capacity agent's Decision Engine. A Decision Engine that wants another agent to change something sends a proposal to the agent above both, their global agent; a proposal binds no one and confers no authority, and the binding decision rests with the global agent that oversees them, which runs in its owning AI/ML domain and reaches the domains through the delegations the IDMO issues on its request. Authority descends from the level that holds it. Execution feedback is evidence about the network held by the platform, and is exchanged through the platform's routes, between the platform and the agents concerned.

## External interfaces {#sec:ic-external}

An agent reaches the network only through the controller bindings of Chapter 7, and reaches the management system only through its declared flows. It holds no other external interface. A capability that opened a direct connection to a device, a database or an external service would stand outside every point of enforcement the framework defines, and its declaration would describe an agent other than the one running.

Where a capability genuinely requires an external source, that source is declared in the descriptor as a source of the appropriate kind and is reached through the platform, which applies the handling of trust boundaries of Chapter 4 and records the dependency for evaluation. There are no side doors: the runtime, which is platform code, checks the origin of every incoming message against the sources the descriptor declares, and drops anything undeclared and reports it as a conformance fault, so that no unvetted input can steer a decision. The platform detects any undeclared outgoing traffic.

## Delivery and failure semantics {#sec:ic-delivery}

A declared delivery guarantee is a property the platform enforces. Three guarantees are available:

- **At most once**: a lost reading is skipped, and the next one replaces it; every loss is counted, through the coverage and loss signals of Chapter 4. It suits high-rate measurement, where a lost sample is preferable to a delayed one.
- **At least once**: a message may arrive twice, and its handler runs it once; an Actuator recognizes a repeated intent by its correlation and executes it once.
- **Exactly once**: each message arrives once, no more and no less. It is reserved for messaging where a duplicate application would be damaging, such as the updates of an authority record; for high-rate observation flows its cost would not be repaid.

The agent picks one guarantee for each flow in its declaration, and the platform enforces it.

On a local runtime binding and on a direct binding, delivery takes two forms. A flow of observations, insight or feedback is a stream to which the consumer subscribes, resumed after the last message the consumer processed where the flow is delivered at least once, and from the moment of subscription otherwise. An intent is a call answered by a receipt — accepted; duplicate, where its identity is already taken; or refused, naming the check that failed — and the Decision Engine's runtime sends it again with its identity until it is answered, and reports a binding fault where its validity ends first. The receiving end takes each identity once and reports each loss of a stream once.

The interaction between delivery semantics and the actuation outcomes of Chapter 7 deserves to be stated plainly, because it is where a property of messaging becomes a property of safety. A control flow with at-least-once delivery may deliver an instantiation or an intent twice; the declared idempotency of the receiving capability is what makes that safe, and an action type that is not idempotent, reached by such a flow, is a declaration error that admission rejects.

Where a flow's binding fails, the capability's declared failure behavior applies as described in the chapter for its role, and the platform raises a flow fault against the binding, distinct from any fault of the agent's logic. The distinction matters for evaluation: an agent starved of input by a broken binding is behaving as declared, and conflating the two would penalize participants for infrastructure they do not control.

## Schema versioning {#sec:ic-schemas}

Every flow declares the schema of its payload and its version, and the platform checks compatibility at activation, before any traffic flows. A change that adds an optional field, widens a range or adds a value a consumer may ignore is compatible, and existing bindings survive it. A change that removes a field, narrows a range, changes a unit or changes the meaning of an existing value is incompatible: it requires a new version of the schema and a rebinding of every affected flow.

A consumer bound to an incompatible version of its producer keeps the agent at the activation gate, and the refusal is reported to the requester of the instantiation as a diagnosis naming the flow, the two versions of the schema and the specific incompatibility between them. A refusal that explained nothing would be of no use to the contributor holding the descriptor, who is the only party able to correct it. The alternative, in which the DMO binds and the mismatch surfaces at runtime as malformed payloads, produces failures attributed to the wrong component, which is how a problem of versioning becomes a week of misdirected debugging.

## Requirements {#sec:ic-reqs}

**Planes**

- **Each kind of traffic on its own path.** The service-based management bus shall carry service intents and domain control, including a global agent's cross-domain exchanges and the lifecycle and authority events of an agent; the insight, intent and feedback of a loop shall travel the bindings the DMO sets up for it; and data shall travel the Data Continuum. Observation flows shall be bound to the local runtime or the Data Continuum, and the flows of a loop to the local runtime or a direct binding.
- **Observation envelopes travel unchanged.** A measurement carried on a data path shall carry its observation envelope unchanged, ordering shall be preserved within each metric and object, and delivery latency shall be observable.

**Declared flows**

- **Flows are declared, and the DMO chooses the bindings.** Each flow shall be declared with its kind, producer and consumer, schema and its version, permitted kinds of binding, rate, freshness and delivery guarantee, and without any transport, address or topic. The DMO shall select the binding of each flow from the kinds the descriptor permits and bind it at activation.
- **A flow is bound in full, or the agent waits.** Where no available binding meets a declared flow in full, the agent shall stay at the activation gate.

**One order**

- **One order between the roles.** The roles of an agent shall connect in the order Monitoring System, Analytics Engine, Decision Engine, Actuator, forward only, an absent role being skipped; only feedback shall go back, from the Actuator to the originating Decision Engine; intents shall reach the Actuator only after mediation; and outcomes shall reach the path of lifecycle and evaluation over the Data Continuum.
- **Exchanges between peers confer no authority.** Agents may exchange insights freely and decisions as proposals; a proposal shall bind no recipient and confer no authority, and the binding decision shall rest with the overseeing global agent. Execution feedback shall be exchanged only through the platform's routes.

**Topics and bindings**

- **The bus as the architecture structures it.** The framework's messages shall travel inside the architecture's own message structure and on its topics, as message types of the framework beside those of the IDMO, and the framework's additions to the bus shall be these message types and one topic per agent instance. An instantiation that ends without an instance shall be answered on the domain's own pair of topics.
- **Topics and bindings opened and closed for the agent.** The topics and bindings of an agent shall be opened and closed by the DMO, or by the owning AI/ML domain for a global agent, and the topic of a service by the IDMO, through their service adapters; each shall be recorded in the agent's resolved configuration and closed when the lifecycle of what it serves ends, and the agent's generation shall be retired at termination.
- **Bindings versioned within a generation.** Each realization of a flow's binding shall be recorded under a version above every earlier one of the instance, and each runtime shall follow the bindings realized for its capability, so that a binding realized again for the same flow reaches the runtime under its new version within the same generation. Each binding shall be probed from its calling end with an authenticated message naming the version of its realization, and a runtime shall be ready only while every binding its configuration names is realized and open.

**External interfaces**

- **Declared flows only.** A capability shall reach the network only through its controller bindings and the management system only through its declared flows. An external source required by a capability shall be declared in the descriptor and reached through the platform, which shall apply the handling of trust boundaries and record the dependency. The runtime shall check the origin of every incoming message against the declared sources, and shall drop anything undeclared as a conformance fault.

**Guarantees and schemas**

- **Delivery guarantees enforced and constrained.** The platform shall enforce the declared delivery guarantee; exactly-once delivery shall be reserved for messaging other than observation flows, and a declaration in which an action type that is not idempotent is reached by an at-least-once flow shall be rejected at admission. On a local runtime or direct binding, a stream delivered at least once shall resume after the last message its consumer processed, and an intent shall be answered by a receipt and sent again with its identity until it is answered, a binding fault being reported where its validity ends first; the receiving end shall take each identity once and report each loss of a stream once.
- **Schema compatibility checked at activation.** The platform shall check the compatibility of payload schemas at activation; a consumer bound to an incompatible version of its producer shall keep the agent at the activation gate, and the refusal shall name the flow, both versions and the incompatibility.

## Contribution to the UNITY-6G KPIs {#sec:ic-kpis}

Interconnection contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** Fixed paths between the four roles let an agent's internal composition vary while its interfaces stay the same.
- **Real-time reconfiguration within 10 ms.** Latency is declared for each flow and bound at activation, so a path below 10 ms is either bound as declared or the agent waits at the gate.
- **A 20% lower performance penalty from conflicts.** Intents reach actuation only through the fabric, and exchanges between peers confer no authority.
- **Lower message delivery latency and higher publish throughput on the service bus.** Keeping data on the Data Continuum and the flows of each loop on its own bindings leaves the bus to service intents and domain control, and the topics opened for services and agents are closed with what they serve, which keeps the bus's latency and throughput within bounds.
- **More management tasks resolved locally.** Topics scoped by domain, service and agent are what allow a task to be resolved within the domain that holds it.
- **Service recovery below 180 s.** Topics and bindings closed for the agent at termination, each checked off its record, prevent the leakage of resources that slows recovery.
- **Service availability at 99.99999%.** Measurements travel with their envelope intact and their delivery latency observable, flow faults are attributed to the binding, and incompatibility of schemas blocks activation before it can surface as malformed data.
- **70% shorter deployment of AI-based algorithms.** An agent that declares flows, with the DMO doing the wiring, is admissible in a domain whose substrate differs from the one it was written for.
