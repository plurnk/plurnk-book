<a id="sec-overview"></a>

# Chapter 1: An Overview of Plurnk

<a id="sec-leading-the-target"></a>

## 1.1 Leading the Target

You can't strike a moving target by aiming directly at it.
When I started building Plurnk, agentic development was clearly the target, but it was moving faster than anything in the history of software.
To build an environment that wouldn't be obsolete on arrival, I had to lead the target—aiming somewhere far afield, fiercely opinionated, and bordering on the absurd.

What does agentic development actually look like today?
Is the endgame really a chatbot wrapper around a model with shell permissions bolted on?
That first-generation recipe works surprisingly well—not because the chat wrapper is right, but because dropping into `sh` hands the model fifty years of Unix's composable, accretive tooling.

Plurnk rests on several strong convictions, chief among them this: models deserve an operating environment built around stochastic intelligence, not one inherited from human operators typing at 1970s Unix teletypes and minicomputers.
For the first principles of the Unix philosophy to survive the agentic era, they have to be refactored into a radically different substrate.

To the untrained eye, Linux looks like a bare command prompt rather than an IDE; Plurnk looks like another agentic chat harness rather than an agentic operating environment and virtual machine.
Give a model the right principles, paradigms, practices, and patterns, and its work begins to compound in ways first-generation harnesses simply cannot reach.

