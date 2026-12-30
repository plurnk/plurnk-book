# Part I: Plurnky Principles

Architectural philosophy: why stochastic intelligence needs an agentic operating environment, self-curated Perpetual Context over lossy transcript compaction, and defending the virtual machine while standardizing outer protocol boundaries.

## Chapters in This Part

| Chapter | File | Sections | Figures / Tables |
| :--- | :--- | :--- | :--- |
| [**Chapter 1: An Overview of Plurnk**](01-overview.md#sec-overview) | `01-overview.md` | [§1.1 Leading the Target](01-overview.md#sec-leading-the-target)<br>[§1.2 Persistent Plurnking](01-overview.md#sec-persistent-plurnking)<br>[§1.3 Meet Funishments](01-overview.md#sec-meet-funishments) | 1 fig · 0 tbl · 2 listings |
| [**Chapter 2: The Perpetual Stew**](02-perpetual-stew.md#sec-perpetual-stew) | `02-perpetual-stew.md` | [§2.1 Against Compaction](02-perpetual-stew.md#sec-against-compaction)<br>[§2.2 Simmering the Stew](02-perpetual-stew.md#sec-simmering-the-stew)<br>[§2.3 Boiling the Pot](02-perpetual-stew.md#sec-boiling-the-pot) | 0 fig · 1 tbl · 2 listings |
| [**Chapter 3: Defend the VM, Standardize the Boundary**](03-defend-the-vm.md#sec-defend-the-vm) | `03-defend-the-vm.md` | [§3.1 Muscle, Not Fat](03-defend-the-vm.md#sec-bitter-lesson-vm)<br>[§3.2 Open Standards at the Surface](03-defend-the-vm.md#sec-open-standards-surface)<br>[§3.3 Standing on Unix Bedrock](03-defend-the-vm.md#sec-unix-bedrock) | 0 fig · 1 tbl · 0 listings |

## Chapter Abstracts

### [Chapter 1: An Overview of Plurnk](01-overview.md#sec-overview)

You can't strike a moving target by aiming directly at it. When I started building Plurnk, agentic development was clearly the target, but it was moving faster than anything in the history of software. To build an environment that wouldn't be obsolete on arrival, I had to lead the target—aiming somewhere far afield, fiercely opinionated, and bordering on the absurd.

### [Chapter 2: The Perpetual Stew](02-perpetual-stew.md#sec-perpetual-stew)

At bottom, an LLM is a simple machine: context goes in, tokens come out. The output is only ever as good as the input. An agentic operating environment's first priority, then, is protecting the quality of that context—which boils down to three cardinal rules.

### [Chapter 3: Defend the VM, Standardize the Boundary](03-defend-the-vm.md#sec-defend-the-vm)

Applied to agentic tooling, Rich Sutton's *Bitter Lesson*—that general methods scaling with intelligence inevitably outrun clever hand-coded domain tricks—is usually read as a mandate to build the thinnest possible harness. In the popular imagination, the harness will simply wither away like the state after a Communist revolution. Plurnk rejects that conclusion in favor of what looks, at first glance, like a deliberately "fat" runtime.
