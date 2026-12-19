# Multi-Agent and LLM Development Guide

This guide explains how to let different AI coding agents work on Big Bang Chess Revival safely. The repository's `AGENTS.md` is the shared instruction contract; this document explains connection and permissions.

## 1. What "connect" means

There are two separate capabilities:

- **Read access:** an agent can inspect the public repository, clone it, and read its files. Because this repository is public, an LLM with GitHub or public Git access can generally do this without being granted write permission.
- **Write access:** an agent can create branches, push commits, or open pull requests only after the repository owner authorizes it. This is controlled by GitHub collaborator/team permissions, a GitHub App installation, or the AI provider's secure GitHub connection.

Adding `AGENTS.md` does not itself grant access or connect an LLM account. It gives authorized agents consistent project instructions.

## 2. Supported connection patterns

The exact menus vary by provider and may change. Use each provider's official GitHub connection or repository-cloning instructions.

### Local coding agents (for example, Claude Code or other terminal agents)
1. Install the agent using its official documentation.
2. Clone this repository: `git clone https://github.com/Wonka15/Big-Bang-Chess-Revival.git`.
3. Open the cloned folder in the agent's workspace.
4. Confirm the agent reads `AGENTS.md` (and any provider-specific instructions).
5. For write access, authenticate to GitHub using the provider's supported secure flow or Git Credential Manager. Never paste a token into a chat or source file.

### Hosted agents (for example, GitHub Copilot coding agent or other cloud agents)
1. Connect the agent to GitHub using its official GitHub App/OAuth authorization flow.
2. Select this repository explicitly.
3. Grant only the repository permissions the agent needs. Prefer branch/PR-based changes and review every proposed permission.
4. Confirm the agent can open a branch or pull request before assigning substantial work.

### ChatGPT / Codex and other LLM tools
Use the GitHub integration or coding-agent connection offered by that product, if available in the user's plan and region. Select `Wonka15/Big-Bang-Chess-Revival` and authorize it through the product's own secure UI. Availability and supported write actions differ by product. A chat model that can read a public GitHub URL is not necessarily authorized to push commits.

## 3. Recommended GitHub permission model

- Public read access is sufficient for browsing and analysis.
- Give write access only to trusted agents that need to create branches or pull requests.
- Avoid granting repository administration, secrets management, or organization-wide access to coding agents.
- Require pull requests and human review before merging to `main`.
- Keep production deployment and release publishing under owner control.
- Revoke an agent's GitHub App or collaborator access when it is no longer needed.

## 4. Parallel agent coordination

Assign each agent a separate task and branch. Example:
- `agent/docs-cleanup`
- `agent/mobile-accessibility`
- `agent/rust-engine-tests`

Before editing, each agent must fetch the latest `main`, inspect recent commits, and check for overlapping work. Agents should not independently rewrite the same core files. Use pull requests to coordinate and resolve conflicts.

## 5. Project-specific guardrails

All agents must follow `AGENTS.md`. In particular:
- Rust owns chess legality and game state.
- Never hand-edit generated `pkg/` WebAssembly output.
- Preserve phone/tablet touch support and desktop behavior.
- Keep beginner-friendly explanations and the 🟩 / 🟦 / 🟪 comment conventions.
- Do not copy proprietary assets from the original commercial game.
- Do not claim tests, builds, or deployments succeeded unless they were actually verified.

## 6. First-connection smoke test

After authorizing an agent:
1. Ask it to read `AGENTS.md`, `README.md`, and `docs/BEGINNER_GUIDE.md`.
2. Ask it to report the architecture without modifying files.
3. Ask it to create a tiny documentation-only branch and open a draft PR (only if write permission is intended).
4. Review the PR and verify the agent did not request secrets or unnecessary permissions.

## 7. Important limitation

No repository file can force every current or future LLM provider to connect. Each provider must support GitHub access and the owner must authorize it. These instructions make the repository discoverable and give compatible agents a common, safe workflow; they do not bypass provider login, GitHub permissions, plan restrictions, or security controls.
