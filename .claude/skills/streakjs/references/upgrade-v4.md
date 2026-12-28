# Upgrading to v4

Always its own ticket, never mixed with feature work. Source: https://docs.streakjs.com/miscellaneous/migrating-to-v4.html

Record check results before starting, so you can tell old failures from new ones.

1. `tsconfig.json`: set `"jsx": "react-jsx"` and `"jsxImportSource": "streak-forge"`.
2. `package.json`: set `streak-forge` to the exact version in `.agentic/config.json`.
   Many older projects install it as `"streak": "./streak-….tgz"`. Remove that entry and the `.tgz` file, and change imports from `streak` to `streak-forge`, such as `streak-forge/components`.
3. Scripts: replace `streak dev` and `streak build` with `streak-forge dev` and `streak-forge build`.
4. Delete `node_modules` and the lockfile, then run `bun install`.
5. Remove React imports from widgets, layouts and handlers. Remove React packages if nothing else uses them.
6. Run the type check, `validate`, `check-structure.mjs`, `build` and the dev server.

Before changing any release script that uses `pre-build`, ask: the release process may need its `.prebuild` folder.

Done when every page renders, and pages look and behave as before at both sizes.
