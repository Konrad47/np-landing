// Fills every optional switch that the live data does not hold yet (docs/sanity.md). Run once after
// the switches were added to the model, from studio/, after `npx sanity login` and with
// SANITY_STUDIO_PROJECT_ID set, as for import-seed:
//
//   npm run set-switches
//
// `sanity exec --with-user-token` gives the client the CLI login, and the project and dataset come
// from sanity.cli.ts, so no token is stored. Each document gets one transaction of `setIfMissing`
// on its published version, and on its draft when one exists: a switch Natalia has already set is
// never changed, and running the script again changes nothing. The patches come from the model
// (`switchPatches`): the form switch is filled in off, every section and page switch on.

import { getCliClient } from 'sanity/cli';
import { switchPatches } from '../../src/content/model.ts';

// Node's `process`, typed here so the Studio needs no Node type package.
declare const process: { env: Record<string, string | undefined>; exitCode?: number };

async function main(): Promise<void> {
  // Drafts are seen only in the raw perspective.
  const client = getCliClient({ apiVersion: '2025-06-01' }).withConfig({ perspective: 'raw' });

  for (const { id, setIfMissing } of switchPatches()) {
    const draftId = `drafts.${id}`;
    const found = await client.fetch<Record<string, unknown>[]>('*[_id in [$id, $draftId]]', { id, draftId });
    const transaction = client.transaction();
    const lines: string[] = [];
    let patched = 0;
    for (const [versionId, label] of [
      [id, id],
      [draftId, `${id} (draft)`],
    ] as const) {
      const version = found.find((document) => document._id === versionId);
      if (!version) {
        lines.push(versionId === id ? `${label}: not in the dataset, skipped` : `${label}: none`);
        continue;
      }
      const missing = Object.fromEntries(Object.entries(setIfMissing).filter(([field]) => version[field] === undefined));
      if (Object.keys(missing).length === 0) {
        lines.push(`${label}: nothing to add`);
        continue;
      }
      transaction.patch(versionId, (patch) => patch.setIfMissing(missing));
      patched += 1;
      lines.push(`${label}: added ${Object.entries(missing).map(([field, value]) => `${field} = ${value ? 'on' : 'off'}`).join(', ')}`);
    }
    if (patched > 0) await transaction.commit();
    for (const line of lines) console.log(line);
  }
}

if (!process.env.SANITY_STUDIO_PROJECT_ID) {
  console.error('Set SANITY_STUDIO_PROJECT_ID to the project id first (docs/sanity.md, step 2).');
  process.exitCode = 1;
} else {
  main().catch((error: unknown) => {
    console.error(`set-switches: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
