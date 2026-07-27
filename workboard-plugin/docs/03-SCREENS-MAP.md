# Mappa delle schermate — WorkBoard

> Ogni schermata ha un obiettivo chiaro. I wireframe testuali descrivono layout e densità.

## Legenda wireframe

```
[ ] pulsante/azione   ─── bordo/separator   ▭ card/item   ◉ stato
```

## 1. Home (cockpit)

Obiettivo: cosa richiede attenzione.

```
┌───────────────────────────────────────────────────────────┐
│ WorkBoard   [Home] Progetti Mio  Inbox  Board  ...     ⚙    │
├───────────────────────────────────────────────────────────┤
│ Benvenuto. Qui hai la situazione in un colpo d'occhio.      │
├───────────────┬───────────────┬───────────────┬───────────┤
│ Aperte 42     │ Scadute 5     │ Bloccate 3    │ Attese 2  │
└───────────────┴───────────────┴───────────────┴───────────┘
┌───────────────────┬──────────────────────┬───────────────┐
│ Scade in 7 giorni │ Progetti a rischio    │ Carico persone│
│ ● Task A ven 25   │ ● Proj X  off-track   │ Rossi  12h    │
│ ● Task B sab 26   │ ● Proj Y  at-risk     │ Verdi  6h    │
└───────────────────┴──────────────────────┴───────────────┘
┌───────────────────┬──────────────────────┐
│ Attese da sollec. │ Completate settimana  │
│ ● da Ente Z       │ 7 attività concluse    │
└───────────────────┴──────────────────────┘
```
Widget drag-and-drop, personalizzabili.

## 2. Il mio lavoro

Obiettivo: cosa devo fare io.

```
┌───────────────────────────────────────────────────────────┐
│ Il mio lavoro (Rossi)            [Oggi][Settimana][Tutto]  │
├───────────────────────────────────────────────────────────┤
│ OGGI                                                       │
│   ▭ Preparare bozza    ven  ◉in lavorazione  2h            │
│   ▭ Chiamare ente      oggi ◉da avviare                   │
│ SCADUTE                                                    │
│   ▭ Revisione contratto ◉scaduta ⚠                        │
│ PROSSIME 7 G                                               │
│   ▭ ...                                                    │
│ SENZA DATA  ▭ ... | IN ATTESA ▭ ... | DA VALIDARE ▭ ...    │
└───────────────────────────────────────────────────────────┘
```
Drag tra sezioni per riprogrammare.

## 3. Inbox

Obiettivo: triage rapido.

```
┌───────────────────────────────────────────────────────────┐
│ Inbox                                [+ Quick add]         │
├───────────────────────────────────────────────────────────┤
│ ▭ "Idea per procedura"          [Progetto▼][A me▼][Data▼] │
│ ▭ "Comprare licenza"           ⋮                          │
│ ▭ "Verifica XML奇特"            → trasforma in progetto    │
└───────────────────────────────────────────────────────────┘
```

## 4. Elenco gerarchico

Obiettivo: struttura + modifica inline.

```
┌───────────────────────────────────────────────────────────┐
│ Elenco  [Tutto▼][Filtri][Ordina]    [+][Tempalte]          │
├───────────────────────────────────────────────────────────┤
│ ▾ Progetto A  on-track 60%                                │
│     ▸ Milestone 1                                          │
│     ▾ Task 1  ◉in lavorazione  Rossi  ven                  │
│         • Subtask 1a  ◉da avviare                          │
│     ▸ Task 2  ◉bloccato ⛔                                 │
│ ▾ Progetto B  at-risk 20%                                  │
└───────────────────────────────────────────────────────────┘
```

## 5. Tabella

Obiettivo: alta densità + editing.

```
┌──────┬───────────┬──────┬────────┬─────────┬───────┬───────┐
│ ☐    │ Titolo    │ Stato│ Resp.  │ Scadenza│ Prior.│ Avanz.│
├──────┼───────────┼──────┼────────┼─────────┼───────┼───────┤
│ ☐    │ Bozza ... │ doing│ Rossi  │ 25/07   │ alta  │ ▓▓░ 40│
│ ☐    │ ...       │ todo│ Verdi  │   —     │ media │ ░░░  0│
└──────┴───────────┴──────┴────────┴─────────┴───────┴───────┘
```
Colonne ridimensionabili/rielencabili, raggruppamento, aggregazioni, virtualizzazione, esportazione CSV, copia/incolla celle.

