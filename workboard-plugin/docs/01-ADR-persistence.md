# ADR — Persistenza dati di WorkBoard

**Stato**: Accettato
**Data**: Fase 0 — 2026-07

## Contesto

WorkBoard deve gestire migliaia di attività, IDs stabili, migrazioni versionate, modifiche esterne via sync, export leggibile e nessun danno alle note dell'utente. Occorre decidere dove e come persistere i dati strutturati.

## Opzioni considerate

### Opzione 1 — Markdown-native puro

Tutti i dati (progetti, task, membri, template) sono espressi come note Markdown + frontmatter.

**Pro**
- Massima portabilità e leggibilità a occhio.
- Zero coordinamento tra fonti.
- Compatibile con altri plugin.

**Contro**
- Parsing fragile su scalata (migliaia di task), scarsa performance di join/aggregazioni.
- Tutto in un unico grande file o in migliaia di file: entrambe le scelte problematiche (conflitti sync / overhead file-system su rete UNC).
- Difficile garantire atomicità e validazione.
- Collegamenti gerarchici e dipendenze difficili da esprimere in modo robusto.

### Opzione 2 — JSON sidecar strutturato

Dati in file JSON versionati e suddivisi; note MD solo come contenuto umano collegato.

**Pro**
- Validazione, atomicità, performance, migrazioni pulite.
- Query/aggregazioni efficienti.
- Conflitti più localizzati (record granulari).

**Contro**
- Meno "leggibile a occhio" del markdown.
- Esige export MD esplicito per chi vuole una vista testuale.

### Opzione 3 — Ibrido (dati strutturati JSON + note MD collegate)

**Pro**
- Integrità e performance del JSON per i dati strutturati.
- Le note MD restano la fonte del contenuto narrativo/descrittivo e degli allegati.
- Collegamento stabile via path + block ID e proprietà frontmatter (`work-project-id`, `work-item-id`).
- Export biunivoco JSON ↔ Markdown.

**Contro**
- Coordinamento tra due fonti; gestito con frontmatter come "ponte" e listener vault.

## Decisione

Adottiamo l'**Opzione 3 (ibrida)** con i seguenti vincoli:

- I dati strutturati risiedono in file JSON sidecar **suddivisi** per aggregate:
  - `workspace.json` (membri, workflow, custom fields, saved views, settings runtime)
  - `areas.json`
  - `projects.json`
  - `tasks.json` (incluse sottoattività)
  - `templates.json`
  - `waits.json`
- Ogni file contiene un header `{ version: number, records: T[] }` e un numero di versione dello schema.
- Le scritture sono **granulari** (per record/aggregate) e **atomiche** (write temporaneo + rename via Vault API).
- Le note Markdown sono collegate tramite:
  - path della nota (o heading/block ID),
  - frontmatter con proprietà stabili (`work-project-id`, `work-item-id`).
- Le impostazioni del plugin (preferenze utente) sono separate da `data` di Obsidian (`Plugin.saveData()`).
- L'indice è **ricostruibile** e mai fonte primaria.
- Listener su eventi vault rilevano modifiche esterne e riconciliano (vedi sezione conflitti).

## Conformità ai criteri

| Criterio | Soddisfatto | Note |
|---|---|---|
| Local-first | ✅ | Nessuna rete |
| Esportabile | ✅ | Export JSON e MD |
| Leggibile senza servizi remoti | ✅ | JSON leggibile + export MD |
| ID stabili | ✅ | nanoid assegnati dal plugin |
| Migrazioni versionate | ✅ | campo `version` + pipeline idempotente |
| Performance con migliaia di attività | ✅ | JSON + indice incrementale |
| Riduzione conflitti | ✅ | file suddivisi, granularità record |
| Recupero errori | ✅ | backup/snapshot pre-migrazione |
| Collegamento naturale con note | ✅ | path + block ID + frontmatter |

## Conflitti e sync

- No "last write wins" silenzioso.
- Su modifica esterna rilevata:
  1. confronto versione record + timestamp + contenuto,
  2. se conflitto → notifica con differenze, scelta (locale/esterna/unione),
  3. copia di sicurezza creata,
  4. evento registrato.
- Per ridurre conflitti: salvataggi granulari, aggiornamenti solo dei record interessati, numero di versione per record.

## Aggiornamenti futuri

- Snapshot/versioning del workspace per audit.
- Eventuale replica su un singolo file MD di sola lettura come "vista dati" (export).