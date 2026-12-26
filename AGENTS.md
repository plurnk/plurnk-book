# plurnk-book Agent Guidance

Source repository for ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** ([`SPEC.md`](./SPEC.md)).

- Canonical forge is Gitea (`origin`: `ssh://git@ssh.possumtech.com/plurnk/plurnk-book.git`); GitHub (`github`: `git@github.com:plurnk/plurnk-book.git`) is the public mirror.
- Push GPG-signed Conventional Commits to `origin` and keep `github` synchronized; cut routine checkpoint commits automatically whenever a coherent section or change settles.
- Never commit credentials, tokens, or generated build artifacts (`_book/`, `.quarto/`).
- Respect authorial voice: chapter files hold structured/unstructured topic checklists until drafted with the author. Do not bulk-generate synthetic book prose over chapter checklists unprompted.
- **User perspective, never internals inside-baseball:** Write for a reader *using* Plurnk, not rebuilding it from `SPEC.md`. Never leak internal library dependencies (`pi-tui`), internal container/DOM IDs (`#live`, `#status`), internal RPC method names (`session/resume`, `entry.read`, `op.exec`) outside SDK/runtime chapters, or author-to-agent meta-rationale into book prose.
- **Calm authority over competitor finger-pointing:** Protect the opinionated philosophical contrasts and humor in Part I (and Ch. 6), but never open technical chapters with repetitive *"Most other tools/harnesses suck at X, whereas Plurnk..."* strawmen; motivate designs directly or warn gently against concrete architectural failure modes.
- **Forcing-function triad (`Plurnk ↔ Funishments ↔ Practicing Plurnk`):** Treat this book as an architectural smell detector for both `Plurnk` and `Funishments`. Whenever explaining a workflow or pattern starts sounding like a clumsy hack, bespoke glue layer, or workaround, stop and discuss—it likely signals a missing primitive or alignment gap in `Plurnk` or `Funishments` rather than something to paper over in prose.
- Run `npm test` (contract checks + multi-format Quarto HTML, Typst PDF, and EPUB3 build) before landing changes.
