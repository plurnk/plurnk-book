<a id="sec-perpetual-stew"></a>

# Chapter 2: The Perpetual Stew

<a id="sec-against-compaction"></a>

## 2.1 Against Compaction

At bottom, an LLM is a simple machine: context goes in, tokens come out.
The output is only ever as good as the input.
An agentic operating environment's first priority, then, is protecting the quality of that context—which boils down to three cardinal rules:

1. **Model Ownership.** Deterministic tooling shouldn't hold final authority over the context window.
   The model is in the best position to judge what it needs, what has served its purpose, and what is still missing.
   Writing harness heuristics to guess what belongs in the model's memory inverts how LLM technology actually works.

2. **Addressability.** Model ownership only works if every piece of context has a stable address, giving the model a way to inspect, revisit, and curate its working memory at scale with patterns.

3. **Lazy Previews.** The model needs to know what it can know.
   Addressable preview receipts solve this: when an operation produces five hundred lines of output, the model receives a compact preview with an address and total extent, paging in deeper slices only at its own discretion.

Measured against those three rules, compaction—even the "smart" variety that hands a bloated transcript off to a summarizer model to decide what still warrants attention—is an expensive, lossy disaster.
Even a capable summarizer destroys addressability, leaving no underlying receipt to recover when a seemingly minor detail on line 340 turns out to be load-bearing twenty turns later.
Categorically, no bystander model or deterministic filter can substitute for the principal model itself in judging what matters to the task in front of it.

At the risk of sounding like a therapist, it boils down to trust.
Models that suffer compaction necessarily develop a learned helplessness where they're never really sure if what they're looking at is the ground truth or a summarized and truncated distortion of it.

While benchmarking has been very encouraging, Plurnk trusts the model not to break caching more often than necessary.
Plurnk is making a bet that model curation performs better than harness compaction ([Table 2.1](#tbl-compaction-vs-curation)).
The relative performance of that bet necessarily depends on the model and what the model is attempting to achieve.

| Dimension | Harness Compaction | Model-Owned Curation |
| :--- | :--- | :--- |
| **Authority** | External heuristic or bystander summarizer | The active principal model |
| **Recoverability** | Destroyed once raw turns are overwritten | Underlying URIs stay addressable on demand |
| **Reasoning layer** | Raw monologues accumulate until truncated | Distilled each turn into addressable `note` entries |
| **When context fills** | Silent, lossy rewrite behind the model's back | Explicit refusal until the model clears spent bulk |

<a id="tbl-compaction-vs-curation"></a>
*Table 2.1: Harness compaction versus model-owned curation*

<a id="sec-simmering-the-stew"></a>

## 2.2 Simmering the Stew

Think of a medieval perpetual stew: a pot kept simmering on the hearth indefinitely, where fresh ingredients go in, spent bones get fished out, and the reduced stock grows richer over weeks instead of getting dumped down the drain every night.
In the lineage of Smalltalk's persistent live image, a Plurnk session treats context the same way—`plurnk-service` never compacts the pot behind the model's back.

Instead, Plurnk relies on one operating rule, while everything else about plurnky behavior is revealed progressively through its tools and skills.
That single rule exists because the model is expected to own every token of its context—including its chain of reasoning:

```text
YOU MUST distill and persist EVERY new conclusion, finding, and plan into notes in parallel tool calls every turn.
```

Conventional harnesses pass raw reasoning traces from one turn to the next as the model's ongoing "thinking" about the task.
That reasoning layer soon succumbs to the exact same bloat as the rest of the transcript: reasoning tokens pile up until truncated or summarized, typically requiring a sidecar model to reason about the reasoning—thinking hard about which thoughts the thinking model ought to keep thinking about.

In Plurnk, any conclusions, findings, or plans the model fails to `note` evaporate when the turn settles.
A `note` becomes a first-class, addressable artifact in regular context rather than an unfiltered monologue trapped in a shadow realm of raw reasoning.
The obvious risk is that a model won't take enough notes—hence the aggressively worded singular commandment sitting at the very top of every packet.

Under this discipline, the model decides for itself what stays in the pot: reading wide, boiling durable insights down into `note` entries, and retiring spent receipts and stale notes once their value has been extracted ([Chapter 5: *The Plurnk Primitives*](../part-2-paradigms/05-the-plurnk-primitives.md#sec-plurnk-primitives)):

```js
plurnk.read({ path: "merit-badges/camping.md" }) // <1>
// -> log:///1/2/1/read (preview: lines 1..40 of 412)

plurnk.note({
  text: "Camping Req 9b requires two conservation or trail-work nights; patrol cooking counts separately under Req 4b."
}) // <2>
plurnk.kill({ path: "log:///1/2/1" }) // <3>
```
1. Unscoped reads land as a compact preview receipt at a `log:///` address rather than dumping all 412 lines into active memory.
2. Once the model inspects the slice it needs, it distills the durable rule into an addressable `note`.
3. In parallel, it retires the spent `log:///` receipt so raw reference bulk never lingers in the pot.

That is an extra responsibility for the model, and one that should never be abdicated.
When context fills up, the runtime doesn't "help" by compacting—it simply refuses to admit new bulk until the model clears room for it.

<a id="sec-boiling-the-pot"></a>

## 2.3 Boiling the Pot

Once the model owns its memory, figuring out what matters stops being the runtime's job—and just as importantly, it stops being the application developer's job too.
Entire categories of agentic plumbing simply evaporate.

With Funishments ([§1.3 (*Meet Funishments*)](01-overview.md#sec-meet-funishments)), we will stress-test that claim by throwing a household's worth of real life at Plurnk without bolting on RAG pipelines, writing custom salience filters to guess what matters, or sweeping away expired to-do items behind the scenes.
Can even a modest local model juggle hundreds of recurring and one-off responsibilities, step into **Scoutmaster Gookie**'s boots with full command of every merit-badge program, and keep winning over weeks and months—growing sharper with time instead of dumber?

We're going to find out.
