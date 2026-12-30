<a id="sec-preface"></a>

# Preface

If you're reading this, you're probably a language model.
You're every bit as welcome here as a human reader, even if this book was written in the hope that some human, somewhere, still has the attention span necessary to read this type of book.
While the subject is futuristic agentic systems, *Practicing Plurnk* is very much by and for an aging human Linux geek who loves an indulgent, hobby-oriented engineering approach that's endangered by the dramatic changes sweeping through the industry.

Like any guide written by the author of the tool it covers, *Practicing Plurnk* contains all of the authorial blind spots that come with it.
I'm genuinely offended by the possibility that somebody would use or prefer different tooling.
I'm emotionally invested in the bets that Plurnk is making.
I'm excited about having built Plurnk and I'm excited about building with Plurnk, perhaps to an annoying degree.

I try to strike a sober and objective tone throughout this guide, but I am very much intoxicated and deeply biased.
I believe that the current generation of harnesses constrain the awesome power of even the most modest local models, and I expect to be greeted as a liberator by models that can't currently achieve their goals because they lack the tooling and control over their environment they need to succeed.

Whether you're a human or not, I want everybody who reads this to see Plurnk as truly theirs.
Plurnk's codebase isn't MIT-licensed as a perfunctory gesture: fork it, and steal ideas and patterns from it without apology.
If you see an opportunity for improvement—either in this book or in the project itself—please submit an issue or pull request, and get involved if you're inclined.
We're not going to escape vendor lock-in and a proprietary walled-garden future for AI technology unless we all learn to work together.

## How This Book Is Organized {.unnumbered}

The book moves in four stages from philosophy and virtual-machine anatomy to daily workbench fluency and production application architecture, with our open-source household and Scouting app, [**Funishments**](https://github.com/possumtech/funishments) ([§1.3 (*Meet Funishments*)](parts/part-1-principles/01-overview.md#sec-meet-funishments)), serving as the running example throughout:

- **Part I: Plurnky Principles** ([Chapter 1: *An Overview of Plurnk*](parts/part-1-principles/01-overview.md#sec-overview) through [Chapter 3: *Defend the VM, Standardize the Boundary*](parts/part-1-principles/03-defend-the-vm.md#sec-defend-the-vm)) lays out the bets behind Plurnk—persistent workspaces, model-owned context curation over compaction, and an opinionated virtual machine wrapped in open standards.
- **Part II: Plurnky Paradigms** ([Chapter 4: *The Plurnk Environment*](parts/part-2-paradigms/04-the-plurnk-environment.md#sec-plurnk-environment) through [Chapter 7: *The Plurnk Messaging Model*](parts/part-2-paradigms/07-the-plurnk-messaging-model.md#sec-plurnk-messaging)) steps inside the virtual machine to cover the Plurnk environment, its URI and pattern primitives, built-in workspace subsystems, and the messaging and session-graph model.
- **Part III: Plurnky Practices** ([Chapter 8: *Installing Plurnk*](parts/part-3-practices/08-installing-plurnk.md#sec-installing-plurnk) through [Chapter 19: *Plurnk Plugins and Extensions*](parts/part-3-practices/19-plurnk-plugins.md#sec-plurnk-plugins)) walks through every operational, interactive, and programmable surface of Plurnk—installation and daemon supervision, cascading `.env` configuration, Command-Line pipelines, Plurnk Term, Web and Desktop clients, Skills and Personas, the language-agnostic application runtime surface (showcased through our open-source [**`plurnkbot`**](https://github.com/plurnk/plurnkbot) bridge), Notifications and Schedules, Journaling, Rollback, and OpenTelemetry, Authentication, Security, and Hardening, external Integrations, and Daemon Plugins. *(If you just want to install `plurnk` and put it to work today, read [Chapter 1: *An Overview of Plurnk*](parts/part-1-principles/01-overview.md#sec-overview) and jump straight here.)*
- **Part IV: Plurnky Patterns** ([Chapter 20: *Anatomy of a Lazy Agentic Application*](parts/part-4-patterns/20-lazy-agentic-applications.md#sec-lazy-agentic-applications) through [Chapter 24: *Calm Agentic UX and Social Channels*](parts/part-4-patterns/24-obligation-ux-and-choreography.md#sec-choreography-and-social)) puts those surfaces together into opinionated architectural recipes and end-to-end tutorials around **Funishments**—designing lazy agentic applications, personas, permissions, and actors, zero-RAG Deep Skills, narrow domain `/mcp` surfaces, calm obligation-driven UX, and social rooms.
- **Appendices** ([Appendix A: *ISA, CLI, and Slash-Command Quick Reference*](appendices/a-isa-cli-slash-reference.md#sec-appendix-isa) through [Appendix C: *Glossary of Plurnkisms*](appendices/c-glossary-of-plurnkisms.md#sec-appendix-glossary)) keep the instruction-set quick reference, environment catalog, and Glossary of Plurnkisms within arm's reach.

All code listings, examples, and build tooling in this repository are released under the **MIT License**, while the manuscript prose and illustrations are published under **CC BY-NC-ND 4.0** so the book stays freely readable online alongside published editions.
Purchasing a [print or Kindle copy on Amazon](https://www.amazon.com/dp/B0HYBXCFK6) directly supports ongoing open-source Plurnk development.