## 6. Board Kanban

```
┌───────────┬───────────┬───────────┬───────────┬───────────┐
│ Da avviare│ In lavor. │ In attesa │ Da valid.│ Concluso  │
│ 3         │ 2  (WIP4) │ 1         │ 0        │ 5         │
│ ▭ Task ... │ ▭ ...     │ ▭ ...     │          │ ▭ ...     │
│ ▭ Task ... │           │           │          │           │
└───────────┴───────────┴───────────┴───────────┴───────────┘
```
Drag tra colonne; swimlane per progetto/persona; card compatte/dettagliate; indicatori blocco/ritardo/dipendenze.

## 7. Calendario

```
┌──────────────────────────────────────────────────────────┐
│ Luglio 2026           [<][Oggi][>]   [Sett][Mese][Agenda]│
├──┬──┬──┬──┬──┬──┬──┤
│L │M │M │G │V │S │D │
│  │  │..│  │25│26│  │
│  │  │  │  │▭A│  │  │
└──┴──┴──┴──┴──┴──┴──┘
Sidebar attività senza data (a destra).
```

## 8. Timeline / Gantt

```
┌────────────┬─lug─┬──ago──┬──set──┐
│ Progetto A │═════│       │       │
│  ▸ Milest.1│     │   ◆   │       │
│  Task 1    │═════│       │       │
│  Task 2    │     │═══════│       │
│   └→ dip.  │     │       │       │
│ Progetto B │     │       │═══════│
└────────────┴─────┴───────┴───────┘
        oggi │
Zoom: giorno/settimana/mese/trimestre/anno. Drag/resize.

## 9. Roadmap

```
┌────────────┬─stato─┬salute─┬resp──┬avanz─┬──linea-temp──┐
│ Progetto A │doing  │on-trk │Rossi │ 60%  │══════════◆   │
│ Progetto B │todo   │at-risk│Verdi │ 10%  │        ══════│
└────────────┴───────┴───────┴──────┴──────┴──────────────┘
```

## 10. Workload

```
┌─────────┬──lun──┬──mar──┬──mer──┬──gio──┬──ven──┬ Totale ┐
│ Rossi   │ ▭▭    │ ▭     │       │ ▭▭▭   │       │ 12h    │
│ Verdi   │       │ ▭     │ ▭     │       │       │ 6h     │
└─────────┴────────┴───────┴───────┴───────┴───────┴────────┘
Indicazione sottocarico/sovraccarico rispetto capacità.
```

## 11. Template

```
┌──────────────────────────────────────────────────────────┐
│ Libreria template  [Progetti][Procedure][Task][Checklist] │
├──────────────────────────────────────────────────────────┤
│ ▭ Procedura amministrativa standard  5 fasi · 18 task     │
│   Variabili: nome, data avvio, responsabile...            │
│   [Anteprima][Usa][Esporta][Duplica]                      │
└──────────────────────────────────────────────────────────┘
```

## 12. Impostazioni

Sezioni ricercabili: Generale · Dati · Workflow · Aspetto · Template · Avanzate.

## Pannello dettaglio (laterale, in overlay)

```
┌──────────────────────────── WARN────────────────────────────┐
│ Preparare la bozza                          [≡ azioni]     │
│ Stato ◉in lavorazione  Priorità alta  Resp. Rossi          │
│ Scad. ven 25  Milestone Bozza  Progetto A                  │
│ ─────────────────────────────────────────────               │
│ Descrizione (Markdown)                                     │
│ Sottoattività (3)  [+]                                       │
│   • Sub1  • Sub2  • Sub3                                    │
│ Dipendenze  blocka: Task X                                 │
│ Attesa  da Ente Z  sollec. 30/07                            │
│ Note collegate  [[nota1]] [[nota2]]                         │
│ Cronologia  recenti 5                                       │
│ Commenti/aggiornamenti  [+]                                 │
│ Campi personalizzati  Cliente: Acme                         │
└────────────────────────────────────────────────────────────┘
```

## Quick add (overlay)

```
┌────────────────────────────────────────┐
│ + Crea attività                        │
│ Preparare bozza @Rossi !alta venerdì  │
│ +ProgettoA #etichetta /template       │
│                        [Annulla][Crea]│
└────────────────────────────────────────┘