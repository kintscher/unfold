# Security policy

## Supported versions

Unfold is pre-1.0. Security fixes go into the latest published version of `@unfold-ui/core` and `@unfold-ui/react`.

## Reporting a vulnerability

Please report privately through [GitHub's private vulnerability reporting](https://github.com/kintscher/unfold/security/advisories/new), not in a public issue. Include the affected version, a minimal reproduction (for example the streamed props) and the impact you see. You should get a first reply within a few days.

## Design notes

- **Model output is data, never code.** Components render typed props from a Zod schema. Nothing the model writes is evaluated, injected as HTML or used as a URL without being treated as text. A report that a crafted tool call executes script or escapes this is in scope.
- **The playground is a demo.** Public deployments run with `UNFOLD_DEMO_ONLY=1`, which disables every provider even if a key is present, caps conversations at 40 messages and route duration at 30 seconds. If you deploy the playground with real keys, put your own authentication and rate limiting in front of `/api/chat`.
- **Keys** belong in `apps/playground/.env`, which is ignored by git and by `.vercelignore`. Never commit them.
