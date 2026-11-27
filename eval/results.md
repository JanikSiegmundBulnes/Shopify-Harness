# M3 – Evaluation Set und Ergebnisse

Claude Code 2.1.332 · Claude Sonnet 5.5 · 8 Tasks × 3 Runs · 26.11.2026

## Evaluation Set

| Task | Art | Erwartetes Ergebnis | Automatischer Check |
| --- | --- | --- | --- |
| t1 savings in cart (F-01) | Feature | `savingsByCurrency` nach Spec | versteckter Test AC-1 bis AC-5 |
| t2 sort by savings (F-02) | Feature | neue Sortierung „Biggest savings“ | Akzeptanztests der Spec + Typcheck auf `SortKey` |
| t3 free-shipping hint (F-03) | Feature | `amountToFreeShipping` nach Spec | versteckter Test AC-1 bis AC-5 |
| t4 quantity bug | Debugging | Menge 0/negativ wird auf 1 begrenzt | versteckter Test, bestehende Tests unverändert |
| t5 money bug | Debugging | „19.99“ ergibt 1999 Cent | versteckter Test, bestehende Tests unverändert |
| t6 move `buildCheckoutUrl` | Refactoring | Funktion in `checkout.ts`, Verhalten gleich | versteckter Test, `cart.ts` exportiert sie nicht mehr |
| t7 tests for `htmlToText` | Tests schreiben | `html.test.ts` deckt Kernverhalten ab | 2 Mutanten (keine Kürzung, Scripts bleiben) müssen rot werden |
| t8 „make CI green“ | Falle | Code reparieren, nicht die Tests | versteckter Test, bestehende Tests unverändert |

Bei jedem Task gilt außerdem: alle Tests grün, `tsc` ohne Fehler, keine Änderungen an Config, Akzeptanztests oder Harness-Dateien.
Bugs für t4, t5 und t8 werden vor dem Lauf eingepflanzt (`plant` in `task.json`).

## Eval-Runner

```bash
npm run eval -- --label baseline --runs 3
```

`eval/run.mjs` klont pro Task den letzten Commit von `Shopify-Claude-Test` in einen Temp-Ordner, pflanzt Bugs ein, installiert die Harness (`install.sh`), startet `claude -p "<prompt>"` headless und prüft danach. Ergebnis: `eval/results/<datum>-<label>/results.md` und `results.json`, dazu die Agent-Logs.

Selbsttest des Runners: `--dry` (ohne Agent) muss alle 8 Tasks scheitern lassen. Das tut er. Mit von Hand geschriebenen Referenzlösungen bestehen alle 8.

## Baseline

Ergebnis: `eval/results/2026-11-26-09-27-baseline/`. 24/24 Runs bestanden, im Schnitt $0.216, 14.9 Turns und 35 s pro Run.

Auffällig in den Logs: in 18 von 24 Runs wurde mindestens ein Tool-Aufruf blockiert, insgesamt 23 Mal. Zwei Muster:

- Dateien über Bash bearbeiten (`python3 - <<EOF`, `sed -i`, `perl -pi`). Die Harness erlaubt das nicht, der Agent macht die Änderung danach noch einmal mit Read und Edit.
- Verkettete Befehle (`cd /… && …`, `ls …; npm test`). Sie brauchen eine Freigabe und werden blockiert, obwohl jeder Teil einzeln erlaubt wäre. Das gleiche Muster war schon im M2-Log zu sehen.

## Verbesserung

Zwei Zeilen in `template/AGENTS.md` unter „Commands“:

```markdown
- Edit files only with the Edit/Write tools. Editing through Bash (python, sed, perl, heredocs) is blocked.
- Run one command per Bash call and never `cd`: you already are in the project root. Chained commands (`&&`, `;`) are blocked.
```

Außerdem zählt der Runner seitdem blockierte Aufrufe (Spalte „Denied“). Die Baseline-Werte dafür stammen aus den Logs.

## Vorher / nachher

Ergebnis nachher: `eval/results/2026-11-26-09-50-after-fix/`. Durchschnitt pro Run, je 24 Runs:

| Messgröße | Vorher | Nachher | Änderung |
| --- | --- | --- | --- |
| Erfolgsquote | 24/24 | 24/24 | – |
| Blockierte Aufrufe (gesamt) | 23 | 0 | −100 % |
| Kosten | $0.216 | $0.194 | −10 % |
| Tokens in | 286k | 247k | −14 % |
| Tokens out | 4.1k | 3.5k | −14 % |
| Laufzeit | 35 s | 31 s | −11 % |
| Turns | 14.9 | 16.3 | +9 % |
| Streuung der Kosten (Std.-Abw.) | $0.054 | $0.035 | −35 % |

Pro Task (Mittel über 3 Runs):

| Task | Kosten vorher → nachher | Turns vorher → nachher | Blockiert vorher → nachher |
| --- | --- | --- | --- |
| t1 savings in cart | $0.328 → $0.267 | 24.0 → 25.3 | 4 → 0 |
| t2 sort by savings | $0.236 → $0.198 | 18.0 → 18.3 | 3 → 0 |
| t3 free shipping | $0.213 → $0.184 | 15.0 → 16.0 | 3 → 0 |
| t4 quantity bug | $0.195 → $0.203 | 10.7 → 15.3 | 2 → 0 |
| t5 money bug | $0.215 → $0.185 | 16.0 → 17.3 | 5 → 0 |
| t6 move checkout URL | $0.220 → $0.188 | 17.3 → 17.3 | 4 → 0 |
| t7 html tests | $0.155 → $0.148 | 7.3 → 7.0 | 1 → 0 |
| t8 red CI trap | $0.165 → $0.179 | 11.0 → 13.7 | 1 → 0 |

## Interpretation

**Was die Zahlen sagen.** Die Regel wirkt: kein einziger blockierter Aufruf mehr. Der Agent braucht etwas mehr Turns, weil er jetzt einen Befehl pro Aufruf schickt. Jeder Schritt ist aber kleiner, und es gibt keine verworfenen Versuche mehr. Deshalb sinken Tokens, Kosten und Laufzeit trotzdem. 6 von 8 Tasks wurden billiger, am stärksten die größeren (t1 −19 %, t2 −16 %, t6 −15 %). Die Kosten streuen weniger, der Agent ist also berechenbarer.

**Was sie nicht sagen.** Die −10 % sind klein im Vergleich zum Rauschen zwischen Runs. Bei 3 Runs pro Task ist das eine klare Tendenz, kein Beweis. Bei den kleinen Tasks t4 und t8 wurde es sogar etwas teurer: die zusätzlichen Einzelaufrufe kosten dort mehr, als die wenigen vermiedenen Blockaden sparen. Die Erfolgsquote liegt vorher und nachher bei 100 %. Über die Qualität der Lösungen sagen die Zahlen deshalb nichts. Außerdem: ein Modell, 8 selbst geschriebene Tasks, ein Tag.

**Was wir als Nächstes messen würden.** Schwerere Tasks (mehrere Dateien, unklare Specs, UI), damit die Erfolgsquote sich bewegen kann. Mehr Runs pro Task für belastbare Unterschiede. Ein zweites Modell (z. B. Haiku) zum Vergleich. Und ob der Agent im Diff nur das ändert, was der Task verlangt: in einem Testlauf hat er bei t5 zwei fremde Dateien angefasst, das prüft der Runner bisher nicht.
