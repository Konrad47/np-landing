// Natalia's editor: the content model as Polish forms, listed in the order of the site.

import { plPLLocale } from '@sanity/locale-pl-pl';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemas/index.ts';
import { fixedDocumentActions, singletons, structure } from './structure.ts';

// Replaced at build time by Sanity: only SANITY_STUDIO_* variables reach the Studio.
declare const process: { env: Record<string, string | undefined> };

export default defineConfig({
  name: 'default',
  title: 'Natalia Pisarek – treści',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  // No Vision tool: Natalia needs only the content list.
  plugins: [structureTool({ title: 'Treści', structure }), plPLLocale()],
  schema: { types: schemaTypes },
  document: {
    // Fixed documents: hidden from "new document", never deleted, duplicated or unpublished.
    singletons,
    actions: fixedDocumentActions,
  },
});
