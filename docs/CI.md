# CI workflow

The GitHub App integration used for autonomous pushes does not have
`workflows` permission, so `.github/workflows/ci.yml` could not be pushed
from here (GitHub returned 403). To enable CI, either grant the app
workflows permission or add this file manually as
`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, dev-shank]
  pull_request:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run build
```
