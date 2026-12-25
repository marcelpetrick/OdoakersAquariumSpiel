# Zurückgestellte Updates

Abhängigkeiten, die bewusst nicht auf der neuesten Version stehen. Bei jeder Wartung wird die Liste neu
geprüft; ein Eintrag verschwindet erst, wenn das Update eingebaut und die Pipeline grün ist.

| ID    | Abhängigkeit                            | Benutzt       | Neueste | Grund                                                                                                                          | Nächste Prüfung                                 |
| ----- | --------------------------------------- | ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| MD-01 | `typescript`                            | 6.0.3         | 7.1.2   | `typescript-eslint` 8.77.0 erlaubt laut `peerDependencies` nur `>=4.8.4 <6.1.0`; die typgeprüften Lint-Regeln fielen sonst weg | sobald `typescript-eslint` TypeScript 7 erlaubt |
| MD-02 | `@types/node`                           | 24.19.5       | 26.6.12 | Die Typen folgen der Node.js-Version von CI und Docker (24), nicht der neuesten                                                | beim Wechsel auf ein neues Node.js-LTS          |
| MD-03 | `cross-spawn` (Override, nur Werkzeuge) | 7.1.2         | 8.0.0   | ESLint verlangt die 7er-Reihe; 7.1.2 ist deren neueste Version, `npm audit` meldet nichts                                      | sobald ESLint `cross-spawn` 8 verlangt          |
| MD-04 | Docker-Basis `node`, Alpine-Reihe       | 24.24.0, 3.24 | 3.25    | `nginx-unprivileged` 1.30 gibt es noch nicht für Alpine 3.25; beide Stufen bleiben auf derselben Reihe                         | sobald das nginx-Image Alpine 3.25 anbietet     |
| MD-05 | Docker-Basis `nginx-unprivileged`       | 1.30.6        | 1.31.x  | 1.30 ist die stabile Reihe, 1.31 die Entwicklungsreihe                                                                         | sobald eine neue stabile Reihe erscheint        |
