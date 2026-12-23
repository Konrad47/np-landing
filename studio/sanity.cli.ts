// Settings for the `sanity` command line (dev, build, deploy, dataset import). The project id is
// public, but it is read from the environment so that nothing is committed before setup: see
// docs/sanity.md.

import { defineCliConfig } from 'sanity/cli';

// Node's `process`, typed here so the Studio needs no Node type package.
declare const process: { env: Record<string, string | undefined> };

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // The schema is made from ../src/content/model.ts. Vite's dev server serves files only from its
  // allowed folders, and without workspaces in the root package.json that is studio/ alone.
  vite: (config) => ({
    ...config,
    server: {
      ...config.server,
      fs: { ...config.server?.fs, allow: [...(config.server?.fs?.allow ?? []), '..'] },
    },
  }),
});
