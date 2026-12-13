# Boom Tchack !

Un jeu de rythme et d'onomatopées : on **écrit** du beatbox comme on le prononce
(`Boum ts Pf ts`, `Tchak`, `Pf''`, `Brrr`, `B+Tss`), et le jeu le **joue**. Pop art, bulles de
BD, trame et tags dans une rue du Bronx.

## Jouer

Ouvrez `index.html` dans un navigateur (pas besoin de serveur ni de dépendances).
Le son est synthétisé en direct avec Web Audio.

Modes :

- **Studio** : composition libre ; on prépare la ligne suivante pendant que ça tourne, puis on l'enchaîne ou on la superpose en couche (à la fin de la boucle en cours).
- **Battle solo** contre MC Krash, en flow continu : la phrase de l'adversaire tourne en boucle pendant qu'on écrit, un mot = un temps et la phrase boucle sur sa propre longueur (pas de silence ajouté), le DROP s'enchaîne à la fin de la boucle. Deux règles : question-réponse, ou Simon (la chaîne grandit d'un mot). Chaque reprise ratée coûte un micro.
- **Versus** : la même battle à deux sur un appareil, avec ou sans chrono.
- **Oreille** : QTE, retrouvez la bonne écriture d'une boucle entendue.

## La grammaire en 30 secondes

- Un mot = un temps (une croche). Les syllabes d'un mot se partagent le temps : `tktk`.
- Les consonnes choisissent l'instrument (`b` kick, `pf` caisse, `tch` clap, `ts` charley…),
  les voyelles la hauteur (`i` aigu, `ou` grave).
- `boum` doux, `Boum` normal, `BOUM` accent.
- `.` silence, `Pf''` écho/flare, `K^3` chop, `Brrr` roulement, `B+Tss` accord, `(…)*2` répétition.

Spécification complète et pistes de game design : [docs/GRAMMAIRE.md](docs/GRAMMAIRE.md).

## Code

- `js/grammar.js` : analyseur de la grammaire, juges, contenus (fonctionne aussi sous Node).
- `js/audio.js` : boîte à rythmes synthétisée et séquenceur.
- `js/app.js` : interface et modes de jeu.
- `css/style.css` : la direction artistique.

## Publication

Chaque push sur `main` publie le jeu sur GitHub Pages
(workflow `.github/workflows/pages.yml`) : https://lekstonjm.github.io/boom-tchack/
