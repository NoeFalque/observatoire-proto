# observatoire-proto – consignes pour Claude Code

Prototype HTML fonctionnel de l'Observatoire (Enedis), service par service, fidèle au design system.

## Structure
- `src/<service>/` : sources (main.js, placeswitch.js, style.css, body.html, head.html, données dans `data/`).
- `src/<service>/build.py` : assemble la page dans `docs/services/<service>/`.
- `docs/` : site publié sur GitHub Pages (https://noefalque.github.io/observatoire-proto/), branche `deploy`.

## Publier (« publie », « pousse »)
1. Reconstruire chaque service modifié : `python3 src/mix-de-production/build.py`.
2. `git add -A` puis un commit en français qui résume les changements (une ligne de titre, puis le détail).
3. `git push origin main`, puis mettre `deploy` au niveau de `main` : `git push origin main:deploy`.
4. Vérifier que https://noefalque.github.io/observatoire-proto/services/mix-de-production/ répond (Pages met une à deux minutes).

## Règles
- Respecter le design system : valeurs dans `Base connaissance/Claude outputs/Documentation-OFTE/02_Design-system/Prototypage_HTML_DS.md`.
- Ne rien inventer ; ne jamais committer de secrets.
