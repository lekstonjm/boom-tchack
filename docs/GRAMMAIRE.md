# Boom Tchack — grammaire, vocabulaire et game design

Document de travail. Rien n'est figé : c'est une base à discuter.

## 1. L'idée de départ

Les beatboxers notent déjà leurs routines avec des lettres (`B t K t`, la « Standard Beatbox
Notation »). Boom Tchack va plus loin : au lieu d'une liste de symboles, on décrit une petite
**phonologie**. N'importe quelle onomatopée qu'on peut lire à voix haute devient jouable, et
sonne à peu près comme on la prononce.

Le lien avec la **sténo** : en sténotypie, on frappe plusieurs touches ensemble (un accord) pour
écrire une syllabe d'un coup, et on contracte les mots courants. Ici :

- l'**accord** `B+Tss` joue plusieurs sons sur le même temps (comme une frappe sténo) ;
- la **contraction** `tktk`, `boumtchak` met plusieurs sons dans un seul temps ;
- les **abréviations** (`B`, `Pf`, `K`) et les **mots longs** (`Boum`, `Tchak`) sont
  interchangeables : l'un est rapide à taper, l'autre est expressif.

## 2. Le temps : un mot = une croche

```
Boum ts Pf ts Boum Boum Pf ts      ← 8 mots = 1 mesure en 4/4
```

- Les espaces séparent les **temps** (une croche chacun).
- Toutes les syllabes d'un mot **se partagent son temps** : `tk` = 2 doubles-croches,
  `tkt` = un triolet, `tktk` = 4 triples-croches.
- `.` (ou `-`, `_`) = un temps de silence ; `...` = trois. Dans un mot : `B.t` = boum, silence, ts.
- `|` sépare les mesures (affichage uniquement).

## 3. La syllabe

```
syllabe = ATTAQUE  r*  VOYELLES  CODA?
          (son)  (roulement) (couleur) (fin)
```

### Attaque : quel instrument

| Consonnes | Instrument | Exemples |
|---|---|---|
| `b` `p` `bb` | grosse caisse | `B`, `Boum`, `P` |
| `d` | tom | `Doum`, `Dou` |
| `g` `bw` `gw` | sub-basse 808 | `Gummmm`, `Bwammm` |
| `pf` `pff` `ps` `ph` | caisse claire « Pf » | `Pf`, `PFF` |
| `tch` | clap « Tchak » | `Tchak`, `tcha` |
| `k` `c` `q` `x` `qu` | caisse sèche (rim) | `K`, `ka` |
| `kch` `kh` `kf` | caisse inspirée | `Kch` |
| `t` + voyelle | caisse claire sèche (militaire) | `Tak`, `TAkatak` |
| `t` `ts` `tz` (sans voyelle) | charley fermé | `t`, `ts`, `tk` |
| `tss…` `sh` `ch` | charley ouvert | `tsss`, `sh` |
| `s` | shaker | `s`, `sss` |
| `pssh` `psh` | crash | `Pssh` |
| `cl` `kl` `tl` `l` | clic de langue | `cl` |
| `m` `n` `hm` | basse bourdonnée | `mmm` |
| `w` `z` `v` `j` `wh` | scratch | `wiki`, `zigi` |
| `f` `h` `r` | souffle | `fff` |

L'attaque est lue de façon **gloutonne** (la plus longue d'abord) : `tch` avant `ts` avant `t`.

### Voyelles : la couleur

La voyelle règle la hauteur : `i`/`y` aigu → `é` → `e` → `a` neutre → `o` → `u` → `ou` grave.
`Boum` est plus grave que `Bim`. Une voyelle répétée (`Boooum`) allonge le son.

### Coda : la fin

Une consonne après la voyelle qui n'ouvre pas une nouvelle syllabe est une **coda** :

- `k`, `t`, `p`, `ck` : coupe sèche (`Tchak` est plus court que `Tcha`) ;
- `m`, `n` : ajoute une queue de basse (`Boum` = kick + bourdon) ; sur une sub-basse,
  répéter le `m` la fait tenir (`Gummmmm`) ;
- `w` : « wah », le filtre se ferme en fin de son (`BRoooowww`).

Principe d'**attaque maximale** : `tika` = `ti` + `ka` (deux sons), mais `tak` = un seul son
fini sèchement. `boumtchak` = `boum` + `tchak`.

### Allongement et roulement

- Répéter la dernière lettre de l'attaque allonge : `tsss` (charley ouvert), `pfff`, `mmm`.
- `r` après l'attaque = **roulement** (lip roll, trille) : `Brrr`, `Krr`.
- `r` **suivi d'une voyelle** sur `b`, `g`, `w`, `v`, `z`, `f` = **growl brostep** : scies
  désaccordées saturées, filtre qui wobble. Le nombre de `r` règle la vitesse du wobble :
  `BRooow` lent, `BRRRooow` rapide.

## 4. La nuance par la typographie

Comme en BD, la taille des lettres, c'est le volume :

| Écriture | Nuance |
|---|---|
| `boum` | ghost note (doux) |
| `Boum` | normal |
| `BOUM` ou `B!` | accent |

## 5. Les techniques

| Notation | Nom | Effet |
|---|---|---|
| `tktk`, `Bts` | contraction | plusieurs sons dans un temps |
| `Pf''` | écho / flare | rejoue la syllabe précédente en ghost, de plus en plus doux |
| `K^3` | chop | hache le mot 3 fois dans son temps |
| `Brrr` | roulement | trille rapide sur tout le temps |
| `B+Tss` | accord | sons simultanés (frappe sténo) |
| `wikiwikiwik~` | saturation | passe le mot dans la distorsion (brostep) |
| `ts*4` | répétition | 4 temps identiques |
| `(B ts Pf ts)*2` | groupe | répète un motif |

