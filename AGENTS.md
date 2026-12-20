# plurnk-book Agent Guidance

Source repository for ***Practicing Plurnk: Building Agentic Solutions with Plurnk*** ([`SPEC.md`](./SPEC.md)).

- Canonical forge is Gitea (`origin`: `ssh://git@ssh.possumtech.com/plurnk/plurnk-book.git`); GitHub (`github`: `git@github.com:plurnk/plurnk-book.git`) is the public mirror.
- Push GPG-signed Conventional Commits to `origin` and keep `github` synchronized; cut routine checkpoint commits automatically whenever a coherent section or change settles.
- Never commit credentials, tokens, or generated build artifacts (`_book/`, `.quarto/`).
- Respect authorial voice: chapter files hold structured/unstructured topic checklists until drafted with the author. Do not bulk-generate synthetic book prose over chapter checklists unprompted.
- Run `npm test` (contract checks + multi-format Quarto HTML, Typst PDF, and EPUB3 build) before landing changes.
