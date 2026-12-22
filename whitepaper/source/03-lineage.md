<!-- fw8 -->
# Lineage and state of the art {#sec:lineage}

The four-capability structure at the center of this framework comes from earlier work on the management of fifth-generation networks, where it was devised to address a problem that had become unavoidable: the management systems of a network were failing to scale with the network itself.

Being explicit about that inheritance matters, because several positions this framework takes look like preferences and are in fact consequences. A proposal to place a central arbiter over the decision layer, for instance, amounts to the architecture the pattern was created to replace.

## The problem that produced the pattern {#sec:problem}

Conventional management gathers information centrally, reasons about it centrally, and issues instructions outward. Each of those steps becomes more expensive as the managed system grows, and the growth in question was far from incremental. Network slicing multiplied the number of independently managed entities, virtualization multiplied the things that could change, and the timescales on which decisions were expected shortened at the same time. A single management system observing everything and deciding everything was on a trajectory that ended in it becoming the bottleneck of the network it was meant to optimize.

The response was to embed management within the managed entities themselves. Each entity would carry its own observation, its own analysis, its own decision making and its own means of acting: a complete closed loop, local to the thing it managed, operating at its own timescale.

That decomposition is the origin of the four capabilities this framework describes. MonB5G, funded under Horizon 2020 (grant agreement 871780), defined them as a Monitoring System, an Analytics Engine, a Decision Engine and an Actuator, composing a closed management loop distributable across managed network components, and established that distributed, AI-driven closed loops are viable and scalable at the scale of network slicing.

## What is inherited {#sec:inherited}

Four positions in this framework follow directly from that origin.

- **Decisions stay distributed.** The pattern exists because centralization did not scale, and a central decision engine coordinating the decentralized loops would undo the reason for having them. Coordination between domains is achieved through delegation and mediation (Chapters 6 and 10).
- **Raw high-rate observation stays in the domain that produced it**, while summaries, features and derived products travel. The traffic saved by keeping raw telemetry local was part of what the decomposition was for, and the scalability argument holds only while observation stays distributed (Chapters 4 and 8).
- **The relationship between management levels is delegation.** Higher layers set objectives and bounds, and the domains act within them on the fast loop. A hierarchy in which the upper layer issued binding instructions to equipment would amount to a central controller with extra steps (Chapters 3 and 10).
- **The cost of every guardrail is accounted for.** The attention this framework pays to where its guardrails cost time, formalized as the cost classes of Chapter 12, comes from the same source. A guardrail placed on the per-decision path partially re-centralizes control, so its cost class is normative. A pattern adopted to relieve a scalability bottleneck must be implemented without creating a new one.

## The extension: from tuple to agent {#sec:tupleagent}

What this framework adds is the step from a management tuple to an agent, and it is a larger step than the vocabulary suggests.

In its original form the tuple was a structure for organizing management functions. The decision capability held logic that had been designed, reviewed and deployed by the party responsible for the entity it managed, and the safety of the arrangement rested on that logic being sound. Boundaries could be assumed, because a trained model has an implicitly bounded output space and the party who trained it was the party deploying it.

UNITY-6G builds for different conditions. The intelligence occupying these capabilities arrives from many contributors, whose internals remain their own, addressing objectives declared at instantiation, using techniques that range from trained models through optimizers and digital twins to language-model agents reasoning in natural language.

An agent in this framework is therefore three things the tuple was not. It is instantiated against a declared objective. It carries declared authority, control scope and failure behavior. And its reasoning stages are open as to technique.

### Technique neutrality {#sec:neutral}

An Analytics Engine or a Decision Engine may be realized by classical machine learning, whether supervised, reinforcement or statistical, which is the inherited case. It may be realized by language-model or foundation-model reasoning, including tool use and multi-step planning. It may be deterministic or rule-based logic, an optimization solver, or digital-twin evaluation. Or it may be any hybrid of these.

The framework holds identically across all of them, and this is what AI-native means in this document: the architecture assumes autonomous, AI-driven reasoning as the normal case and is built to contain it safely, whether or not a given component contains a model.

### Why the role contracts are load-bearing {#sec:loadbearing}

Technique neutrality is what forces everything else. A language-model agent has no bounded output space by construction; inspection of it cannot produce one, and an assurance from its contributor cannot substitute for one.

