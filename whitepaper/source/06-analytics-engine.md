<!-- fw8 -->
# The Analytics Engine {#sec:ae}

The Analytics Engine is the capability through which an agent draws conclusions from the evidence its Monitoring System produced. It extracts features from streams of observations and from the Data Continuum, performs inference, and publishes insight: anomaly indications, forecasts, classifications, derived KPIs and root-cause hypotheses, each carrying the uncertainty of the model that produced it and the quality of the evidence it consumed.

The Analytics Engine is where contributed algorithms predominantly live. Forecasting models, energy-optimization models, semantic analysis, failure prediction and the analytical half of routing algorithms are all work for the Analytics Engine, and they reason as their authors designed them. What the framework constrains is what they may consume, what they may emit, and what the platform establishes about their output before anything downstream relies on it.

One boundary governs the chapter, and it is what makes a contributed model replaceable: the Analytics Engine produces insight, and action belongs to the Decision Engine. It holds no authority over any managed object, proposes no change to one, and names no controller. A contributor may therefore replace a model, change its architecture or retrain it on different data while what the agent is permitted to do stays exactly the same, because that permission was granted elsewhere.

## Role and scope of the Analytics Engine {#sec:ae-role}

### Position in the loop {#sec:ae-position}

The Analytics Engine occupies the second position of the loop. It consumes observations from the Monitoring System of its own agent over the local runtime binding, insight from a provider where its analytics are delegated, or data products from the Data Continuum where its features are drawn from derived artifacts — weather data, the analytics of the core network or other external data among them. It publishes insight to the Decision Engine of its own agent and, where its descriptor exposes a contract, to other agents as a data product or through that contract.

The common deployment places the Monitoring System at the edge and the Analytics Engine at a regional or central tier, which is also where declared accelerators are consumed. That split is permitted where the resulting effective latency class, computed at admission from the declared distribution and the bindings between the capabilities, still meets what the agent's loop requires (@sec:assign).

### Capability declarations {#sec:ae-modes}

In full mode the Analytics Engine performs its analytics end to end. In partial mode it lists the insight types it supports; a partial declaration without its list is rejected at admission, and from then on the list is enforced at the boundary of publication. In delegated mode it consumes insight produced elsewhere, naming the provider and its interface. Without an Analytics Engine the agent acts on insight supplied from outside or on policy alone.

The declaration determines what the agent may publish, independently of how well it reasons. An Analytics Engine that publishes an insight type it did not declare has the insight dropped at the boundary and a conformance fault recorded against the agent, and repeated faults feed the path of downgrade (@sec:lc-states).

## Input quality and model confidence {#sec:ae-quality}

### Two distinct quantities {#sec:ae-two}

Every insight carries two structures of quality, and they are kept apart. The *model confidence* is the model's own expression of uncertainty about its output, produced by the contributed logic. The *input quality* is a statement about the evidence the inference consumed, computed by the Analytics Engine runtime from the envelopes of the observations actually used: the lowest coverage among them, the greatest staleness among them, the identities of the contributing observations, and a derived flag recording whether the input was degraded.

The reason for the separation is that a model cannot report what it cannot know. A model fed telemetry with substantial gaps reports ordinary confidence, because its confidence expresses uncertainty about the relationship it was trained on, and says nothing about whether the evidence it received was complete. Nothing inside the model can distinguish a quiet network from a network whose observations did not arrive. The platform can, because the Monitoring System computed coverage against a resolved scope, and the Analytics Engine runtime reads that computation directly from the envelopes consumed (@fig:aequality). Input quality is therefore always computed by the platform, and an insight published without it is rejected at the boundary of publication.

