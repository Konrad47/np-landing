// The Studio's list, "Treści": the "Opublikuj zmiany na stronie" pane and a divider, then the home
// page sections in page order, the other pages, a divider,
// the articles and their topics, a divider, then the shared data. The pages and the data are fixed
// documents whose id equals their type, so an item opens that one document; Natalia can edit and
// publish it, never delete, duplicate or unpublish it. Articles and topics keep Sanity's actions.

import { OrderableDocumentList, orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import { createElement, type ComponentProps } from 'react';
import type { ConfigContext, DocumentActionsResolver } from 'sanity';
import type { Component, ListItem, StructureBuilder, StructureResolver } from 'sanity/structure';
import { documents, documentTypes, groupTitles, publishType, type DocumentDef } from '../src/content/model.ts';
import { PublishPane } from './publish-pane.tsx';

/** The fixed documents and the publish document: each type has exactly one document, with the type as its id. */
export const singletons = [...documentTypes, publishType].map((type) => ({ documentId: type, schemaType: type }));

const publishTitle = 'Opublikuj zmiany na stronie';

const publishItem = (S: StructureBuilder) =>
  S.listItem().id(publishType).title(publishTitle).child(S.component(PublishPane).id(publishType).title(publishTitle));

const item = (S: StructureBuilder, document: DocumentDef) =>
  S.listItem()
    .id(document.type)
    .title(document.title)
    .schemaType(document.type)
    .child(S.document().schemaType(document.type).documentId(document.type).title(document.title));

const articlesItem = (S: StructureBuilder) =>
  S.listItem()
    .id('artykul')
    .title('Artykuły')
    .schemaType('artykul')
    .child(
      S.documentTypeList('artykul')
        .title('Artykuły – od najnowszego')
        .defaultOrdering([{ field: 'data', direction: 'desc' }]),
    );

const topicNotes = [
  'Te tematy są przyciskami filtrów na stronie Artykuły, w tej kolejności.',
  'Temat, którego używa artykuł, nie da się usunąć. Najpierw zdejmij go z artykułów. Zmiana nazwy zmienia ją wszędzie.',
];

/** The plugin's draggable list under the two notes; a structure list has no description of its own. */
const TopicList = (props: ComponentProps<typeof OrderableDocumentList>) =>
  createElement(
    'div',
    { style: { display: 'flex', flexDirection: 'column', height: '100%' } },
    createElement(
      'div',
      { style: { padding: '0 16px', fontSize: 13, lineHeight: 1.5 } },
      topicNotes.map((note) => createElement('p', { key: note }, note)),
    ),
    // `props` carries the `ref` the pane's menu actions go through.
    createElement('div', { style: { flex: 1, minHeight: 0 } }, createElement(OrderableDocumentList, props)),
  );

const topicsItem = (S: StructureBuilder, context: ConfigContext): ListItem => {
  const item = orderableDocumentListDeskItem({ type: 'tematArtykulu', title: 'Tematy artykułów', S, context });
  // The pane passes the `options` the plugin set, which its general props type does not know.
  return { ...item, child: { ...(item.child as Component), component: TopicList as unknown as Component['component'] } };
};

export const structure: StructureResolver = (S, context) => {
  const inGroup = (group: DocumentDef['group']) => documents.filter((d) => d.group === group).map((d) => item(S, d));
  return S.list()
    .id('tresci')
    .title('Treści')
    .items([
      publishItem(S),
      S.divider(),
      S.listItem()
        .id('sekcje')
        .title(groupTitles.sekcje)
        .child(S.list().id('sekcje').title(groupTitles.sekcje).items(inGroup('sekcje'))),
      ...inGroup('strony'),
      S.divider(),
      articlesItem(S),
      topicsItem(S, context),
      S.divider(),
      ...inGroup('dane'),
    ]);
};

/** What a fixed document keeps: publish, discard changes and restore; no delete, duplicate or unpublish. */
const keptActions = new Set(['publish', 'discardChanges', 'restore']);
const fixedTypes = new Set<string>(documentTypes);

/** Fixed documents keep the actions above; the publish document has none, since only its pane writes it. */
export const fixedDocumentActions: DocumentActionsResolver = (actions, { schemaType }) => {
  if (schemaType === publishType) return [];
  return fixedTypes.has(schemaType) ? actions.filter(({ action }) => action !== undefined && action !== null && keptActions.has(action)) : actions;
};
