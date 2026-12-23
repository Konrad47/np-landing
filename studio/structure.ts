// The Studio's list, "Treści": the home page sections in page order, the other pages, a divider,
// then the shared data. Every document is a fixed one whose id equals its type, so an item opens
// that one document; Natalia can edit and publish it, never delete, duplicate or unpublish it.

import type { DocumentActionsResolver } from 'sanity';
import type { StructureBuilder, StructureResolver } from 'sanity/structure';
import { documents, documentTypes, groupTitles, type DocumentDef } from '../src/content/model.ts';

/** The fixed documents: each type has exactly one document, with the type as its id. */
export const singletons = documentTypes.map((type) => ({ documentId: type, schemaType: type }));

const item = (S: StructureBuilder, document: DocumentDef) =>
  S.listItem()
    .id(document.type)
    .title(document.title)
    .schemaType(document.type)
    .child(S.document().schemaType(document.type).documentId(document.type).title(document.title));

export const structure: StructureResolver = (S) => {
  const inGroup = (group: DocumentDef['group']) => documents.filter((d) => d.group === group).map((d) => item(S, d));
  return S.list()
    .id('tresci')
    .title('Treści')
    .items([
      S.listItem()
        .id('sekcje')
        .title(groupTitles.sekcje)
        .child(S.list().id('sekcje').title(groupTitles.sekcje).items(inGroup('sekcje'))),
      ...inGroup('strony'),
      S.divider(),
      ...inGroup('dane'),
    ]);
};

/** What a fixed document keeps: publish, discard changes and restore; no delete, duplicate or unpublish. */
const keptActions = new Set(['publish', 'discardChanges', 'restore']);
const fixedTypes = new Set<string>(documentTypes);

export const fixedDocumentActions: DocumentActionsResolver = (actions, { schemaType }) =>
  fixedTypes.has(schemaType) ? actions.filter(({ action }) => action !== undefined && action !== null && keptActions.has(action)) : actions;
