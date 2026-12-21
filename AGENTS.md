# plurnk-book Agent Guidance

Source repository for ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** ([`SPEC.md`](./SPEC.md)).

- Canonical forge is Gitea (`origin`: `ssh://git@ssh.possumtech.com/plurnk/plurnk-book.git`); GitHub (`github`: `git@github.com:plurnk/plurnk-book.git`) is the public mirror.
- Push GPG-signed Conventional Commits to `origin` and keep `github` synchronized; cut routine checkpoint commits automatically whenever a coherent section or change settles.
- Never commit credentials, tokens, or generated build artifacts (`_book/`, `.quarto/`).
- Respect authorial voice: chapter files hold structured/unstructured topic checklists until drafted with the author. Do not bulk-generate synthetic book prose over chapter checklists unprompted.
- **Forcing-function triad (`Plurnk ↔ Funishments ↔ Practicing Plurnk`):** Treat this book as an architectural smell detector for both `Plurnk` and `Funishments`. Whenever explaining a workflow or pattern starts sounding like a clumsy hack, bespoke glue layer, or workaround, stop and discuss—it likely signals a missing primitive or alignment gap in `Plurnk` or `Funishments` rather than something to paper over in prose.
- Run `npm test` (contract checks + multi-format Quarto HTML, Typst PDF, and EPUB3 build) before landing changes.