If such a technique is to hold authority over a live network, and the ambition of UNITY-6G requires that it can, then the bounding must come from outside the technique. Constraining the Decision Engine's output to the registered action space is what makes a generative Decision Engine admissible at all. Approval outside the agent contains reasoning whose internal justification cannot be audited line by line. Structured rationale is a floor of provenance precisely because interpretability cannot be demanded uniformly across such heterogeneous techniques. And the four-outcome vocabulary of actuation, with its mandatory read-back, ensures that a confidently worded but wrong decision is reported for what it achieved.

These conditions are what allow a technique without bounded output to be given real authority. The guardrails are therefore the enabling condition for agentic operation, built into it from the start.

### Consequence for the model domain {#sec:modeldomain}

Because technique is open, models are a concern of the platform. The lifecycle of models — training, retraining, versioning, serving, evaluation, promotion and withdrawal — together with the data pipelines that feed it, is part of the architecture, with defined relationships to the roles that consume it (Chapter 5).

## What this framework claims as new {#sec:adds}

The prior work established that distributed closed loops are viable and scalable. The question it left open is what arises when many independently authored loops, supplied by different contributors, share the same transport and the same infrastructure. That question is this framework's subject, and four contributions follow from it.

The first is **multi-tenant admission**. The original pattern assumed that the party deploying a loop was the party that built it. This framework is a platform on which independent contributors are admitted, at authorities the platform determines, with their declarations checked against evidence. It is flexible in what may be declared and strict in requiring that it be declared and in holding the contribution to it (Chapters 3 and 9).

The second is **mediation between independently reasoning loops**. The inherited pattern distributed decision making and left open what happens when distributed decisions interact. Where two agents reason correctly in their own domains and their actions conflict, the information needed to see the conflict exists in neither of them. The architecture work of UNITY-6G names this gap directly, observing that agentic conflict handling needs operational guardrails for safe, deterministic enforcement in real networks. This framework contributes the agent-side contract and the guardrails that make external mediation binding: approval outside the agent, a fixed vocabulary of verdicts and a token checked at actuation (Chapters 6 and 10).

The third is **verified actuation and honest assurance**. An acknowledgement is a claim to be verified, an unknown outcome is a state to be resolved before any retry, and unverified and unresolved actions appear in assurance in their own right. This discipline is what allows the platform to report on outcomes as well as on activity (Chapters 7 and 9).

The fourth is the **extension of the whole construct to sixth-generation wireless transport**, where the managed resource is the radio link itself as well as the virtualized slice, together with the recursive application of the tuple to the management hierarchy, so that coordination between domains is governed by the same disciplines as action within them (Chapters 3 and 10).

## Relation to existing practice {#sec:standards}

This framework is deliberately confined to the practice of the relevant standards bodies, and it is worth stating where it sits relative to each.

The closed-loop automation levels and the intent-driven management interfaces of 3GPP supply the management vocabulary to which this framework binds. The operational states of the service lifecycle are adopted directly, as is the framing of service-level assurance.

The open radio access network architecture supplies the timescale separation that this framework adopts for its latency classes, and the pattern of policy guidance between the non-real-time and near-real-time controllers is the precedent for the action envelopes of @sec:envelopes. The framework's actuation bindings target the standard interfaces of that architecture.

The framework goes beyond both in the multi-tenancy of the intelligence itself. Neither body currently specifies how an operator admits a decision-making component built by a third party, bounds what it may reach, mediates between several such components acting at once, and reports honestly on whether their actions took effect. These are the questions this framework answers, in the vocabulary of those standards.

## The standing of this framework {#sec:standing}

The conceptual architecture of UNITY-6G leaves each managed service free to be realized in the way that suits it. Services defined conventionally, without tuples and without the agentic construct, are legitimate within it and coexist with agent-based services in the same deployment, and they continue to do well what they already do well.

The claim is about capability. The agentic construct is what the architecture requires in order to be AI-native in substance, and to host the concepts that distinguish a sixth-generation system: autonomous loops operating at machine timescales, contributed intelligence of any technique holding real authority over live infrastructure, coordination between agents that reason independently, and assurance that speaks to outcomes achieved.

These capabilities lie beyond the reach of conventional service management. The architecture adopts the construct where they are wanted, and adopting it entails the full set of contracts and guardrails that this document specifies.
