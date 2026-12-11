# Observatoire – prototype HTML

Prototype fonctionnel de l'Observatoire (Enedis), construit petit à petit, service par service, en respectant le design system (variables, composants, documentation).

## Contenu

- `docs/` : le site publié sur https://noefalque.github.io/observatoire-proto/ (GitHub Pages, branche `deploy`).
  - `docs/services/mix-de-production/` : service Mix de production (Synthèse avec Sankey, Installations raccordées, Projets en attente ; sélecteur de territoire ; cartes d3-geo).
- `src/` : sources. Chaque service a son dossier et son `build.py`, qui assemble la page dans `docs/`.

## Construire

```
python3 src/mix-de-production/build.py
```

Pour tester en local : `cd docs && python3 -m http.server` puis ouvrir http://localhost:8000 (les données sont chargées avec `fetch`, l'ouverture directe du fichier ne marche pas).

## Données

Enedis Open Data (parc de production et projets en file d'attente par département, T1 2020 à T3 2026), contours des régions et départements simplifiés (gregoiredavid/france-geojson), listes des territoires (geo.api.gouv.fr). d3 v7 est chargé depuis cdnjs.
