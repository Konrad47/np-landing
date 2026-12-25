// The "Opublikuj zmiany na stronie" pane. Natalia publishes her sections and articles as before, and
// those publishes no longer start a Deploy. A press here writes the publish document, whose publish
// is the only one the webhook passes on, so all her published changes reach the site in one Deploy.
// The pane lists what was published since the last press, and the drafts not yet published.

import { Box, Button, Card, Heading, Stack, Text } from '@sanity/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useClient } from 'sanity';
import { collections, contentTypes, documents, publishType } from '../src/content/model.ts';

const apiVersion = '2025-06-01';

/** A document as the pane lists it. */
type Listed = { _id: string; _type: string; tytul?: string; nazwa?: string };
type Overview = { since: string | null; changed: Listed[]; drafts: Listed[] };

const sinceQuery = `*[_id == $publishId][0]._updatedAt`;
const listQuery = `{
  "changed": *[_type in $types && !(_id in path("drafts.**")) && _updatedAt > $since] | order(_updatedAt desc) {_id, _type, tytul, nazwa},
  "drafts": *[_type in $types && _id in path("drafts.**")] | order(_updatedAt desc) {_id, _type, tytul, nazwa}
}`;

const titles = new Map<string, string>([
  ...documents.map((d): [string, string] => [d.type, d.title]),
  ...collections.map((c): [string, string] => [c.type, c.title]),
]);

/** "O mnie", or "Artykuły: Lęk, który nie mija" for one document of a collection. */
const label = (doc: Listed) => {
  const title = titles.get(doc._type) ?? doc._type;
  const name = doc.tytul ?? doc.nazwa;
  return name ? `${title}: ${name}` : title;
};

/** "25 grudnia 2026, 12:36", in the editor's own time zone. */
const when = (iso: string) =>
  new Date(iso).toLocaleString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const List = ({ docs }: { docs: Listed[] }) => (
  <Stack as="ul" gap={2} paddingLeft={3}>
    {docs.map((doc) => (
      <Text as="li" key={doc._id} size={1}>
        {label(doc)}
      </Text>
    ))}
  </Stack>
);

export const PublishPane = () => {
  // Drafts are visible only in the raw perspective; the default one shows published documents alone.
  const client = useClient({ apiVersion }).withConfig({ perspective: 'raw' });
  const [overview, setOverview] = useState<Overview | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ tone: 'positive' | 'critical'; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const load = useCallback(async () => {
    const since = await client.fetch<string | null>(sinceQuery, { publishId: publishType });
    const lists = await client.fetch<Omit<Overview, 'since'>>(listQuery, {
      types: contentTypes,
      // Before the first press there is no "since", so nothing is listed as changed.
      since: since ?? '9999-12-31T00:00:00Z',
    });
    setOverview({ since, ...lists });
  }, [client]);

  useEffect(() => {
    void load();
    // Every edit or publish refreshes the lists, a second after the last one.
    const subscription = client
      .listen(`*[_type in $types || _id == $publishId]`, { types: contentTypes, publishId: publishType }, { visibility: 'query', includeResult: false })
      .subscribe(() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void load(), 1000);
      });
    return () => {
      subscription.unsubscribe();
      clearTimeout(timer.current);
    };
  }, [client, load]);

  const publish = async () => {
    setSending(true);
    setMessage(null);
    try {
      // Writing the published id is a publish: the webhook sees it and starts one Deploy.
      await client.createOrReplace({ _id: publishType, _type: publishType, ostatniaPublikacja: new Date().toISOString() });
      setMessage({ tone: 'positive', text: 'Wysłano. Strona zaktualizuje się w ciągu około 5–6 minut.' });
      await load();
    } catch {
      setMessage({ tone: 'critical', text: 'Nie udało się wysłać. Spróbuj ponownie za chwilę, a jeśli to nie pomoże, napisz do programisty.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <Box padding={4}>
      <Stack gap={5} style={{ maxWidth: 640 }}>
        <Heading as="h1" size={2}>
          Opublikuj zmiany na stronie
        </Heading>
        <Stack gap={3}>
          <Text>Kliknięcie „Opublikuj” w sekcji albo artykule zapisuje zmianę, ale nie wysyła jej jeszcze na stronę.</Text>
          <Text>
            Gdy skończysz, kliknij przycisk poniżej. Wszystkie opublikowane zmiany trafią na stronę razem, po około 5–6 minutach. Usunięty
            artykuł albo cofnięta publikacja też znikają ze strony dopiero po kliknięciu przycisku.
          </Text>
        </Stack>

        <Text size={1} muted>
          {overview === null
            ? 'Sprawdzam zmiany…'
            : overview.since
              ? `Ostatnie wysłanie na stronę: ${when(overview.since)}.`
              : 'Przycisk nie był jeszcze użyty.'}
        </Text>

        {overview && overview.since && (
          <Stack gap={3}>
            <Text weight="semibold">Opublikowane od tego czasu</Text>
            {overview.changed.length > 0 ? <List docs={overview.changed} /> : <Text size={1}>Brak nowych zmian.</Text>}
          </Stack>
        )}

        {overview && overview.drafts.length > 0 && (
          <Card padding={3} radius={2} tone="caution">
            <Stack gap={3}>
              <Text weight="semibold">Nieopublikowane wersje robocze</Text>
              <Text size={1}>Te dokumenty mają zmiany, które nie są jeszcze opublikowane. Opublikuj je najpierw, inaczej nie trafią na stronę.</Text>
              <List docs={overview.drafts} />
            </Stack>
          </Card>
        )}

        <Button text="Opublikuj zmiany na stronie" tone="primary" fontSize={2} padding={4} loading={sending} disabled={sending} onClick={() => void publish()} />

        {message && (
          <Card padding={3} radius={2} tone={message.tone}>
            <Text size={1}>{message.text}</Text>
          </Card>
        )}
      </Stack>
    </Box>
  );
};