What does that look like in practice?
It means giving the model one unified URI address space for every resource, one coherent instruction set for reading and mutating that space, and one pattern meta-notation for querying and transforming it at scale ([Chapter 5: *The Plurnk Primitives*](../part-2-paradigms/05-the-plurnk-primitives.md#sec-plurnk-primitives))—then letting the model use those same primitives to curate its own context ([Chapter 2: *The Perpetual Stew*](02-perpetual-stew.md#sec-perpetual-stew)) instead of having its memory compacted from the outside.
That is the core of Plurnk: a **P**attern-**L**ookup **U**niversal **R**esource **N**etwor**k**.

That core is the virtual machine—the environment the model actually inhabits.
The rest of the Plurnk ecosystem bridges that opinionated engine to the two worlds outside it: the open protocol standards where modern tools and agents meet, and the developers and end users building and living with agentic software.

<a id="sec-persistent-plurnking"></a>

## 1.2 Persistent Plurnking

Plurnk runs as a background service, `plurnk-service`, that clients connect to (conventionally on port `1066`).
It is designed to stay up as a persistent daemon, though the `plurnk` client will quietly spin up its own local daemon if it can't find one running.
Type `plurnk` in a project directory and you land at a straightforward interactive prompt—without any fanfare announcing that you are actually attached to a durable *session* inside a *workspace* inside a persistent agentic operating environment.

Once Plurnk is installed ([Chapter 8: *Installing Plurnk*](../part-3-practices/08-installing-plurnk.md#sec-installing-plurnk)), the `plurnk` client behaves like a standard shell filter ([Chapter 10: *Command-Line Plurnk*](../part-3-practices/10-command-line-plurnk.md#sec-command-line-plurnk)) when invoked with arguments or standard input, and opens interactive Plurnk Term ([Chapter 11: *Terminal Plurnk*](../part-3-practices/11-terminal-plurnk.md#sec-terminal-plurnk)) otherwise:

```bash
plurnk "What is the Scout Oath?"
```

When you run that command, `plurnk` doesn't hoard conversation state inside your terminal process; it sends the prompt over the Agent Client Protocol v2 (`ACPv2`) to `plurnk-service` at `http://localhost:1066/acp`.
Every surface of the daemon lives on port `1066`:

- `/acp` — Agent Client Protocol v2 (`ACPv2`) for CLI calls, Plurnk Term, editors, and external applications
- `/mcp` — Inbound Model Context Protocol endpoint (Plurnk is an MCP server in its own right, not just an MCP client)
- `/notifications` — Server-Sent Events (SSE) Watch stream for monitoring live workspace and session activity
- `/` — `plurnk-web`, the built-in browser and installable PWA workbench

Most of the time you don't need to think about that plumbing—until you open `http://localhost:1066/` in a browser to pick up work in Plurnk Web, or connect `plurnkbot` to the daemon so every private Telegram group you add your bot to becomes a live agentic workspace you can steer from your phone.

Notice those two nouns that keep surfacing: *workspace* and *session*.
In a first-generation chat harness, a conversation is just an ephemeral transcript pointed at a working directory; close the process and the room disappears.
Plurnk splits persistent agency into two distinct layers on the daemon.
A **workspace** is the shared place: usually anchored to a project folder, it owns the indexed resource tree, shared MCP servers, skills, personas, schedules, and configuration.
Inside a workspace live one or more **sessions**—durable, addressable threads of agency, each with its own execution loop and self-curated working memory ([Figure 1.1](#fig-daemon-topology)).

<a id="fig-daemon-topology"></a>

```mermaid
flowchart LR
  subgraph Clients["Stateless Surfaces"]
    CLI["plurnk CLI & Term"]
    Web["Plurnk Web (/)"]
    Bot["plurnkbot"]
    App["Funishments App"]
  end

  subgraph Daemon["plurnk-service (:1066)"]
    Ports["/acp · /mcp · /notifications"]
    subgraph WS["Workspace"]
      S1["session1"]
      S2["scoutmaster"]
    end
    Ports --> WS
  end

  CLI & Web & Bot & App --> Ports
```

*Figure 1.1: Stateless clients and applications connect over port 1066 to durable workspaces and sessions inside plurnk-service.*

That two-layer split makes everyday Unix composition and persistent interactive work play together naturally.
Launch `plurnk` bare inside a repository and Plurnk Term attaches to that folder's workspace and resumes your default `session1`.
Run a pipeline in another terminal pane and `plurnk` executes a clean one-shot session inside that same already-indexed workspace without cluttering your interactive thread—or pass `--workspace` and `--session` to aim a shell command, terminal, and browser tab at the exact same conversation:

```bash
git diff | plurnk "Check this Tenderfoot deck patch against SPEC.md"
plurnk --session="scoutmaster" "Which rank requirements still need lessons?"
```

Because every client—CLI, Term, Web, `plurnkbot`, or an editor speaking `ACPv2`—is just a stateless window onto `plurnk-service`, provider API keys, MCP connections, and working memory belong to the daemon rather than to any terminal tab.
Close your laptop, disconnect mid-turn, or hop from a shell session to a phone browser, and the mind on the other end is still standing in the same room—with its curated context intact rather than wiped on exit or compacted into mush.

By closely tracking the latest emerging agentic standards, Plurnk integrates with your meta-harness, can be called by your other agents, and slides right into the standard interfaces of your existing agentic pipelines and runtimes.
A settling community with settling standards is already taking shape, and Plurnk strives to align with it rather than introducing yet another bespoke, proprietary interface to contend with.

<a id="sec-meet-funishments"></a>

## 1.3 Meet Funishments

Second only, perhaps, to building yet another agentic harness, a popular vibe-coding pastime is building yet another to-do list.
The first thing I started building with Plurnk was a family to-do list—**Funishments**—for doling out chores and daily responsibilities among my wife, my daughters, and me.

Unlike most weekend to-do apps, Funishments kept compounding instead of collapsing under its own context.
Today it is an agentic web application that tracks daily responsibilities, runs my consulting practice, homeschools our children, and delivers high-level household reporting to my wife.
Inside it lives **Scoutmaster Gookie**, an embedded Plurnk persona running inside a shared household workspace—leaning on Plurnk's native workspace actors, recurring obligation schedules, and `/acp` streams while wielding narrow domain tools over `/mcp` to author interactive lessons and reward progress without ever touching raw database state.

Funishments is free and open source ([github.com/possumtech/funishments](https://github.com/possumtech/funishments)), and it serves as our running example throughout this book because it was both built *with* Plurnk ([Chapter 11: *Terminal Plurnk*](../part-3-practices/11-terminal-plurnk.md#sec-terminal-plurnk)) and built *on* Plurnk ([Chapter 20: *Anatomy of a Lazy Agentic Application*](../part-4-patterns/20-lazy-agentic-applications.md#sec-lazy-agentic-applications)).
It shows what happens when an operating environment solves the hardest headaches of agentic software at the root: discovery, orientation, and memory become stochastic considerations, not plumbing problems.
