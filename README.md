A todo list made with React. Supports drag and drop, tag filtering and sorting, and deadlines.

Use Node.js 24 LTS (24.15 or newer) and npm. With nvm installed, run `nvm use`.

```sh
npm ci
npm start
```

The development app is served at http://127.0.0.1:5173/todoList/.

```sh
npm test            # Run the interaction tests once
npm run test:watch  # Watch tests during development
npm run build      # Create the production build in build/
npm run preview    # Preview the production build locally
npm audit          # Check dependencies for known vulnerabilities
```

The app uses Vite and Dart Sass. The `/todoList/` base path in `vite.config.js`
matches the GitHub Pages project URL. `npm run deploy` builds the app and publishes
`build/` to the `gh-pages` branch using your GitHub credentials.

Sass stays on the latest 1.x release because Vite's peer dependency currently
excludes Sass 2. All other direct dependencies use their latest stable releases.

Dependabot checks npm dependencies and GitHub Actions weekly. CI installs from the
lockfile, runs tests, builds the app, and checks the full dependency tree with
`npm audit`.
