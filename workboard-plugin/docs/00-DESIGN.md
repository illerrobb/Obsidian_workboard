# WorkBoard — Documento di progettazione

> Plugin visuale per la gestione di progetti, attività e procedure ricorrenti in Obsidian.
> Local-first, privo di dipendenze cloud, integrato nativamente nell'app.

## 1. Sintesi del prodotto

WorkBoard è un sistema operativo visuale per il lavoro dentro Obsidian. Combina la velocità di un task manager, la profondità di un software di project management e la flessibilità di Obsidian. L'utente inserisce ogni dato una sola volta e lo ritrova, sincronizzato in tempo reale, in tutte le viste pertinenti (elenco, tabella, Kanban, calendario, timeline, Gantt, roadmap, workload, dashboard, vista personale).

Il prodotto non è un Kanban, né una collezione di query Dataview. È un'applicazione local-first con dati strutturati esportabili, indipendente da altri plugin, che si integra con Obsidian (viste, comandi, ribbon, frontmatter, markdown task) senza dipendere da servizi esterni.

## 2. Assunzioni effettuate

- Utente singolo o team piccolo con vault condiviso via sync file-system (Git, Syncthing, ecc.). La collaborazione real-time è fuori scope nella prima versione.
- Gli assegnatari sono entità locali (membri del workspace), non utenti autenticati.
- Ogni utente seleziona la propria identità nelle impostazioni; la vista "Il mio lavoro" filtra sull'identità corrente.
- Obsidian desktop è il target primario; mobile è supportato in forma ridotta.
- Node + esbuild per la build del bundle `main.js`.
- TypeScript strict, niente `any` se strettamente evitabile.
- I dati strutturati risiedono in file sidecar JSON nel vault (vedi ADR).

## 3. Rischi tecnici (sintesi — vedi `05-RISKS.md`)

| Risorsa | Rischio | Mitigazione |
|---|---|---|
| Performance | migliaia di attività → UI lenta | virtualizzazione, indicizzazione incrementale, debounce |
| Conflitti sync | sovrascrittura silenziosa (last-write-wins) | record granulari, versioni, merge con backup |
| Integrity | dati illeggibili dopo migrazione | backup/snapshot, migrazioni idempotenti, validazione |
| API private | rotture upgrade Obsidian | adapter isolato + fallback |
| Frontmatter | parsing manuale insicuro | uso API ufficiali `processFrontMatter` |
| Bundle | dipendenze pesanti | solo esbuild, niente runtime esterno |

## 4. Architettura proposta

```
┌─────────────────────────────────────────────────────────┐
│  Obsidian (Vault API, Workspace, Views, Commands)        │
├─────────────────────────────────────────────────────────┤
│  Integration layer (adapter, frontmatter, commands)     │
├─────────────────────────────────────────────────────────┤
│  UI layer (views + components, stato UI, error boundary)│
├─────────────────────────────────────────────────────────┤
│  Application state (store reattivo, selectore, filtri)   │
├─────────────────────────────────────────────────────────┤
│  Services (Project/Task/Member/Template, import/export)  │
├─────────────────────────────────────────────────────────┤
│  Domain (modelli puri, parser, calcolo avanzamento)      │
├─────────────────────────────────────────────────────────┤
│  Persistence (repository, migrazioni, atomic writes, idx)│
└─────────────────────────────────────────────────────────┘
```

Principi:
- **Separazione dominio/persistenza/servizi/UI**: nessuna logica di business nei componenti puramente visuali.
- **Repository come unica fonte di verità strutturata**: la UI legge dallo store reattivo, che si sincronizza col repository.
- **Cache/indice non fonte primaria**:ricostruibili dai dati.
- **Listener eventi vault**: le modifiche esterne ai file dati vengono rilevate e riconciliate.

## 5. Confronto strategie di persistenza (sintesi — vedi `01-ADR-persistence.md`)

| Opzione | Pro | Contro |
|---|---|---|
| 1. Markdown-native puro | massimo portabilità, leggibile | parsing fragile, performance su scala, conflitti su file unico |
| 2. JSON sidecar strutturato | validazione, performance, atomicità, migrazioni | meno "leggibile a occhio" (ma esportabile in MD) |
| 3. Ibrido (scelta adottata) | dati strutturati in JSON + note MD collegate via path/block-id | coordinamento tra due fonti (gestito via frontmatter) |

**Decisione**: architettura ibrida. Dati strutturati in file JSON sidecar suddivisi (non un unico file); note Markdown collegate tramite path e block ID; impostazioni separate. Indice ricostruibile. Export completo in JSON e Markdown.

## 6. Modello dati (sintesi — vedi `02-DATA-MODEL.md`)

- `Workspace` → `Area`* → `Project`* → (`Milestone`*, `Task`*) → `Subtask`*
- `Member`, `Template`, `CustomField`, `Workflow`, `SavedView`, `Wait` (attesa).
- IDs stabili (UUID v4 o nanoid) indipendenti dal titolo.
- Versione schema per migrazioni.

## 7. Struttura cartelle del codice (sintesi — vedi scaffold)

```
workboard-plugin/
  docs/                # documentazione di progettazione
  src/
    types/             # tipi e costanti
    domain/            # logica pura (parser, avanzamento, date)
    persistence/       # repository, migrazioni, atomic write, indici
    services/          # use-case (project/task/member/template, import/export)
    index/             # indicizzazione incrementale
    store/             # stato applicativo reattivo
    obsidian/          # adapter API Obsidian, frontmatter
    ui/
      views/           # viste workspace
      components/      # pannello dettaglio, quick add, ecc.
    settings/          # tab impostazioni
    commands/          # comandi e ribbon
  tests/               # test unit/integration
  manifest.json
  package.json
  tsconfig.json
  esbuild.config.mjs
  styles.css
```

## 8. Mappa delle schermate (sintesi — vedi `03-SCREENS-MAP.md`)

Home · Il mio lavoro · Inbox · Elenco gerarchico · Tabella · Board · Calendario · Timeline/Gantt · Roadmap · Workload · Template · Impostazioni.

## 9. Piano di sviluppo (sintesi — vedi `04-ROADMAP.md`)

Fase 0 Progettazione → Fase 1 Fondamenta → Fase 2 Uso quotidiano → Fase 3 Template → Fase 4 Pianificazione avanzata → Fase 5 Rifinitura.

## 10. Decisioni che potrebbero compromettere la qualità

- **Niente reactive framework esterno** (es. Svelte) nel primo nucleo per ridurre il bundle e la complessità di build; si usa un store semplice con sottoscrizioni. Rischio: più codice UI imperativo. Mitigato con componenti piccoli e hook riusabili.
- **File JSON sidecar** invece di markdown puro per i dati strutturati:(False compromesso su "tutto markdown", ma guadagniamo integrità e performance. Mitigato con export MD biunivoco.
- **IDs nanoid** assegnati dal plugin: richiede migrazione delle checkbox importate. Mitigato con import esplicito non distruttivo.
- **Prima versione senza percorso critico**: timeline/Gantt convivono con dipendenze visive ma senza critical path calcolato. Esplicitamente posticipato (Fase 4+).