![The Analytics Engine: model confidence and input quality kept apart, validity stamped by the runtime, and degraded evidence propagated to the Decision Engine](/home/claude/d24v8/figs/ae_quality.png){#fig:aequality width=15.5}

### Downstream consequence {#sec:ae-downstream}

The Decision Engine evaluates input quality independently of model confidence. Where the degraded-input flag is set, the Decision Engine's declared behavior for degraded evidence applies, however confident the model claims to be. A high-confidence insight drawn from degraded evidence is thereby prevented from producing a decision that its evidence did not support.

This is what makes degradation propagate along the loop by construction, whether or not a model notices its own predicament. Coverage computed at the Monitoring System reaches the Decision Engine as a property relevant to the decision, having passed through the Analytics Engine without depending at any point on the model's cooperation.

## Validity, containment and authority {#sec:ae-validity}

### Validity conditions evaluated by machine {#sec:ae-conditions}

Every model declares the conditions under which its output is valid, as conditions over observable input features that a machine can evaluate. They follow the structured form defined for the framework: comparisons and their combinations over named features, in a fixed structure.

The Analytics Engine runtime evaluates them against the consumed observations before inference, and stamps each insight with a validity state: inside or outside the declared conditions. The runtime applies the stamp, so that a model operating outside the conditions its own publisher declared is visible as such to everything downstream, whatever the model reports about itself.

### Containment where verification is out of reach {#sec:ae-containment}

The platform leaves a publisher's claim about the validity of its model unverified, because it has no ground truth against which to verify it and cannot acquire one; a verification the platform cannot perform would be sound in name only. The framework substitutes containment: the claim stands unchecked, while its consequences are bounded, observed and acted on.

Containment has four parts. The runtime stamps the validity state of every insight, so that an inference made outside the declared conditions is always marked as such. An evaluation function tracks each agent's outcomes against its declared objectives, independently of what the agent reports. Divergence between outcome and objective, an objective not met across a whole window of its evaluation (@sec:lc-evaluation), triggers an automatic downgrade of the agent's authority by one state, recorded with the objectives concerned and the evidence of the window, so that it can be audited. And authority once lowered returns only through a decided act on record.

The asymmetry between the two directions is deliberate. Downgrade is automatic, because containment that waits comes too late: an agent whose objective is not met across a whole window spent in its current state is lowered one state without anyone being consulted, from the closed loop with full authority to the closed loop with reduced authority and, after a further whole window not met, to advisory. Advisory is the lowest state a divergence reaches, because an objective can be missed for a cause outside the agent, such as the weather on a radio link or the traffic offered: there the agent stays observed, its intents wait for approval by an approver registered for the domain, and its promotion criteria can raise it again. Among the statuses of an objective, only *not met* lowers authority, and one at risk or of unknown status (@sec:objectives) leaves it as it is. Suspension stays with the causes that @sec:ceilings lists, among them operators and the thresholds on faults that the agent's grant declares and its hosting domain applies.

Restoration is a decision. Authority lowered by a downgrade returns only through a decided act on record, and the passage of time or an interval of good behavior restores nothing by itself. The promotion criteria declared in the agent's grant raise it one state for each whole window in its current state across which the evaluation function finds that they hold; a suspended agent returns through a review, and the reviewer may be a person or the evaluation function itself, restoring authority on declared evidence such as sustained conformance across a declared window. In every case restoration is a decided act with an auditable record behind it.

### The separation of two authorities {#sec:ae-authorities}

The evaluation function holds lifecycle authority: it may lower an agent's authority on divergence, down to advisory, and raise it again, and it recommends any further lifecycle operation, such as the agent's termination, to the orchestrator that applies it (@sec:lc-assurance); it acts between cycles. It leaves individual decisions to the conflict fabric, since a veto of each decision would place a second reasoning entity in the loop. Authority over each decision remains with the conflict fabric.

The two authorities work side by side because they act on different objects at different timescales: one governs a single decision as it is taken, the other governs an agent across many. A downgrade on divergence is decided in the admitting AI/ML domain by the evaluation function and sent as a signed authority record, which the enforced copy applies at once; a downgrade on faults is enacted by the DMO as a change to the registry that takes effect at once in the enforced copy and is then reported to the authority records in the AI/ML domain. Either is applied by the platform at the gate through which intents leave; the agent cannot decline it.

## Model governance {#sec:ae-models}

Each model an Analytics Engine uses is declared with its identity and version, the feature set it requires and the version of that feature set, its validity conditions and its serving mode. A model is bound by its pinned identity and digest, so that the model serving is the model that was admitted, and the binding is checked twice. The activation gate checks every model and the feature set the engine pins — each model the logic loads by its digest, each model served for it by the digest the model registry records for the version served, and the feature set by the version served — and a model the logic loads without a pin in the descriptor fails the check. In operation, a served model is called for its pinned version and every answer is checked against the pin, so that an answer from another version, or from a version recorded with another digest, is refused. An Analytics Engine whose models are served outside the logic, or which pins a feature set, is realized only in a domain that serves them.

The serving mode is declared as either an artifact embedded in the capability or an external endpoint, and the two are contractually equivalent: both produce the same insight schema, and an endpoint additionally declares its measured inference latency. The serving mode follows from the latency class, since a streaming inference endpoint and a batch job behave differently within a loop that has committed to a deadline.

The operations of the model lifecycle — training, retraining, recalibration, validation, promotion and the exchanges with the model registry — are carried out by the AI/ML domain, away from the decision path. For these operations and for the serving of models outside the logic, the framework uses the AI/ML domain's own model registry, pipelines and serving, so that the whole model stack remains the AI/ML domain's. An agent's instantiation asks the AI/ML domain for the pipelines its models need — training, serving and the other operations of their lifecycle, or serving alone where a model needs no training — and the AI/ML domain instantiates them together with the agent. A model being retrained continues to serve until its successor is promoted, and no cycle waits on a training operation. A promoted model enters service as a new generation of the agent, deployed by its orchestrator (Chapter 9).

Inference latency is a mandatory observability metric, emitted by the runtime and measured on every inference. A sustained breach of the agent's effective latency class is a conformance fault: it feeds the path of downgrade and causes the effective class to be lowered in the registry, so that composition and priority logic use the measured figure.

## Insight contract and envelope {#sec:ae-contract}

### Insight schemas carry no actions {#sec:ae-noaction}

An insight schema carries no action identifiers, target configurations, parameter values to be applied or controller references, and admission rejects any insight contract with fields of that shape.

The prohibition is structural. An action expressed as an insight would carry no bounds of an action space, no conflict-resolution policy and no authority envelope, because the Analytics Engine has none to give it. It would be decision authority passed through a capability that holds none, and everything the framework establishes about what an agent may change would be bypassed simply by naming a change as an observation about the world.

Root-cause hypotheses remain permitted. A hypothesis names a cause; choosing the remedy is the Decision Engine's work. The distinction is precisely the boundary between the two capabilities, and it is enforced at the schema.

### The insight contract {#sec:ae-insightcontract}

An insight contract declares what an Analytics Engine publishes: the insight types — listed exhaustively by a partial Analytics Engine — the classes of managed object they concern, the schema of the payload, the observations or data products consumed, the models with their identities, versions, feature sets and serving modes, the validity conditions, the freshness at which a consumer may rely on an insight, and the permitted bindings. A consumer binds against the contract and a pinned range of compatible versions, so that a change in what is published reaches the consumer as a binding fault, before it can change the meaning of what the consumer relies on.

Unlike an observation contract, an insight contract may be carried on a direct binding of the loop as well as over the local runtime and the Data Continuum, because insight is what the Decision Engine of the loop consumes. A contract whose schema carries an action identifier, a target configuration, a parameter value to be applied or a controller reference is rejected at admission, whatever binding it declares.

### The insight envelope and its provenance {#sec:ae-envelope}

Every insight carries an envelope populated by the Analytics Engine runtime, and an insight reaching the boundary of publication without a complete envelope is rejected there. The envelope identifies the insight, the producing agent instance and its version, and the contract under which it is published; states the type of the insight — anomaly, forecast, classification, derived KPI or root-cause hypothesis — the subject it concerns and its payload; names the model and its version; and carries the model's confidence, the input quality, the validity state, whether a declared fallback produced the output, the measured inference latency, the event time, the time of production and the version of the feature set consumed.

Four fields carry the substance of this chapter. Input quality and model confidence stand side by side and are kept as two numbers, because they answer different questions. The validity state records whether the runtime found the input inside the conditions the publisher declared. The fallback flag makes a declared fallback visible as such, so that a consumer knows that the output came from the fallback. And the measured inference latency is what the registry uses to assign the effective latency class, in place of the figure the descriptor declared.

The identity and version of the producing agent and of the model travel with every insight. A consumer of delegated analytics declares the provider versions it accepts as a pinned range, and a provider model or agent version outside that range raises a binding fault at the consumer and triggers the consumer's declared behavior for an unavailable model, leaving its decision behavior unchanged. Without this, an upgrade of a provider's model would change the behavior of every consuming agent with no change to any consumer's own descriptor or version — drift across a boundary of ownership that nothing downstream could detect.

## Declared failure behavior {#sec:ae-failure}

The failure policy of the Analytics Engine declares five responses, and the runtime takes the situations they answer in the order listed, the first response that withholds the insight ending the cycle:

- **to thin input**: the lowest input coverage below which the capability reports that no insight is available, without running the inference;
- **to an unavailable model**, such as the loss of a serving endpoint: reporting that no insight is available, a declared fallback, or the previous model;
- **to drift**: at the least a drift signal, optionally with a fallback or the withdrawal of the insight;
- **to stale input**, input older than the freshness its input flow declares, that freshness bounding the staleness of the Analytics Engine's input in place of a threshold in the failure policy: reporting that no insight is available, lowering the reported confidence, or a declared fallback;
- **to operation outside the model's validity**: reporting that no insight is available, or publishing with the validity flag; silent extrapolation is excluded in every case.

One invariant governs fallbacks: a fallback heuristic runs only where it was declared in advance, and every insight it produces is flagged. An undeclared fallback would be indistinguishable downstream from the model whose place it took, and would change the agent's behavior without changing its contract — exactly the condition the framework exists to prevent.

## Delegated analytics {#sec:ae-delegated}

An analytics delegation may cross domain boundaries, as a data product or through an exposed contract, which distinguishes it from delegations of monitoring and actuation. The reason is that insight carries no authority: consuming a forecast produced in another domain grants the consumer nothing over that domain, whereas consuming an actuation capability would. An agent of the radio access domain that consumes a transport domain's forecast of degradation learns something it could not have observed; its action space is unchanged, and no transport parameter becomes available to it.

A distinction of level follows. An agent that reasons across several domains at once is a global agent, which holds that breadth by construction; a domain agent consuming another domain's insight remains a domain agent, bounded by its own action space. Decisions may be exchanged between domain agents, and such an exchange is a proposal: a decision received from a peer binds nothing and confers no authority over the receiving agent, which remains answerable for what it applies within its own scope. A binding decision across domains is taken by the global agent concerned and reaches the domains through the IDMO's delegations. Authority therefore descends, while knowledge moves freely in every direction.

Three conditions apply to a delegated Analytics Engine. The delegation pins the provider's interface profile together with the ranges of provider and model versions accepted. Admission verifies that the provider's declared subject classes cover the consumer's needs and that the provider's declared freshness meets the consumer's assumptions. And the provider's input quality and validity state are forwarded to the consumer within the insight itself, so that a consumer of delegated analytics weighs the evidence behind an insight on the same terms as an agent that produced it locally.

## Requirements {#sec:ae-reqs}

The requirements of this section apply to every agent that declares an Analytics Engine, in any mode, and to the platform that admits and runs it.

**Insight only**

- **Insight, with action left to decision.** The Analytics Engine shall produce insight only. An insight schema shall carry no action identifiers, target configurations, parameter values to be applied or controller references, and admission shall reject any insight contract that does; root-cause hypotheses remain permitted.
- **Listed insight types enforced at the boundary.** A partial Analytics Engine shall list its insight types. The boundary of publication shall validate every insight against the registered list and schema; an undeclared type shall be dropped and shall raise a conformance fault, and repeated faults shall feed the path of downgrade.

**Trust in every insight**

- **Input quality computed by the runtime.** Every insight shall carry its input quality — the lowest input coverage, the greatest input staleness, the contributing observations and the degraded-input flag — computed by the runtime from the envelopes actually consumed. An insight published without it shall be rejected at the boundary of publication.
- **Input quality evaluated independently of confidence.** The Decision Engine shall evaluate input quality independently of model confidence, and a set degraded-input flag shall trigger its declared behavior for degraded evidence, whatever confidence the model reports.
- **Provenance of every insight.** Every insight shall carry the identity and version of the producing agent and of the model. A consumer of delegated analytics shall declare the provider versions it accepts, and a provider outside that range shall raise a binding fault at the consumer and trigger its declared behavior for an unavailable model.

**Validity and containment**

- **Validity conditions evaluated by machine.** Declared validity conditions shall be conditions over observable input features in the structured form of the framework. The runtime shall evaluate them before inference and stamp each insight as inside or outside them, and only the runtime shall apply the stamp.
- **Containment and automatic downgrade.** An evaluation function shall track each agent's outcomes against its declared objectives, and an objective not met across a whole window of its evaluation, spent in the agent's current state, shall lower the agent's authority one state, from the closed loop with full authority to the closed loop with reduced authority and from there to advisory, the lowest state a divergence reaches, while an objective at risk or of unknown status shall leave authority as it is; the downgrade shall be decided in the admitting AI/ML domain, sent as a signed authority record that the enforced copy applies at once, and applied at the gate through which intents leave. The agent shall have no means to decline it.
- **Separation of lifecycle and per-decision authority.** The evaluation function shall hold lifecycle authority only, and authority over each decision shall remain with the conflict fabric; the two shall act on different objects and at different timescales.

**Governed models**

- **Model governance.** Each model shall be declared with its identity, version, required feature set and version, validity conditions and serving mode, and shall be bound by pinned identity and digest; the activation gate shall check every model and the feature set the engine pins, a model loaded without a pin failing the check, and every answer of a served model shall be checked against its pin; an Analytics Engine with models served outside the logic, or with a pinned feature set, shall be realized only in a domain that serves them. The operations of the model lifecycle shall be carried out by the AI/ML domain, with its own model registry, pipelines and serving, away from the decision path, and the pipelines an agent asks of the AI/ML domain shall be instantiated together with the agent.
- **Measured inference latency sets the effective class.** The runtime shall emit the inference latency as a mandatory metric. A sustained breach of the effective latency class shall be a conformance fault, shall feed the path of downgrade, and shall lower the effective class in the registry.

**Fails as declared**

- **Declared failure behavior and declared fallbacks only.** The failure policy shall declare the responses to thin input, to an unavailable model, to drift, to stale input and to operation outside the model's validity, the response to drift emitting at least a drift signal, and the runtime shall take these situations in that order, the first response that withholds the insight ending the cycle; input shall be stale once it is older than the freshness its input flow declares. Silent extrapolation shall be excluded; a fallback heuristic shall run only where declared in advance, and its use shall be flagged in the insight.

**Delegated analytics**

- **Analytics delegation across domains.** An analytics delegation may cross domain boundaries as a data product or an exposed contract. It shall pin the provider's interface profile and the ranges of provider and model versions accepted; admission shall verify the coverage of subject classes and the freshness; and the provider's input quality and validity state shall travel within each insight. A decision exchanged between domain agents shall be a proposal conferring no authority over the receiving agent.

## Contribution to the UNITY-6G KPIs {#sec:ae-kpis}

The Analytics Engine contributes to the UNITY-6G KPIs as follows.

- **Four management entities deployable in each heterogeneous domain.** It supplies the Analytics Engine of the tuple, replaceable across domains because it holds no authority.
- **Real-time reconfiguration of the IEEE 802.11 and cellular domains within 10 ms, and Open RAN real-time control loops below 10 ms.** Measured inference latency sets the effective class, so a loop below 10 ms is claimed only on a model that serves within it, and the class follows the measured behavior.
- **A 20% lower performance penalty from conflicts.** Lifecycle authority and authority over each decision are kept apart, so evaluation and conflict resolution work side by side.
- **More management tasks resolved locally, and more tenants.** Local analytics with local decision keeps resolution inside the domain, while delegation across domains remains available because insight carries no authority across the boundary.
- **Service recovery below 180 s.** Declared responses to staleness, coverage and drift mean that a degraded model yields a signal that no insight is available, in place of a late and wrong answer.
- **Service availability and continuity at 99.99999%.** Degraded evidence propagates to the Decision Engine by construction, and proactive management rests on forecasts whose validity is evaluated by the runtime before the forecast is relied upon.
- **70% shorter deployment of AI-based algorithms.** A pinned model identity and a declared serving mode let an algorithm be deployed without bespoke integration.
- **Digital-twin-validated AI algorithms that keep time-sensitive operation intact.** Every insight carries the provenance of its agent and model, an input quality computed from the evidence consumed and a validity state stamped by the runtime, so operation outside the declared conditions is recorded as such, which is what allows a validated algorithm to be trusted in time-sensitive operation.