## 6. Sauvegarde et partage

Le Studio garde les lignes dans le navigateur (« Mes lignes » : sauver, charger, supprimer).
« Copier le lien » produit une adresse `?ligne=…` qui ouvre la ligne dans le Studio.
En battle, « Sauver ma dernière ligne » range la réponse qu'on vient de poser.

## 7. Enchaîner et superposer (Studio)

Le Studio fonctionne comme une table de DJ. La ligne qu'on écrit est un **brouillon** : elle
ne touche pas à ce qui tourne.

- **Enchaîner** (Entrée) : le brouillon remplace tout ce qui joue, **à la mesure suivante**.
- **Superposer** (Maj + Entrée) : le brouillon s'ajoute en **couche**, calé sur la mesure
  suivante. Chaque couche boucle sur sa propre longueur : une ligne de 6 temps sur une ligne
  de 8 temps donne de la polyrythmie.
- Sur chaque piste : **Muet**, **Éditer** (charge la piste dans le brouillon, puis « Mettre à
  jour la piste »), **Retirer** (à la mesure suivante).
- La 2ᵉ couche fait entrer le second beatboxer sur scène.

Sur téléphone, la zone de texte est cachée : on compose aux pastilles (avec `⌫` pour
retirer le dernier mot) et « Clavier » ressort la saisie au besoin. En battle, DROP et le
chrono restent collés en bas de l'écran.

## 8. Les modes de jeu (prototype)

1. **Studio** (libre) : voir section 7.
2. **Battle solo** contre MC Krash (Rookie, Pro, Légende) et **Versus** à deux sur le même
   appareil : la battle « Simon », ci-dessous.
3. **Oreille** (QTE) : on entend une boucle, on choisit la bonne écriture parmi trois avant la
   fin du chrono. C'est l'approche « jeu de rythme classique », et ça apprend la grammaire.

### La battle « Simon » : question-réponse

1. **Ouverture** : le premier joueur pose une phrase de 2 temps (MC Krash ouvre en solo).
2. **Écoute** : la phrase de l'adversaire est jouée deux fois, texte affiché, puis le texte se
   cache.
3. **Reprise + réponse** : on tape la phrase **de mémoire**, à l'identique, puis on **ajoute
   sa réponse** de même longueur. Cette réponse est ce que l'autre devra reprendre. Une réponse
   trop courte est complétée par des silences, une trop longue est coupée.
4. **Micros** : 3 chacun. Une reprise avec au moins une erreur coûte 1 micro. La comparaison
   se fait **à l'oreille**, temps par temps : instrument, position dans le temps, accent.
   `B` = `Boum` = `P`, `t` = `ts`, mais `Tak` ≠ `TAK`. Les ghost notes ne comptent pas.
5. **Montée** : tous les deux échanges, la phrase gagne un temps (2 → 8, 14 échanges).
6. **Victoire** : sans micro, on perd. Sinon, le plus de micros gagne ; à égalité, le cumul
   des points de style des juges départage.

Chrono d'écriture = base + secondes par temps à taper (reprise + réponse) :
Rookie 10 s + 3 s/temps, Pro 8 s + 2,2 s/temps, Légende 6 s + 1,6 s/temps. Plus le niveau est
haut, moins MC Krash se trompe et plus ses réponses sont techniques.

**Stratégie** : poser une réponse dure à retenir (contractions, accents placés, silences,
techniques), mais qu'on arrive soi-même à écrire avant la fin du chrono.

### Les juges (style de la réponse, pour le décor et le départage)

| Juge | Critères (poids) |
|---|---|
| DJ Trame · Technique | techniques 45 % (chops, flares, roulements, accords, échos, effets), variété d'instruments 30 %, densité de sons 25 % |
| Lady Bulle · Groove | kick sur le 1 et caisse sur les temps 2 et 4 (40 %), syncopes 35 %, nuances ghost/normal/accent 25 % |
| Grand Tag · Vitesse | temps restant au chrono 60 %, ambition de la ligne 40 % |

Chaque juge note sur 10. Tout est multiplié par la longueur (rapportée à la longueur demandée)
et par la validité (part de syllabes reconnues). Chaque carte affiche le détail des critères.

## 9. Pistes pour la suite

- **Mode QTE en défilement** : les syllabes arrivent sur une portée façon BD, on tape la
  touche (B, T, K…) au bon moment. Le clavier devient un clavier sténo (accords de touches).
- **Saisie sténo** : des accords de touches (ex. `S`+`K` = `Kch`) pour écrire plus vite que
  lettre par lettre, et récompenser la vitesse de frappe en battle.
- **Simon cumulatif** : variante où l'on reprend toute la chaîne depuis le début, pas seulement
  la dernière réponse.
- **Écoute seule** au niveau Légende : la phrase n'est jamais affichée, seulement jouée.
- **Public** : jauge de foule qui réagit en direct (cris, bras levés) selon le juge Groove.
- **Multijoueur en ligne** et partage de lignes par lien.
- **Synthèse vocale** : remplacer la boîte à rythmes par des échantillons de vraie voix (avec
  l'accord des beatboxers enregistrés), voire une voix synthétique qui « prononce » la ligne.
- **DA** : des cases de BD pour les rounds, des vignettes animées des juges, plus de persos
  (casquettes, doudounes, sneakers), le métro aérien en arrière-plan, la nuit.
