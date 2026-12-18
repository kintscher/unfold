# Changesets

Every pull request that changes `@unfold-ui/core` or `@unfold-ui/react` needs a changeset:

```bash
pnpm changeset
```

Pick the packages, the bump (patch, minor, major) and write one line for the changelog.
Both packages are released together with the same version.
On `main`, the release workflow opens a "Version packages" pull request; merging it publishes to npm.
