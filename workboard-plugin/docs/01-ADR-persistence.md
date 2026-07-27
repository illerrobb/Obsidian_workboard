# ADR — Architettura Markdown-first dei progetti

**Stato**: Accettato (sostituisce la precedente decisione ibrida JSON/Markdown)
**Data**: 2026-07-27

## Contesto

I progetti WorkBoard devono restare leggibili, modificabili e trasferibili come normali note Obsidian. Un archivio JSON parallelo rende ambiguo quale fonte prevalga e impedisce alla creazione dalla UI di produrre la struttura che l'utente vede nel vault.

## Decisione

Per i progetti adottiamo un'architettura **Markdown-first**. La nota con `workboard: project` è l'entità progetto e il suo frontmatter è la fonte dei metadati WorkBoard. `id` è stabile e non dipende dal titolo o dal path. Titolo, descrizione e documentazione sono normale Markdown.

```yaml
---
workboard: project
id: prj-acme
status: active
area: Clienti
priority: high
start: 2026-07-27
due: 2026-09-30
owner: Mario
tags:
  - project/acme
---
```

La struttura predefinita per i nuovi progetti è configurabile:

```text
Projects/
  Cliente Acme/
    Cliente Acme.md
    Tasks.md
    Notes/
    Attachments/
```

La cartella è il contenitore e la nota principale è l'entità. Sono configurabili cartella radice, nome della nota principale, creazione di `Tasks.md`, `Notes/` e `Attachments/`, strategia di archiviazione e template Markdown.

## Discovery e vault esistenti

La discovery esamina tutte le note Markdown del vault e seleziona il marker `workboard: project`: la cartella radice è una destinazione di creazione, non un confine di indicizzazione. Una nota esistente può quindi diventare progetto aggiungendo il frontmatter, senza essere spostata o rinominata.

## Scritture

Creazione, aggiornamento del frontmatter, rinomina e archiviazione usano le API `Vault` e `FileManager` di Obsidian. La creazione dalla UI crea realmente cartella, nota principale e componenti opzionali. Nessun `projects.json` è fonte primaria.

## Task e indici

Non si persiste un array `Project.taskIds`. I task di un progetto sono una vista derivata dall'indice delle checkbox/attività associate tramite l'ID stabile del progetto. Non è richiesto un file per task: le checkbox possono convivere in `Tasks.md`, nella nota progetto o in altre note indicizzate. Gli indici sono cache ricostruibili e mai fonte primaria.

## Conseguenze

- Le modifiche fatte fuori da WorkBoard sono immediatamente rappresentabili nel modello.
- Non esiste coordinamento fra record progetto JSON e nota.
- Rinomine e spostamenti non cambiano l'identità del progetto.
- La validazione deve tollerare proprietà mancanti o aggiunte manualmente.
- Le altre entità potranno migrare separatamente; questa ADR stabilisce la fonte canonica dei progetti e della loro relazione derivata con i task.
