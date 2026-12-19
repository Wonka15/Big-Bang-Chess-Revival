# Copilot instructions

Follow the repository-wide instructions in `/AGENTS.md` before making changes.

Project-specific reminders:
- Read `README.md` and `docs/BEGINNER_GUIDE.md` before substantial work.
- Rust in `engine/` is the authoritative chess rules engine; do not duplicate chess legality in JavaScript.
- `pkg/` is generated WebAssembly output; rebuild it rather than editing it manually.
- Keep changes modular, mobile-friendly, accessible, and understandable to junior developers.
- Use the 🟩 / 🟦 / 🟪 comment conventions when an explanation genuinely helps.
- Add or update tests and report only checks actually run.
- Work on a feature branch and submit a pull request; do not push directly to `main`, merge, deploy, or publish without owner approval.
- Never place tokens, credentials, private keys, or signing secrets in the repository.
