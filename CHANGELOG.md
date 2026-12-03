# Historique





## Script Exigences 06.19 — 03/12/2026 (Apps Script seulement, site inchangé)

- **Envoi depuis TotalRecoll** : le script Exigences accepte la publication de l’export Salesforce des exigences (modes publishbegin / publishchunk / publishcommit, même clé d’accès que l’Observatoire). Les lignes passent par un onglet masqué de transit ; au dernier moment seulement, RAPPORT est copié dans l’onglet masqué RAPPORT_SAUVEGARDE puis remplacé. Un fichier sans colonne d’exigence reconnue est refusé. À redéployer (Gérer les déploiements → nouvelle version).

## V6.74 — 03/12/2026

- **Obslide › filtres Observatoire** : à l’ouverture du générateur, l’Observatoire transmet, pour chaque opération de sa base, les valeurs de ses filtres globaux (année de certification, année de création, référentiel, type de programme, groupe MOA, avancement, maître d’ouvrage, région, département, profil, zonage) et le fait qu’elle soit dans sa base (hors opérations perdues ou abandonnées). Obslide applique les mêmes filtres, slide par slide, et retrouve exactement le panel affiché dans l’Observatoire.
- **Écran de chargement** : minuscule point de reflet sur le bord droit du verre du cadran du compteur d’eau.

## V6.73 — 03/12/2026

- **Obslide › Table des graphiques** : à l’ouverture du générateur, l’Observatoire transmet les sources réellement lues — nom du classeur Google Sheet, onglet, date de modification du classeur, date de lecture, version du script OPERATIONS et, si un complément TotalRecoll est appliqué, sa date d’envoi et les noms des fichiers chargés dans TotalRecoll. Obslide les écrit dans sa « Table des graphiques ».
- **Écran de chargement** : minuscule ombre fine sous le bord bas du verre du cadran du compteur d’eau.

## V6.72 — 02/12/2026

- **Exigences › répartition par cible** : une exigence est classée dans la cible du référentiel 2026 même si son intitulé diffère par les guillemets ou la ponctuation (« Charte « Chantier à faibles nuisances » » des versions M / N / O = Charte "Chantier à faibles nuisances"). Avant, l’ancien numéro « 3.1 » la plaçait en cible 3 : les exigences « Chantier à faibles nuisances » (charte, mission de suivi, bilan) sont désormais toutes en cible 2, en Neuf et en Rénovation.
- **Exigences des anciennes versions** : hors catalogue 2026, la cible vient de la numérotation des versions datées du référentiel (2022 et après, même structure en 4 cibles) ; la numérotation des versions à lettre (A à O), différente, n’est plus utilisée. Une exigence qui n’existe que dans ces anciennes versions reste « non classée » tant que sa cible n’est pas validée (table LEGACY_TARGETS de requirements.js). Contrôle sur l’export Salesforce du 24/09/2026 : une seule cible par exigence, 487 lignes sur 30 751 non classées (31 exigences anciennes, à valider). Obslide reçoit la colonne « Cible » ainsi calculée.
- **Exigences des anciennes versions (validé le 02/12/2026)** : 22 exigences qui n’existent que dans les versions à lettre (avant 2022) sont classées d’après les thèmes des référentiels 2026 — cible 1 : liste des contraintes, fonctionnement du site, mention Gestion globale ; cible 2 : chantier (suivi des consommations, bennes de tri, panneau d’information, poussières, recyclage des déchets niveaux A et C), végétation persistante au nord ; cible 3 : Bbio renforcé, compteurs d’énergie par usage, minuteurs / détecteurs de présence, coupe-veille, raccord eau chaude lave-linge, isolant d’origine renouvelable, bois d’une ressource locale ; cible 4 : proximité des services et transports, câbles blindés, qualité de l’air intérieur – suivi. Elles portent le repère « ancienne version » (survol : explication de leur effectif faible).
- **Écran de chargement** : minuscule reflet clair sur le verre du cadran du compteur d’eau.

## V6.71 — 30/11/2026

- **Générateur de rapports (Obslide)** : les opérations sans code interne (regroupées par numéro de contrat) sont bien transmises quand « Limiter au périmètre Observatoire » est décoché. Avant, elles partageaient toutes le même code vide et aucune n’était envoyée dès qu’une seule figurait dans le périmètre (ex. contrats annulés sans code).
- **Contrôle de réception** : l’envoi vers Obslide indique le nombre d’opérations et de lignes de toute la base ; Obslide signale les opérations qu’il n’a pas reçues (Obslide V29.28.3).

## V6.70 — 30/11/2026

- **Générateur de rapports (Obslide)** : tous les contrats de chaque opération sont transmis (avant : seulement le premier). Obslide reçoit ainsi les contrats annulés, abandonnés ou en version préliminaire d’une opération qui a aussi un contrat actif ; les contrats hors périmètre (case « Limiter au périmètre Observatoire » décochée) sont eux aussi transmis en entier. Les codes du périmètre ne changent pas.

## V6.69 — 27/11/2026

- **Recherche générale** : case « Labels & perf. seulement » — la recherche ne porte que sur les labels et performances recensés (tous les mots d’une expression dans le même intitulé) et filtre tout l’Observatoire.
- **Recherche ET / OU** : « & » (ou « ET » en majuscules) exige toutes les expressions — `cep -10% & Cep,nr -10%` ne garde que les projets qui ont les deux ; « | », « ; », « , » ou « ou » gardent l’une ou l’autre. « & » est prioritaire : `a & b | c` = (a et b) ou c. Choix mémorisé sur le poste.
- **Recherche** : une virgule collée entre deux lettres (« Cep,nr ») fait partie du mot et ne sépare plus deux recherches.
- **Écran de chargement** : minuscule ombre portée sous le reflet du point de rouille.

## V6.68 — 26/11/2026

- **Labels et performances › Mentions × performances** : recherche à plusieurs expressions (« | », « ; » ou « ou » : l’une ou l’autre), nombres comparés en mots entiers (« 10 » ne trouve plus « 100 ») ; boutons « Cocher les N résultats » / « Décocher les résultats » pour sélectionner d’un coup des intitulés proches (ex. « Cep -10% » et « Cep nr -10% »).
- **Écran de chargement** : minuscule reflet clair sur le point de rouille sous la tête de clou.

## V6.67.1 — 26/11/2026

- **Correctif de lenteur** : la V6.67 préparait et envoyait à Obslide tous les contrats hors périmètre à chaque ouverture du Générateur de rapports (plusieurs milliers de lignes), ce qui figeait l'Observatoire et Obslide. Ils ne sont plus envoyés qu'à la demande d'Obslide (case « Limiter au périmètre Observatoire » décochée). L'ouverture redevient aussi rapide qu'en V6.66.
- **Écran de chargement** : minuscule point de rouille au bout de la coulure sous la tête de clou.

## V6.67 — 26/11/2026

- **Générateur de rapports (Obslide)** : en plus des opérations du périmètre filtré, l'Observatoire transmet les autres contrats disponibles (`otherOperationRows`, mêmes lignes source, anonymisées si besoin, sans doublon). Obslide V29.25 propose la case « Limiter au périmètre Observatoire » : décochée, ses slides portent sur tous les contrats. Les exigences transmises restent celles du périmètre affiché.
- **Écran de chargement** : minuscule coulure grise sous la tête de clou du compteur d'eau.

## V6.66 — Publication depuis TotalRecoll
- TotalRecoll publie son tableau recollé (export Salesforce « Suivi tous contrats enrichi » complété par ExtracTerre) dans l'onglet
  OPERATIONS, avec la clé de l'Observatoire : plus de copier-coller dans la Sheet. Les liens partagés lisent ces nouvelles données.
- Sécurité : l'ancien contenu d'OPERATIONS est sauvegardé dans l'onglet masqué OPERATIONS_SAUVEGARDE ; les lignes transitent par un
  onglet masqué et OPERATIONS n'est remplacé qu'une fois toutes les lignes reçues. Refusé pour un lien partagé et en mode anonymisé.
- Script Code_Operations.gs 06.47 (à redéployer).
- Écran de chargement : minuscule éraflure claire sur l'enduit au-dessus de la tête de clou du compteur d'eau.

## V6.65 — Année de certification : date de décision CD
- Année de certification = année de « Certification: Date de décision CD » (certificat définitif), sinon de l'ancienne colonne
  « Date de décision de certification ». Les deux ne sont jamais remplies sur la même ligne : les décisions récentes sont dans la
  colonne CD. Avant, seule l'ancienne colonne était lue (export du 09/11/2026 : 18 opérations certifiées en 2026 au lieu d'environ 390).
- Jamais la date AP (attestation provisoire) ni la date de réception du dossier.
- Qualité & données : le diagnostic des années indique les deux colonnes lues.
- Écran de chargement : minuscule ombre portée de la tête de clou sous le trait de crayon du compteur d'eau.

## V6.64 — Générateur de rapports : transmission à Obslide même avec un stockage plein
- Le bouton « Générateur de rapports » ouvre toujours Obslide avec son jeton : Obslide reçoit les données de l'Observatoire par
  message même si le stockage du navigateur est plein (il est partagé par tous les sites de cedriccovarel.github.io). Avant, un
  stockage plein ouvrait Obslide sans jeton, et Obslide affichait « Lecture directe désactivée ».
- L'ancien périmètre enregistré est effacé avant d'écrire le nouveau.
- Écran de chargement : minuscule tête de clou sombre, avec son reflet, sous le trait de crayon de relève du compteur d'eau.

## V6.63 — Liens partagés : données techniques TotalRecoll incluses
- Création d'un lien : option « Joindre les données techniques TotalRecoll » (cochée si TotalRecoll est chargé). Seules les opérations
  du périmètre sont gardées (filtrage par le serveur). Les données sont enregistrées avec le lien dans l'onglet masqué
  OBSERVATOIRE_PARTAGES_COMPLEMENTS, compressées, et supprimées à la révocation. Le destinataire voit Solutions constructives,
  Énergie & transitions, Carbone & DPE comme l'administrateur (même fusion).
- Lien anonymisé : code interne pseudonymisé comme les lignes, n° de contrat et adresses retirés, noms pseudonymisés.
- « Liens existants » : « Mettre à jour TotalRecoll » remplace les données d'un lien par celles chargées maintenant.
- Script Code_Operations.gs 06.46 (à redéployer).
- Écran de chargement : minuscule trait de crayon de relève à gauche du cadran du compteur d'eau.

## V6.62 — Carte sur fond Plan IGN, export PDF, Territoires par ville
- Carte de la Vue d'ensemble sur fond **Plan IGN v2** (Géoplateforme : gratuit, sans clé, noms des villes et communes), avec
  OpenStreetMap en secours si le service IGN ne répond pas. Bibliothèque Leaflet 1.9.4 intégrée au site (`leaflet.js`, `leaflet.css`).
  Mêmes pastilles qu'avant (couleur d'avancement, pointillés = position approximative, regroupement des points proches, clic = fiche
  résumé, liste des non localisés). Les serveurs de tuiles ne reçoivent que zoom / ligne / colonne, jamais une donnée projet.
  Mode anonymisé : positions inchangées (commune si ≥ 5 projets, sinon département) et zoom limité au niveau 12.
- **Exporter en PDF** (vue affichée, A4) : fond de carte redessiné à ×1, ×2 ou ×4 la résolution de l'écran (choix « Netteté PDF » ;
  ×2 et ×4 gardent les noms lisibles quand on zoome dans le PDF), pastilles en vecteur numérotées. Chaque pastille est un lien vers sa
  fiche en annexe (code, nom, adresse, avancement, référentiel, logements, MOA, mentions, performances, tags), avec « Retour à la
  carte ». Projets non localisés : liste compacte des codes. Mode anonymisé : codes pseudonymisés, ni nom ni adresse. jsPDF 2.5.2
  (`jspdf.umd.min.js`) chargé seulement au premier export. Avancement affiché sur le bouton (tuiles chargées).
- **Territoires : Départements / Villes** (Vue d'ensemble et tableau de l'onglet Territoires). Ville = colonne « Ville » du Sheet,
  complétée par TotalRecoll ; graphies regroupées (« LILLE », « Lille Cedex ») mais homonymes de départements différents séparés ;
  clic = filtre croisé sur la commune. Mode anonymisé : communes de moins de 5 projets regroupées en « Autres communes ».
- Performances : un niveau RE2020 n'est plus compté deux fois (« Niveau IC Énergie 2025 » de la cellule Performance et
  « IC Énergie IC Énergie 2025 » de la colonne « Niveau IC Énergie ») ; « Voir Mentions » n'est plus une performance (comme Obslide V29.16).
- Correctif : les barres des encarts de la Vue d'ensemble (surfaces, territoires, maîtres d'ouvrage…) étaient vides (remplissage sans
  `display:block`) et les valeurs pouvaient sortir des encarts étroits.
- Écran de chargement : minuscule pastille de repère en laiton scellée dans l'enduit à droite du compteur d'eau.

## V6.61 — Stock C dans « Marge au seuil » (Carbone)
- Nouvelle jauge **Stock C** (kgC/m²) dans l'encart « Marge au seuil » de l'onglet Carbone, masquable depuis ⓘ comme les autres.
- Source : colonne « Stock C/m² » lue par ExtracTerre et envoyée par TotalRecoll (complément en mémoire), ou une colonne
  « Stock C » du Sheet si elle existe.
- Le Stock C n'a pas de seuil réglementaire : la jauge montre la répartition (médiane, 25 / 50 / 75 %, moitié centrale, min–max,
  opérations sous la médiane) sur une échelle de 0 à la valeur la plus haute. Aucune marge, aucun seuil inventé.
- Fiche projet, onglet Carbone : ligne « Stock C (kgC/m²) ».
- Présentation : agrandir le titre, les textes ou le bas de page décale maintenant le reste de la slide. L'en-tête et le bas de
  page prennent la hauteur de leurs textes, et la zone des visuels se place entre les deux (réduite si besoin) au lieu d'être
  recouverte. Le sur-titre, la mention « CONFIDENTIEL » et le numéro de page suivent les curseurs. La slide change pendant le
  glissement du curseur, pas seulement au relâchement. L'export PPTX suit les mêmes tailles : avant, elles plafonnaient (titre
  bloqué au-delà de ~61 px, bas de page au-delà de ~18 px).
- Présentation, encart « Marge au seuil » capturé : les textes à droite des jauges (marge, seuil médian, quartiles, moitié
  centrale…) suivent maintenant « Taille des textes ». Dans une slide, ces lectures s'étalent en largeur au lieu d'empiler 8
  lignes : l'encart est moins réduit (lectures ~6,9 → 8,8 px sur la slide par défaut, ~9,6 px au maximum).
- Écran de chargement : minuscule éclat d'enduit plus clair à gauche du compteur d'eau.

## V6.60

**Marge au seuil (Énergie & transition, Carbone & DPE)**
- Sous chaque jauge : seuils atteints par **25 %, 50 % et 75 % des opérations** (valeurs, dès 5 opérations), **moitié centrale** (de la valeur 25 % à la valeur 75 %) et **nombre d’opérations sous la médiane**.
- Sur la barre : repères **25 %** et **75 %** aux bords de la moitié centrale. Au survol de la bande (et de la légende) : définition en clair de la moitié centrale, avec ses valeurs min et max et sa position par rapport au seuil.
- Bouton **ⓘ** de l’encart : cases à cocher pour **afficher / masquer chaque jauge** (Cep, Cep,nr, Bbio, TIC, DH ; IC Énergie, IC Construction). Préférence gardée dans ce navigateur (aucune donnée).

**Écran de chargement**
- Minuscule tache d’humidité sur l’enduit, sous le robinet du compteur d’eau.

## V6.59

**Avancement : toutes les opérations se retrouvent**
- Sous les 8 étapes (Vue d’ensemble et Certification), trois tuiles « Sorties commerciales · hors statistiques » toujours visibles : **Annulées**, **Abandonnées**, **Perdues**, chacune avec la liste de ses opérations (code → fiche, projet, MOA, statut commercial, avancement BC, année de création ; « sans code » ou n° de contrat pour les lignes sans code interne).
- **Rapprochement** sous l’avancement : « N opérations dans la sélection = étapes (dont propositions commerciales en cours) + sans avancement exploitable + annulées + abandonnées + perdues » — le total suit les filtres. Sans filtre, lien avec la Sheet : lignes lues → opérations (lignes regroupées sous un même code, sans code ni nom, vides ; détail dans la fenêtre Données). Export du 30/09/2026 : 7 003 lignes → 6 073 opérations = 5 226 dans les étapes (dont 56 propositions) + 17 sans avancement + 753 annulées + 77 abandonnées.
- **Proposition commerciale en cours** : un contrat au Statut « Version préliminaire » est compté dans cette étape (règle validée), prioritaire sur un avancement BC « Non démarrée » ou vide ; une étape BC plus avancée est conservée. Export du 30/09/2026 : 56 contrats.

**Écran de chargement**
- Fine ligne de joint sur l’enduit au-dessus du compteur d’eau.

## V6.58

**Recherche : les opérations hors statistiques ne « disparaissent » plus**
- Une opération dont le statut commercial est annulé, perdu ou abandonné reste exclue des statistiques (comme avant), mais la recherche la signale désormais : « n opérations correspondantes hors statistiques », avec le code (clic → fiche), le nom et le statut commercial. Avant, la recherche répondait seulement « 0 opération retenue » (cas signalé : OPE-004683, « Annulé »).
- Le tableau vide de la recherche n’est plus affiché quand aucune opération n’est retenue.

**Écran de chargement**
- Minuscule point de rouille au pied de la vis droite du compteur d’eau.

## V6.57

**Solutions constructives : tout l’onglet au même format**
- Mode constructif, Chauffage, ECS, Ventilation et refroidissement passent au format des parois et des menuiseries : bandes 100 % alignées (verts de l’Observatoire, « Non renseigné », « Autre… » et « non précisé » en gris), tableau des familles ou combinaisons les plus fréquentes, « n opérations renseignées sur N », clic = filtre croisé.
  - Chauffage après travaux : bandes Vecteur et Système, combinaisons vecteur × système.
  - ECS après travaux : bandes Vecteur et Système, combinaisons vecteur × système.
  - Ventilation et refroidissement : une carte, deux bandes, combinaisons.
  - Mode constructif : une bande et les familles les plus fréquentes.
- Plus de bascule barres / camembert dans l’onglet ; les chiffres clés (R moyens, indicateur Ubat / TIC / DH) restent en tête.
- Règles du système de chauffage complétées : « chauffage électrique direct », « radiateurs / panneaux rayonnants électriques » → Électrique direct ; « chauffage collectif gaz », « chaufferie gaz » → Chaudière gaz.

**Écran de chargement**
- Fine ombre portée sous le boîtier du compteur d’eau.

## V6.56

**Import : lignes collées une colonne trop à gauche recalées automatiquement**
- Dans la Sheet OPERATIONS, certaines lignes ont leurs valeurs de « Zonage logement social 1/2/3 » à « TAG » écrites une colonne trop à gauche (sur l’export du 30/09/2026 : les 38 lignes techniques ; adresse dans « Zonage », structure de toiture dans « Mode constructif », gain Cep dans « Cep max », Cep initial dans « Ubat projet », tags dans « DPE GES après travaux final »…). Les colonnes ne pouvant pas être déplacées dans la Sheet, ces lignes sont **relues à la bonne place à l’import**, en mémoire seulement.
- Détection ligne par ligne, prudente : des colonnes au type non ambigu (classes DPE A–G, vecteurs, adresse, nature, année, structure, isolant, épaisseur, R, Ubat, TIC, Cep max, menuiseries) doivent être nettement plus cohérentes une fois décalées ; sinon la ligne n’est pas touchée. Les colonnes ajoutées par le script (type de programme) ne bougent pas. La cellule écrasée par le collage reste vide (jamais devinée).
- La fenêtre Données indique le nombre de lignes recalées. Fonctionne aussi pour les liens de partage (même lecture).
- Effet sur l’export du 30/09/2026 : barres de marge calculables (Cep 26 opérations, marge 29 % ; TIC 20 ; Bbio 8), Ubat 1,64 → 0,81 (−51 %), Cep initial → après 188 → 96 (−49 %), parois et menuiseries lisibles (Béton, laines minérales, PVC…).

**Règle métier : un raccordement RCU ne se dégrade pas**
- Chauffage et ECS : RCU (réseau de chaleur, chauffage urbain) avant travaux et un autre vecteur sans RCU après → signalé en Qualité & données (alerte), listé sous les transitions énergétiques (clic → fiche) et lien en rouge dans le flux. La donnée n’est pas corrigée. Documenté au Dictionnaire.

**Écran de chargement**
- Petit reflet clair sur le collier bleu du raccord du compteur d’eau.

## V6.55

**Solutions constructives : toitures, façades et planchers bas lus comme les menuiseries**
- Les cartes « Toitures / planchers hauts », « Façades / parois verticales » et « Planchers bas » passent au même format que les menuiseries : deux bandes 100 % alignées (Structure ou Type de plancher, Isolant) et le tableau des 5 combinaisons structure × isolant les plus fréquentes ; R moyen et épaisseur moyenne conservés en tête ; « n opérations renseignées sur N » ; clic sur un segment ou une ligne = filtre croisé.
- Un seul composant pour les quatre cartes (bandes + combinaisons), calcul testé dans newosb-core.js.
- Regroupements complétés (règles au Dictionnaire) : « laines de roche / de verre » au pluriel, flocage ou projection sans matériau → « Flocage / projection », isolant cité sans matériau → « Isolant non précisé » (gris, jamais deviné), toiture décrite seulement par combles ou rampants → « Combles / rampants ».
- Constat sur l’export du 30/09/2026 : 38 lignes techniques collées une colonne trop à gauche dans la Sheet (recalées à l’import depuis la V6.56).

**Écran de chargement**
- Petit joint noir entre le collier bleu et le tuyau du compteur d’eau.

## V6.54

**Vue d’ensemble : carte des projets géolocalisés et fiche résumé**
- Nouvelle carte pleine largeur sous les chiffres clés (et sous les résultats de recherche quand une recherche est active), avec un lien « Explorer » vers Territoires. Fond France et projection de la page Territoires ; aucune nouvelle bibliothèque ; seul service appelé : geo.api.gouv.fr, **par code département** (liste des communes), jamais avec une adresse.
- Un point par projet, couleur = avancement, légende cliquable (filtre croisé) ; la carte suit les filtres globaux. Points qui se chevauchent regroupés en pastille avec le nombre (clic = zoom, ou liste si les projets sont au même endroit). Zoom (+ / − / recentrer, molette) et déplacement à la souris ; sur mobile, carte moins haute et fiche en bas de l’écran.
- « Géolocalisé » : position précise (latitude / longitude valides) ; sinon position approximative au centre de la commune (code INSEE), pastille en pointillés ; sinon non localisé, avec la liste. Toujours « n projets géolocalisés sur N », et « échantillon faible » sous 5.
- **Fiche résumé** au clic (Échap ou clic à côté pour fermer) : nom et code, adresse, avancement exact, mentions / labels et performances, **tags de la dernière colonne de la Sheet (« TAG »)** — uniquement ceux-là, ligne masquée s’il n’y en a pas — et « Ouvrir la fiche complète ».
- **Confidentialité** : en mode anonymisé et dans les liens de partage anonymisés, ni adresse, ni nom, ni coordonnée exacte (le script les retire déjà) ; le projet est placé au centre de sa commune si elle compte au moins 5 projets de la sélection, sinon au centre du département ; code pseudonymisé ; la fiche indique que l’adresse est masquée. Rien n’est écrit dans localStorage / sessionStorage.
- Correctif : une latitude / longitude écrite avec une virgule (« 44,8378 ») était ignorée ; elle est maintenant lue.
- Constat sur l’export du 30/09/2026 (Sheet seul) : 0 projet géolocalisable — colonnes « Code INSEE » et « Ville » vides, pas de colonnes latitude / longitude, « Code postal » contenant des noms de personnes. Les positions viendront du complément TotalRecoll (latitude / longitude / INSEE) ou d’un remplissage de ces colonnes.

**Écran de chargement**
- Petite étiquette blanche « relevé » suspendue par un fil à la vis gauche du compteur d’eau.

## V6.53

**Croiser les données : onglet rendu utilisable**
- Diagnostic sur l’export du 30/09/2026 : la paire par défaut (IC Construction max × IC Construction) n’avait qu’**une** opération comparable ; l’écran était donc vide ou presque.
- **Axes par défaut intelligents** : au chargement, la paire qui a le plus d’opérations comparables parmi Cep × Cep max, Bbio × Bbio max, TIC × TIC ref, Ubat avant × Ubat projet, Cep initial × Cep après travaux, surface × logements, IC Énergie × IC Construction. Le choix de l’utilisateur est gardé pendant la session (en mémoire, rien dans le stockage du navigateur).
- **Sélecteurs** : chaque indicateur affiche son effectif « (n) », liste triée par effectif, indicateur vide désactivé « aucune donnée ». Moins de 5 points : « ⚠ échantillon faible » ; 0 point : message d’aide avec un bouton vers la meilleure paire disponible.
- **Lecture du nuage** : ligne y = x quand un axe est le seuil de l’autre (sous la ligne = sous le seuil), sinon médiane de chaque axe en pointillés ; couleur par référentiel, avancement ou mention (légende cliquable = filtre croisé) ; valeurs aberrantes hors cadre (au-delà du 99e percentile ET de Q3 + 3 × écart interquartile, pour ne jamais rogner un petit échantillon sain) avec « n valeurs hors cadre » cliquable ; échelle log en option ; survol : code, nom (hors mode anonymisé), X, Y, ratio ; clic : fiche (inchangé).
- **Vue Tableau** : code, projet, X, Y, ratio, avancement, paginé ; **export CSV** de la vue (mode anonymisé : codes pseudonymisés, ni nom ni montant).
- Jalons carbone 2028 / 2031 conservés, affichés seulement quand un axe est IC Construction (option de couleur « par jalon carbone »).
- Correctif de confidentialité : en mode anonymisé, le vrai code projet d’une opération technique n’apparaît plus (listes « hors seuil » et dégradations DPE de la V6.51, nuage, tableau, CSV).

**Écran de chargement**
- Fine flèche bleue « sens d’écoulement » sur le côté droit du boîtier du compteur d’eau.

## V6.52

**Solutions constructives : menuiseries extérieures**
- La carte « Menuiseries extérieures » (3 petits graphiques) est remplacée par **trois bandes 100 % alignées** (Matériau, Vitrage, Occultation), du plus gros segment au plus petit, dans les verts de l’Observatoire (« Non renseigné » et « Autre » en gris), avec nom, % et nombre d’opérations dans le segment quand la place le permet, sinon une ligne « Autres : … » sous la bande. Plus de bascule barres / camembert sur cette carte ; ton sobre, sans pictogramme.
- Tableau **« Combinaisons les plus fréquentes »** (top 5, première ligne en gras) : % = opérations ayant EXACTEMENT cette combinaison, sur les opérations ayant au moins un champ menuiserie.
- Base affichée : « n opérations renseignées sur N », mention d’échantillon faible ; jamais de pourcentage sur une base vide.
- Regroupements des textes libres revus (règles au Dictionnaire, testées sur des exemples réels) : Matériau PVC / Bois / Aluminium / Matériaux combinés ; Vitrage Triple / Double argon (« argon » ou « Ar » isolé) / Double ; Occultation Volets roulants / Persiennes – battants / Stores / Occultations combinées / Autre.
- Clic sur un segment ou une ligne du tableau = filtre croisé (réinitialisable, clavier Entrée sur une ligne). Tableau défilable horizontalement sur mobile ; aria-label sur chaque bande.

**Écran de chargement**
- Petite plaque de numéro de série sombre en haut du boîtier du compteur d’eau, entre les deux vis.

## V6.51

**Énergie & transition, Carbone & DPE : lecture en médiane et barre de marge**
- Les anciennes jauges (zone rouge et trait fixes à 74 % de la barre, sans lien avec le seuil ; curseur sur la *moyenne*) sont remplacées par une **barre de marge** pour Cep, Cep,nr, Bbio, TIC, DH, IC Énergie et IC Construction :
  - le seuil est une **butée** (trait noir, « SEUIL ») ; plus de zone rouge ;
  - ratio valeur ÷ seuil **opération par opération**, sur les seules opérations ayant la valeur ET son seuil ; le point est la **médiane des ratios**, la valeur médiane est écrite au-dessus ; moitié centrale (1er–3e quartile) à partir de 5 opérations ; « marge x % » = 1 − médiane des ratios, et « seuil médian » ;
  - moins de 5 opérations : point en anneau orange et « ⚠ échantillon faible (n) » ; aucune opération : barre grise « Non calculable » avec la raison (jamais un faux 0 %) ;
  - une valeur **au-dessus de son seuil** est écartée de la médiane, listée (« ⚠ n hors seuil : à contrôler », clic sur le code → fiche) et signalée en Qualité & données (alerte) ;
  - DH sans DH max : seuil par défaut 1 250 °C·h, indiqué sous la barre ;
  - aria-label sur chaque barre ; l’information n’est jamais portée par la seule couleur.
- KPI en tête : lecture principale en **médiane** ; la moyenne reste en information secondaire (« tirée par les extrêmes »).
- **Ubat** et **Cep initial → Cep après travaux** : médiane avant → médiane après (−x %), n ; Ubat hors plage 0,1–5 W/m².K écarté et signalé en Qualité.
- **DPE en escalier** (énergie et GES) à la place des flux et des barres de gain : classes A→G aux couleurs officielles, carrés « avant » à gauche et « après » à droite (1 carré = 1 opération, regroupés au-delà de 12 par ligne), histogramme du gain de classes par opération avec une colonne rouge « dégradation (à corriger) ». Toute dégradation est listée (clic → fiche) et signalée en Qualité ; la donnée n’est pas corrigée par l’Observatoire. Clic sur une classe ou un gain = filtre croisé, comme avant.
- Qualité & données : nouveaux contrôles Cep,nr / TIC au-dessus du seuil, DH au-dessus du seuil par défaut, Ubat hors plage, DPE dégradé.
- Dictionnaire : médiane, marge au seuil, avant → après, gain de classes DPE ; Cep,nr, TIC, Cep initial / après travaux.

**Écran de chargement**
- Vanne d’arrêt sous le compteur d’eau : poignée rouge ouverte pendant l’arrosage, fermée sinon.

## V6.50

- **Complément TotalRecoll plus utile** (analyse sur le Sheet réel : seules ~150 opérations recevaient des données, et une seule ligne par opération) :
  - **tous les bâtiments** d’une opération sont repris : quand le Sheet n’a qu’une ligne pour une opération à plusieurs bâtiments, les bâtiments suivants sont ajoutés à l’opération (identifiants + valeurs ExtracTerre seulement, en mémoire) ; leurs valeurs comptent dans les moyennes et les répartitions, sans changer les nombres d’opérations, de logements ni le contrôle de l’avancement ;
  - une cellule du Sheet qui n’est qu’un **bouche-trou** (« NC », « - », « #N/A », « n/d »…) est remplie comme une cellule vide ;
  - **code postal, code INSEE, latitude, longitude ou année illisibles** dans le Sheet (ex. un nom de personne dans « Code postal ») sont remplacés par la valeur ExtracTerre si elle est valide, et listés à part (« Voir les valeurs illisibles corrigées ») ; une valeur lisible différente reste un écart (Sheet conservé) ;
  - le panneau montre **ce que le complément apporte, champ par champ** : nombre d’opérations renseignées avant → avec le complément (ville, coordonnées, chauffage, isolants, Bbio, Cep, DH, IC…).
- Toujours rien de stocké ni d’envoyé ; les liens partagés lisent le Sheet seul.

**Écran de chargement**
- Petit plomb de scellé rouge accroché au raccord du compteur d’eau.

## V6.49

- **Complément TotalRecoll** (fenêtre Données, source Apps Script) : « Ouvrir TotalRecoll », faire le recollement, puis « Envoyer à l’Observatoire » dans TotalRecoll. Les valeurs techniques ExtracTerre remplissent uniquement les cellules **vides** du Sheet OPERATIONS (et ajoutent les colonnes qu’il n’a pas, ex. DH ZT) ; une valeur déjà présente dans le Sheet est gardée et listée comme écart.
- Rapprochement par n° de contrat (0000xxxx) puis code OPE ; bâtiments appariés dans l’ordre des lignes du Sheet. Opérations absentes du Sheet, conflits contrat / OPE et nombres de bâtiments différents sont signalés, jamais ajoutés.
- Rien n’est stocké ni envoyé : échange d’onglet à onglet (même origine, seul l’onglet TotalRecoll ouvert par l’Observatoire est écouté), complément gardé en mémoire de l’onglet et réappliqué à « Recharger ». « Retirer le complément » revient au Sheet seul.
- Les liens partagés continuent de lire le Sheet seul (le script OPERATIONS ne connaît pas le complément).

**Écran de chargement**
- Petit moyeu sombre au pivot de l’aiguille du compteur d’eau.

## V6.48

- Graphiques **Labels** (Certification par année, Territoires par région) : le nombre d'opérations est écrit dans chaque segment de l'empilement (quand le segment est assez grand pour être lisible ; sinon au survol), en plus du total conservé au-dessus / au bout de la barre.

**Écran de chargement**
- Quatre repères de graduation autour du cadran du compteur d'eau.

## V6.47

- **⚙ Personnaliser** (barre latérale) : sur chaque onglet (sauf Exigences et Présentation), déplacer les encarts (glisser-déposer ou ↑ ↓, ← → dans une ligne de 2-3 encarts) et masquer ceux qui ne servent pas. Réglage mémorisé par onglet dans ce navigateur ; « Réinitialiser cet onglet » revient à l'affichage d'origine ; « Terminer » ou Échap pour sortir.
- Pendant la personnalisation, les encarts ne réagissent pas aux clics (pas de filtre déclenché par erreur) ; les encarts masqués restent visibles en grisé pour pouvoir les réafficher.
- Graphiques **Labels** (Certification et Territoires) :
  - « Avec dérogation de points » et « Sans dérogation de points » regroupés automatiquement sous le même label (désactivable) ;
  - bouton **Regrouper** : cocher plusieurs labels et leur donner un nom (ex. « Label biosourcé 2024 1er niveau ») ; groupes mémorisés dans ce navigateur, supprimables ;
  - « Sans mention » n'est plus compté comme un label ;
  - couleurs en déclinaison de verts.

**Écran de chargement**
- Collier de raccord bleu à la sortie du tuyau du compteur d'eau.

## V6.46

**Vue d'ensemble**
- L'encart « Opérations retenues » de la recherche peut être **réduit** (bouton « Réduire » / « Afficher la liste », mémorisé dans le navigateur).
- Chiffres clés : 5e chiffre **Surface cumulée** (m², colonne « Total surface » de OPERATIONS, une fois par opération ; nombre d'opérations renseignées indiqué).
- Nouvel encart **Répartition des surfaces par référentiel** (m² cumulés, clic = filtre référentiel).
- Nouvel encart **Bâtiments et logements par type** : logement individuel (dont groupé), logement collectif et total, d'après le type de programme calculé.

**Certification**
- Nouvel histogramme empilé **Labels par année de création** : avec une recherche, seuls les labels qui y répondent (ex. « biosourcé 2024 » → 1er, 2e, 3e niveau) ; sans recherche, tous les labels et mentions (8 premiers + « Autres labels »). Bascule Toutes / En cours / Certifiées.

**Territoire**
- Même graphique par **région**, en barres empilées horizontales.

Aucun changement du script Apps Script.

**Écran de chargement**
- Deux vis de fixation en haut du boîtier du compteur d'eau.

## V6.45

- Fenêtre « Données », encart « Source réellement lue » : nouvelle ligne **Lignes non comptées** quand le nombre d'opérations est inférieur au nombre de lignes lues, avec la raison (lignes regroupées sous un même code, lignes sans code interne ni nom d'opération, lignes vides) et, dans « Voir les lignes non comptées », les codes concernés et les **numéros de ligne du classeur**. Les codes respectent le mode anonymisé.
- Script OPERATIONS V06.45 (numéros de ligne dans chaque bloc lu) : **mettre à jour Code_Operations.gs puis créer une nouvelle version du déploiement.** Avec un script plus ancien, les raisons s'affichent mais les numéros de ligne peuvent manquer.

**Écran de chargement**
- Reflet fixe sur la vitre du cadran du compteur d'eau.

## V6.44

- Fenêtre « Données », encart « Source réellement lue » :
  - bouton **Ouvrir le classeur lu ↗** : ouvre exactement le classeur Google que lit le script (lien fourni par le script) ;
  - version du script OPERATIONS affichée ;
  - **Vérifier une opération dans les lignes lues** : code, n° de contrat ou nom → absente des lignes lues, ligne ignorée (ni code ni nom), lignes regroupées sous un même code, lue mais hors statistiques (étape perdue / abandonnée / annulée), lue mais masquée par les filtres ou la recherche, ou lue et affichée.
- Script OPERATIONS V06.44 (lien du classeur dans la réponse « meta ») : **mettre à jour Code_Operations.gs puis créer une nouvelle version du déploiement.**

**Écran de chargement**
- Petite étiquette « m³ » sous le cadran du compteur d’eau.

## V6.43

- Recherche de la vue d’ensemble plus exhaustive :
  - plusieurs recherches à la fois, séparées par une virgule, « ; », « | » ou « ou » (ex. « Biosourcé 3e niveau 2024, Biosourcé 2e niveau 2024, Biosourcé 1er niveau 2024 ») ;
  - mots dans n’importe quel ordre ; « 3ème », « 3eme », « 3e », « troisième » et « 3 » sont équivalents (idem 1er / première, 2e / second) ;
  - une recherche qui contient un nombre doit se trouver entière dans une même mention (ou un même champ) : « Biosourcé niveau 3 2024 » ne retient pas une opération « Biosourcé 2024 niveau 1 » + « BBCA niveau 3 ».
- Infobulle sur le champ de recherche avec ces règles.

**Écran de chargement**
- Halo bleu pâle autour du cadran du compteur d’eau pendant l’arrosage.

## V6.42

- Fenêtre « Données » (et seulement elle) : encart « Source réellement lue » avec le nom du classeur Google, l’onglet, le nombre de lignes lues (et les lignes exploitables), la date de dernière modification du classeur et l’heure de lecture par l’Observatoire. Permet de vérifier qu’une mise à jour du tableau « Tous contrats » est bien prise en compte.
- Script OPERATIONS V06.42 : la réponse « meta » ajoute ces informations (aucune donnée métier). **Mettre à jour Code_Operations.gs puis créer une nouvelle version du déploiement** ; sans cela, l’encart indique « non communiqué ».

**Écran de chargement**
- Une goutte perle au robinet du compteur d’eau pendant l’arrosage (absente si mouvements réduits).

## V6.41

- Vue d’ensemble, recherche par mot-clé (ex. « crèche ») : une carte liste les opérations trouvées ; « Retirer » écarte un faux positif (opération qui cite le mot sans en être une), « Remettre » / « Tout remettre » l’annule. Les opérations retirées sortent de tous les onglets, du générateur et des liens de partage tant que la recherche est active.
- Exigences : la recherche de la vue d’ensemble s’applique (seules les exigences des opérations trouvées, moins celles retirées), avec un bandeau qui la rappelle et un bouton « Retirer la recherche ».
- Partage : un lien créé pendant une recherche gèle les opérations retenues (déjà le cas) ; le résumé du lien indique aussi le nombre d’opérations retirées à la main.

**Écran de chargement**
- Le totaliseur du compteur d’eau se remplit pendant l’arrosage (à moitié et fixe si mouvements réduits).

## V6.40

- Exigences, recherche manuelle : un clic sur un résultat déplie la liste des opérations concernées dans la sélection (code, programme, maître d’ouvrage, département, année, référentiel, nombre d’occurrences), triée par occurrences ; un clic sur le code ouvre la fiche de l’opération. Le bouton « Filtrer la page sur cette exigence » remplace l’ancien clic sur le résultat. Codes, programmes et MOA suivent le mode anonymisé.

**Écran de chargement**
- Un voyant bleu clignote sur le compteur d’eau pendant l’arrosage (fixe si mouvements réduits).

## V6.39

- Exigences : « Compteur général d’eau par bâtiment et par type d’usage » (BEE Logement Rénovation) et « Compteurs d’eau par bâtiment et par type d’usage » (BEE Logement Neuf) sont comptées comme une seule exigence (intitulé Neuf) dans tous les décomptes et dans les lignes transmises à Obslide.

**Écran de chargement**
- Un compteur d’eau est posé en façade à la végétalisation ; son aiguille tourne vite pendant l’arrosage (immobile si mouvements réduits).

## V6.38

**Compatibilité des exigences avec les mentions : référentiels 2026 complétés**
- BEE Tertiaire Neuf (04/05/2026) : 16 mentions (BPE, BPEC, Taxinomie Atténuation / Adaptation, Horizon Zéro Carbone, BBCA, BBCA Contribution Neutralité, Biosourcé 2024, E+C-, Effinergie+, BEPOS 2013, BBC / BEPOS / BEPOS+ 2017, BEPOS / BEPOS+ RE 2020) et ses 122 exigences.
- BEE Tertiaire Rénovation (04/05/2026), nouvelle famille : Taxinomie Atténuation / Adaptation, BBCA, BBC Effinergie Rénovation tertiaire ; 72 exigences.
- BEE Tertiaire Exploitation (05/03/2026) : Label BBCA Exploitation et Engagement BBCA Exploitation (1.7 + un niveau 6.1-6.3 / 6.4-6.6) ; 72 exigences.
- BEE Logement Rénovation passe à la version du 04/05/2026 : mentions et marques identiques à la version du 18/06/2025 (vérifié), exigence 3.3.3 « Chauffage basse consommation » ajoutée.
- Règles lues dans le texte des mentions et les tableaux de l'annexe 2 ; un niveau supérieur non écrit n'est jamais compté, les écarts texte / tableau sont signalés comme ambiguïtés.

**Écran de chargement**
- Un reflet de soleil balaie le panneau Prestaterre Certification une fois planté.

## V6.37

- Présentation : marge du haut réduite à 1 cm (au lieu de 2 cm).
- Générateur de rapports : l'intitulé de l'exigence de référence est transmis à Obslide, qui reconnaît ainsi les exigences obligatoires d'une mention ou d'un profil quelle que soit la version du référentiel.
- Écran de chargement : le papillon projette son ombre au sol.

## V6.36

**Présentation : mise en page pour Google Slides**
- Slides (hors couverture) : marge de 2 cm en haut ; le contenu est réduit d'un bloc et reste modifiable à l'export.
- Couverture : nouveau bandeau Prestaterre Certifications, date sous le titre, plus de logo ni de « Confidentiel » en bas de page, plus de barre verte (les champs « Texte bas de page » et « Mention confidentialité » de la couverture disparaissent).
- Générateur de rapports : le profil spécifique des dossiers est transmis à Obslide (sauf en mode anonymisé) pour les pastilles « obligatoire pour ce profil ».

**Écran de chargement**
- Un papillon butine le massif fleuri une fois les fleurs écloses (posé si mouvements réduits).

## V6.35

**Partager : archivage des liens et journal d’archives**
- Dans « Liens existants », chaque lien a un bouton **Archiver** : il quitte le tableau de bord et passe dans le **Journal d’archives** (encart repliable sous le tableau), où les liens sont regroupés par mois et année d’archivage, du plus récent au plus ancien.
- Le journal affiche les mêmes informations que le tableau de bord : nom, résumé du périmètre, onglets, opérations, dates de création et d’expiration, statut, ouvertures, personnes identifiées, filtres autorisés, ainsi que la date d’archivage. **Restaurer** remet un lien dans le tableau de bord.
- Archiver ne coupe pas l’accès : un lien encore actif continue de fonctionner jusqu’à son expiration (une confirmation le rappelle). Pour couper l’accès, révoquer le lien, y compris depuis le journal.
- Script OPERATIONS 06.35 : mode `shareArchive` et colonne « Archive le (ms) » ajoutée à `OBSERVATOIRE_PARTAGES` (les liens existants restent valables). **À faire** : recopier `Code_Operations.gs` dans Apps Script et publier une nouvelle version du déploiement.

**Écran de chargement**
- En fin de chantier, le technicien plante un panneau **Prestaterre Certification** à côté du bâtiment rénové.

## V6.34.1

- Correctif : l’en-tête de `Code_Operations.gs` indiquait encore V6.32 alors que le code était déjà en 06.34 (constante `VERSION`). Aucun changement de fonctionnement : si la V6.34 du script est déjà déployée, rien à refaire.
- Écran de chargement : la pompe à chaleur est en marche (voyant vert, souffle d’air rejeté par le ventilateur).

## V6.34

**Partager : « Copier le lien » sur les liens existants**
- Dans « Liens existants », chaque lien actif a un bouton **Copier le lien** à côté de « Prolonger » et « Révoquer » : le lien n’a plus besoin d’être copié au moment de sa création.
- Script OPERATIONS 06.34 : le jeton de chaque nouveau lien est conservé dans les propriétés du script (lisibles par les seuls éditeurs du script, jamais dans le classeur, où seule l’empreinte reste) et renvoyé uniquement à l’administrateur connecté avec la clé. Il est effacé à la révocation.
- Limite : les liens créés avant la V6.34 n’ont pas été conservés ; leur bouton est grisé. Pour en obtenir un recopiable, créer un nouveau lien.
- **À faire** : recopier `Code_Operations.gs` dans le projet Apps Script et redéployer (nouvelle version).

**Écran de chargement**
- Massif fleuri au pied de la façade : les tiges poussent puis fleurissent pendant la végétalisation.

## V6.33

- **Écran de chargement, grande passe de réalisme** :
  - **camion de livraison** : à chaque étape (isolation, menuiseries, énergie, végétalisation), un camion plateau arrive, freine (feux stop), déplie son bras de grue auxiliaire, dépose le matériau de l’étape sur la palette (isolant, fenêtres, panneaux solaires, bacs de sedum), replie le bras et repart. Roues qui tournent, suspension, chauffeur en cabine, pare-brise qui reflète le ciel, poussière et fumée d’échappement au démarrage, ombre portée ;
  - la palette n’apparaît qu’une fois livrée ; palette en bois et matériaux en volume (film, sangles, cadres) ;
  - grue plus réaliste : lest béton, membrures en relief, contrepoids en blocs, moufle sur le câble ;
  - cônes de signalisation posés avec la clôture de chantier ;
  - animations réduites : camion garé, sans mouvement.

## V6.32

- **Export Google Slides entièrement modifiable**, comme celui d’Obslide : chaque slide de l’onglet Présentation est convertie en objets natifs (zones de texte modifiables aux mêmes coupures de lignes, formes et dégradés, images d’origine, graphiques SVG vectoriels avec leurs textes) par le moteur d’export d’Obslide (`obslide-pptx.js`, copie de la V1.1.0). Le fichier est converti en présentation Google Slides par le script Apps Script OPERATIONS (API Google Drive) et s’ouvre dans la fenêtre Google, comme avant.
  - **À faire une fois** : mettre à jour `Code_Operations.gs` (V6.32), redéployer, puis exécuter `testerGoogleSlides()` dans l’éditeur Apps Script pour accepter l’autorisation Google Drive.
  - Tant que le script n’est pas à jour, ou si la conversion échoue, la présentation modifiable est téléchargée en PPTX : l’importer dans Google Drive puis l’ouvrir avec Google Slides.
  - Toujours refusé sur un déploiement anonymisé et avec un lien de partage, comme l’ancien export.
- **Écran de chargement** : les ombres des nuages glissent sur le sol et la façade, plus nettes à mesure que le ciel se dégage.

## V6.31

- **Croisement Mentions × performances** : deux nouvelles vues à côté de la liste et de la matrice.
  - **Camembert par label** : un camembert par label (ou mention) montre la répartition de ses performances. Les cases cochées choisissent les labels et les performances affichés ; sans case cochée, les 6 labels les plus fréquents et toutes les performances sont montrés. Cliquer sur une performance de la légende filtre la page sur ce couple label + performance.
  - **Récapitulatif par label** : un tableau donne, pour chaque label, son nombre d’opérations, ses trois performances les plus fréquentes (nombre et part des opérations du label) et le nombre de performances distinctes. Les mêmes cases à cocher s’appliquent.
  - Les couleurs des performances sont celles des tuiles et du camembert de la carte « Niveaux de performance ».
- **Écran de chargement, rendu tendant vers le photoréalisme** :
  - textures procédurales (grain de l’enduit et de la pierre, trottoir, gazon dense), générées une fois sans aucune image externe ;
  - lumière chaude du soleil sur toute la scène, rayons discrets quand le ciel se dégage, léger vignettage ;
  - ombre portée du bâtiment adoucie ;
  - second plan de ville avec fenêtres, brume d’horizon (perspective atmosphérique) qui se lève avec le chantier ;
  - reflets de nuages qui glissent sur les vitrages neufs et profondeur intérieure des fenêtres.

## V6.30

- **Labels et performances** :
  - En vue tuiles, les cartes « Mentions et labels » et « Niveaux de performance » sont colorées : chaque mention ou niveau a sa propre couleur (liseré, fond teinté, pastille).
  - Nouvelle vue « Camembert » pour ces deux cartes, avec les mêmes couleurs que les tuiles. Les parts sont calculées sur les occurrences : une opération peut cumuler plusieurs mentions ou niveaux.
- **Écran de chargement plus réaliste** :
  - ciel en dégradé avec soleil voilé puis net, nuages volumineux, silhouette de ville en arrière-plan ;
  - trottoir, ombres portées, herbe, arbres ombrés ;
  - bâtiment en relief : mur latéral, joints de pierre, toiture en tuiles, gouttière, fenêtres avec reflets et appuis ;
  - échafaudage avec planches et garde-corps, pompe à chaleur en volume ;
  - fumée de CO₂ diffuse au lieu de nuages pleins ;
  - technicien avec gilet haute visibilité, pantalon, chaussures de sécurité, bras qui balancent et ombre au sol.

## V6.29

- **Obslide — cibles des exigences** : l’Observatoire transmet la cible (1 à 4) de chaque exigence, calculée avec ses propres règles (catalogue du référentiel, intitulé de référence « 1.2.3 … », numéro, thème) ; la slide Exigences d’Obslide l’utilise, d’où une répartition par cible identique à l’onglet Exigences. Pour un export RAPPORT importé à la main, Obslide lit aussi la cible dans une colonne « Cible » ou dans le premier chiffre de l’intitulé (« 1 - … », « 2. … ») ou de l’intitulé de référence (Obslide V29.9.4).
- **Écran de chargement** : palette de matériaux au pied de la grue (isolant, fenêtres, panneaux solaires) qui se vide à mesure que l’étape avance.

## V6.28

- **Pont Observatoire → Obslide corrigé** :
  - La slide Exigences reçoit exactement les lignes affichées par l’onglet Exigences de l’Observatoire (avec ses propres filtres) : mêmes dossiers analysés, mêmes exigences retenues. Auparavant, elle recevait les exigences des opérations filtrées par les filtres globaux, que l’onglet Exigences n’utilise pas, d’où des chiffres différents.
  - Les autres slides reçoivent les lignes source des opérations affichées, converties par Obslide avec son propre code (comme avec sa propre source) : plus d’écart de format entre les deux applications.
  - À la réception, les filtres propres aux slides gardés d’une session précédente d’Obslide sont remis à zéro (ils pouvaient masquer les opérations reçues). Chaque étape est isolée : un problème s’affiche au lieu de bloquer silencieusement toute la réception.
- **Écran de chargement** : clôture de chantier et panneau « Rénovation en cours », posés avec l’échafaudage et retirés à la végétalisation.

## V6.27

- **Obslide reçoit les données de l’Observatoire** : ouvert depuis « Générateur de rapports », Obslide demande à la fenêtre de l’Observatoire les opérations filtrées et les lignes RAPPORT de ces opérations. Plus d’import à faire pour les slides Exigences, ni de source à connecter dans Obslide. Échange de fenêtre à fenêtre, en mémoire, limité à la même origine (rien n’est enregistré) ; en mode anonymisé, les données transmises sont anonymisées. Obslide V29.9.2.
- **Écran de chargement** : une grue de chantier se monte avec l’isolation, livre le matériau de l’étape en cours (panneau isolant, fenêtre, panneau solaire) au-dessus du bâtiment, puis est démontée pendant la végétalisation.
- Nouvelle règle de projet (`CLAUDE.md`) : chaque mise à jour apporte une petite amélioration de l’animation de chargement.

## V6.26

- **Les filtres de l’Observatoire sont repris dans le générateur de rapports (Obslide)** : le bouton « Générateur de rapports » transmet la liste des opérations affichées (filtres globaux, filtres d’analyse, recherche) ; Obslide V29.9.1 ne garde que ces opérations dans ses slides connectées et dans ses slides Exigences, et affiche « Périmètre Observatoire » (retirable avec ×).
- En mode anonymisé, les vrais codes d’opérations sont transmis (les pseudonymes ne sont pas connus d’Obslide).

## V6.25

- **Présentation — plus de saut** : cocher une capture ne redessine plus la page (la liste et la page restent en place) ; lors des autres actions, la zone d’aperçu garde sa taille pendant le réaffichage, la page ne remonte plus.
- **Ordre des visuels d’une slide** : glisser-déposer directement sur la slide (poignée ⠿ en haut à droite de chaque visuel, déposé sur un autre visuel il prend sa place) ou dans la liste « Visuels de la slide » de l’éditeur ; les flèches ↑ ↓ restent disponibles. Les poignées n’apparaissent pas dans les exports.
- **Générateur de rapports** : le bouton (et la carte de l’onglet Rapports & exports) ouvre la dernière version d’Obslide, publiée depuis le dépôt `obslide` (https://cedriccovarel.github.io/obslide/). Si ce site ne répond pas, la copie intégrée `generator.html` s’ouvre à la place.

## V6.24

**Présentation : boîte de captures et slides composées**
- Le bouton ▣ (graphique, tableau, chiffres clés) ne crée plus directement une slide : il dépose une **capture** dans la boîte de l’onglet Présentation (aperçu miniature, onglet d’origine, date, nombre de slides qui l’utilisent). Les nouvelles captures arrivent cochées.
- On coche les captures voulues puis **« Nouvelle slide »** : la slide les dispose automatiquement (1 à plusieurs visuels) en choisissant la grille qui remplit le mieux la zone, et adapte la taille des visuels (réduits ou agrandis proportionnellement, réorganisés à une largeur proche de l’original) et des titres. Autant de slides que nécessaire, chacune avec sa sélection ; « Ajouter à cette slide » complète la slide affichée.
- Par slide : ordre des visuels (↑ ↓), retrait d’un visuel (il reste dans la boîte), disposition (Automatique, Mise en avant, 1 à 4 colonnes), titre au-dessus de chaque visuel (éditable sur la slide), taille des visuels. Titre, sur-titre, légende, périmètre, note et tailles de texte restent éditables.
- Exports inchangés : Google Slides, PPTX, PNG 4K, SVG, par slide ou pour toute la présentation. Le PNG 4K et le SVG sont désormais mis en page à la taille réelle de la slide puis agrandis (rendu identique à l’aperçu). L’aperçu s’adapte à la largeur de l’écran ; « Plein écran » agrandit la slide.
- Les présentations enregistrées par une version précédente sont reprises : chaque visuel devient une capture de la boîte, les slides sont conservées.

## V6.23

**Carte territoriale (onglet Territoires)**
- Un seul fond : le fond neutre. Les fonds IGN et OpenStreetMap sont retirés ; la bascule Département / Région et les couches (Régions, Départements, Intercommunalités, Opérations, Zonage) sont conservées.
- Zoom plus précis : un clic sur une région la projette sur toute la carte avec des contours en pleine résolution (au lieu d’agrandir les contours simplifiés de la France entière). Dans une région, un clic sur un département l’affiche seul, avec les contours de ses communes (géo API) et une pastille par commune placée sur la commune. Boutons « ← Région » et « ← Retour France ».
- Un clic sur une pastille « opérations » (région, département ou commune) ouvre une fenêtre avec la liste de ses opérations (recherche au-delà de 8 opérations) ; un clic sur une ligne ouvre la fiche. La fenêtre propose aussi « Zoomer sur la région / le département ». Échap ou un clic à côté la ferme. Accessible au clavier (Entrée sur une pastille).
- Contours détaillés et communes chargés seulement au zoom, gardés en mémoire (rien dans le stockage du navigateur). Si les contours détaillés sont indisponibles, les contours simplifiés sont affichés avec un message.

**Écran de chargement plus vivant, couvrant tout le chargement**
- Le chantier avance en cinq étapes avec le chargement réel : diagnostic thermique (fuites de chaleur), isolation de la façade (échafaudage), menuiseries, énergie renouvelable (panneaux solaires, pompe à chaleur), végétalisation (toiture, arbres). Le technicien se déplace vers chaque poste ; le ciel s’éclaircit ; le CO₂ émis est aspiré par un capteur et remplit la barre.
- Une seule barre pour **OPERATIONS puis RAPPORT** : les opérations comptent pour 35 %, les exigences pour 65 %. L’écran ne se ferme qu’une fois les deux chargés (y compris pour un lien partagé avec l’onglet Exigences). Étapes « Opérations › Exigences » affichées sous l’animation. La barre ne recule jamais et avance doucement entre deux blocs reçus.

## V6.22

**Écran de chargement professionnel (le mini-jeu est retiré)**
- Pendant le chargement des données, une animation montre un bâtiment de 1955 qui se rénove : un technicien capte le CO₂ qui s’en échappe et le verse dans une barre « CO₂ capté ». La barre et le pourcentage suivent l’avancement réel du chargement (opérations puis exigences) ; elle ne recule jamais.
- Chargement court : rien ne s’affiche. Fin du chargement : l’écran se ferme seul. « Continuer en arrière-plan » (ou Échap) le masque sans interrompre le chargement. Mouvements réduits respectés.

**Liens partagés : identification de chaque personne, accès individuels, filtres autorisés**
- À la première ouverture d’un lien, la personne indique son **nom, prénom et société**. Aucune donnée n’est envoyée avant. Le navigateur garde un jeton personnel (sous une empreinte du lien, jamais le lien lui-même) : l’identité n’est **pas redemandée** aux ouvertures suivantes.
- Fenêtre « Partager » : sous chaque lien, la liste des personnes (nom prénom, société, date d’enregistrement, dernier accès, nombre d’ouvertures, accès jusqu’au, statut) avec **Révoquer** et **Prolonger** pour chacune. Révoquer une personne ne coupe pas le lien pour les autres ; révoquer le lien coupe tout le monde. Un lien expiré reste ouvert aux seules personnes prolongées individuellement (pas de nouvelle inscription).
- Nouvelle section « Filtres autorisés pour le destinataire » : cases à cocher pour les filtres de l’Observatoire et, si l’onglet Exigences est partagé, ceux des Exigences. Le destinataire les utilise **à l’intérieur du périmètre figé** ; les autres filtres restent verrouillés. Sur un lien anonymisé, MOA et groupe MOA ne sont pas proposés.
- Script OPERATIONS 06.22 : feuille cachée `OBSERVATOIRE_PARTAGES_VISITEURS` (créée automatiquement), colonne « Filtres autorisés » ajoutée à `OBSERVATOIRE_PARTAGES` ; les liens créés avant restent valables (sans filtre autorisé ; leurs destinataires s’identifient à la prochaine ouverture).
- Limite : l’identité est déclarative, et une personne qui efface les données de son navigateur peut se réinscrire sous un autre nom ; pour couper complètement, révoquer le lien.
- Correctif : sur téléphone, le bouton principal de l’écran du lien partagé était masqué.

## V6.21.1

- Correctif : un menu de filtre ouvert d’un clic (panneau de droite, Observatoire et onglet Exigences) se refermait dès que les filtres étaient redessinés — par exemple pendant le chargement des exigences en arrière-plan, qui rafraîchit la page à chaque bloc. Le menu ouvert est maintenant mémorisé et reste ouvert.

## V6.21

**Filtres dans un panneau vertical à droite, repliable**
- Les filtres ne sont plus au-dessus des pages : ils sont dans un panneau à droite (nombre d’opérations, « Réinitialiser », un filtre par ligne ; le menu à cases s’ouvre sur place). Un filtre actif affiche sa valeur dans une étiquette verte.
- Bouton « › Filtres » pour replier le panneau en une fine bande (badge = nombre de filtres actifs) et « ‹ » pour le rouvrir ; le choix est retenu dans le navigateur. Replié par défaut sur les écrans de moins de 1 180 px ; sur téléphone, le panneau s’ouvre par-dessus la page.
- L’onglet Exigences utilise le même panneau pour ses propres filtres (y compris les filtres figés d’un lien de partage).

## V6.19

**Filtre « Type de programme » dans tous les menus issus d’OPERATIONS**
- Nouveau filtre global (barre de filtres, après « Référentiel ») : Vue d’ensemble, Territoires, Acteurs, Certification, Labels, Solutions, Énergie, Carbone, Croiser, Projets & opérations, Qualité ; il se combine avec les autres filtres et peut être figé dans un lien de partage. Le type figure aussi dans la fiche projet (Identité du projet).
- Le script OPERATIONS ajoute à chaque ligne deux colonnes calculées : « Type de programme (calculé) » et « Type de programme : origine ». Rapprochement avec RAPPORT par **code interne d’opération**, puis par **numéro de contrat** (si RAPPORT contient une colonne « Numéro du contrat ») ; à défaut, le nom présent dans OPERATIONS (« Nom du programme (client) » ou « Nom de l’opération ») est classé avec le même dictionnaire, selon le référentiel. Une colonne « Type de programme » saisie dans OPERATIONS l’emporte.
- Calcul fait par le script avant toute anonymisation : un lien anonymisé conserve le filtre sans transmettre de nom. Index RAPPORT mis en cache 10 minutes.

## V6.18

**Exigences : nouveau filtre « Type de programme »**
- Le script lit la colonne « Évaluation: Opération: Nom du programme (client) » de RAPPORT et en déduit le type de programme : Bureaux, Commerces, Hôtelier, Scolaire et enseignement, Logement collectif, Logement individuel, Résidences gérées, Santé et médico-social, Locaux d’activité et industrie, Logistique, Équipements publics.
- Reconnaissance par synonymes et termes proches (ex. crèche, EAJE, ALSH, groupe scolaire → Scolaire ; EHPAD, CMS, centre de soins → Santé ; gymnase, médiathèque, CAF, Pôle emploi → Équipements publics). Le premier terme du nom l’emporte ; les morceaux du nom qui sont une adresse (« Rue de la Mairie - Bureaux ») sont ignorés.
- Le référentiel limite la recherche : référentiel tertiaire → catégories tertiaires (et résidences gérées) ; référentiel logement → logement collectif (par défaut), individuel (lotissement, maisons, « individuels », « 2ind ») ou résidence gérée (résidence étudiante / senior, foyer, coliving…). « Villa … » / « Pavillon … » ne suffisent pas (noms commerciaux d’immeubles).
- Sans terme reconnu en tertiaire : « Non déterminé » (aucune catégorie inventée). Une colonne facultative « Type de programme » dans RAPPORT permet de corriger ou compléter : sa valeur l’emporte.
- Le type est calculé par le script : un lien de partage anonymisé conserve le filtre mais ne transmet jamais le nom du programme. Le filtre peut être figé dans un lien de partage.
- Liste des termes : `docs/reference/TYPES_DE_PROGRAMME.md`.

## V6.17

**Une seule connexion : opérations et exigences avec la même URL et la même clé**
- Le script OPERATIONS sert aussi l’onglet RAPPORT (modes `reqMeta` / `reqChunk`, clé OPERATIONS vérifiée à chaque requête ; données pseudonymisées si `NEWOSB_ANONYMIZED_ONLY`). À la connexion OPERATIONS (bouton Données), les exigences sont chargées dans la foulée : plus besoin de saisir l’URL et la clé Exigences.
- Si RAPPORT est dans un autre classeur : propriété `NEWOSB_RAPPORT_SPREADSHEET_ID` du projet OPERATIONS (déjà utilisée par les liens de partage). Sans elle, l’onglet Exigences l’explique.
- L’ancienne source Exigences séparée reste disponible (encart repliable « Utiliser une source Exigences séparée »). La déconnexion OPERATIONS retire aussi les exigences chargées par elle.

**Mini-jeu « Capte le CO₂ » : nouvelle version**
- Correctif : le dépôt du CO₂ à la base ne se déclenchait que si le personnage s’arrêtait pile au centre d’une case ; il se fait maintenant en passant devant la base (cases de dépôt surlignées quand on transporte du CO₂).
- Bâtiments variés : logements collectifs, maisons, tours, bureaux, usine, école, commerce, hôpital (disposition tirée au hasard à chaque partie).
- Le CO₂ s’échappe au hasard des bâtiments (bulle « CO2 », « CO2x2 » pour l’usine) ; on le capte en longeant le bâtiment.
- Adversaires : engins de chantier polluants (bulldozer, camion-benne, toupie béton, pelleteuse) avec fumées d’échappement ; ils roulent dans les rues, ne tournent qu’aux carrefours et foncent (gyrophare) quand ils voient le personnage dans leur rue. 2 engins au niveau 1, un de plus à chaque arbre planté.
- Le jeu reste ouvert jusqu’à la fin du chargement des exigences.

## V6.16

**Mini-jeu pendant le chargement des données : « Capte le CO₂ »**
- Pendant le chargement depuis la Google Sheet (OPERATIONS, Exigences, ouverture d’un lien de partage), un jeu 8 bits remplace l’écran d’attente : le personnage ramasse les nuages de CO₂ émis par les bâtiments (3 au maximum), les rapporte à la base pour faire pousser l’arbre du logo Prestaterre (6 stades), et évite les nuages de pollution qui le poursuivent. Un arbre adulte = un arbre planté, un toit végétalisé, un niveau de plus (pollueurs plus nombreux et plus rapides). 3 vies ; record gardé dans le navigateur.
- Commandes : flèches (ou ZQSD / WASD), P pour la pause, Espace pour rejouer ; croix directionnelle et glissement du doigt sur mobile.
- La barre de progression et le nombre de lignes restent affichés au-dessus du jeu. Quand les données sont prêtes : si l’on n’a pas joué, l’Observatoire s’affiche aussitôt ; sinon le bouton « Accéder à l’Observatoire » (ou Entrée) permet de quitter la partie à tout moment. « Masquer le jeu » / Échap : le chargement continue en arrière-plan. En cas d’erreur, le message s’affiche et le jeu se ferme.
- Un chargement très rapide (moins d’une demi-seconde) n’affiche pas le jeu. Le jeu ne lit ni ne transmet aucune donnée.

## V6.15

**Liens de partage à durée limitée**
- Nouveau bouton **⤴ Partager** (barre du haut, Observatoire connecté avec la clé OPERATIONS) : crée un lien unique vers une vue de l’Observatoire avec le périmètre actuel (filtres, filtres analytiques, recherche) figé, les onglets choisis, un onglet d’ouverture et une durée (24 h, 7 jours, 30 jours, 3 mois, 6 mois, 1 an ou date précise ; 366 jours au maximum). Option « Anonymiser les données pour le destinataire ».
- Le destinataire ouvre le lien sans mot de passe ni clé : il navigue dans les onglets accordés, ouvre les fiches et les détails, utilise les filtres analytiques et la recherche à l’intérieur du périmètre, mais ne peut pas modifier les filtres. Boutons Données, Réinitialiser, Générateur et Présentation absents.
- Contrôle côté serveur (Code_Operations.gs) à chaque requête : jeton connu, non révoqué, non expiré ; seules les lignes du périmètre sont lues et transmises ; un lien anonymisé reçoit des données pseudonymisées par le serveur (adresses, contacts, montants retirés). Un lien ne donne accès ni à l’administration, ni à Google Slides, ni à la lecture complète.
- Le jeton (43 caractères aléatoires) n’est affiché qu’une fois ; le script n’en conserve que l’empreinte SHA-256, dans un onglet masqué `OBSERVATOIRE_PARTAGES` créé automatiquement. Dans le navigateur, il reste dans le fragment de l’URL (`#partage=…`) : jamais envoyé à GitHub Pages, jamais écrit dans localStorage ou sessionStorage.
- **Exigences incluses** : l’onglet Exigences peut être accordé. Les lignes RAPPORT des opérations du lien sont lues par le script OPERATIONS (même jeton, aucune clé ni URL Exigences pour le destinataire) ; les filtres de l’onglet Exigences affichés à la création sont figés (sans MOA ni groupe pour un lien anonymisé). La fiche projet du destinataire affiche les exigences de l’opération, y compris en mode anonymisé (pseudonymes identiques des deux côtés). Configuration : propriété `NEWOSB_RAPPORT_SPREADSHEET_ID` du projet OPERATIONS si RAPPORT est dans un autre classeur.
- Code_Exigences.gs : la lecture de RAPPORT est regroupée dans un bloc commun, copié à l’identique dans Code_Operations.gs (vérifié par les tests) ; aucun changement de comportement.
- Liste des liens dans la même fenêtre : statut (actif, expiré, révoqué), date d’expiration, nombre d’ouvertures et dernier accès ; **Prolonger** et **Révoquer** (effet immédiat).
- Le périmètre est la liste des codes internes affichés à la création : les valeurs restent à jour à chaque ouverture, mais une opération créée ensuite n’est pas ajoutée (créer un nouveau lien). Les opérations sans code interne ne peuvent pas être partagées (signalé dans la fenêtre).
- Correctif du pont : une fenêtre Google réutilisée juste après une connexion n’est plus fermée par la fermeture différée de la connexion précédente.

## V6.14.2

**Vue d’ensemble : graphique « Évolution des projets » rétabli avec les filtres**
- Depuis la V6.13.1, la courbe ne lisait que l’année de *certification* : dès qu’un filtre ne gardait que des projets en cours (un MOA, la Rénovation, un avancement, un département…), le graphique disparaissait (« Aucune année exploitable »).
- Choix de l’année : Automatique (certification, ou création si la sélection n’a aucune décision de certification), Certification, Création. Une note indique l’année utilisée et le nombre de projets non représentés.

**Compatibilité des mentions : par famille de référentiel, toutes versions**
- Décision Prestaterre : la date de version n’intervient plus. Les lignes *Logement Neuf* sont comparées aux règles BEE Logement Neuf 04/05/2026 et les lignes *Logement Rénovation* aux règles du 18/06/2025, par code d’exigence. Neuf et Rénovation ne sont jamais mélangés.
- Nouveau tableau « Compatibilité des opérations filtrées avec chaque mention » : pourcentage, critères couverts, statut (calculée / provisoire / non applicable) pour toutes les mentions de la famille ; bouton « Détail » vers la carte de la mention.
- Taille du bouquet réglable : Top 20 (par défaut), Top 40, ou toutes les exigences du périmètre filtré.

## V6.14.1

**Compatibilité des mentions : rattachement des lignes RAPPORT aux versions des référentiels**
- La version est lue dans plus de formats : 04/05/2026, 4/5/26, 04.05.2026, 2026-05-04, « 4 mai 2026 », numéro de série Google Sheets, date contenue dans un texte (« Version du 04/05/2026 »), puis colonne « Version du ref ( date ) ».
- Si RAPPORT ne porte que le mois et l’année (« mai 2026 ») ou l’année (« 2026 », « V2026 »), la ligne est rattachée à la version du catalogue **seulement si une seule version de ce référentiel correspond** ; l’encart le signale.
- La famille de référentiel est reconnue avec ou sans le mot « BEE » (« Logement Neuf », « Logement Rénovation »).
- Périmètre affiché par défaut : le plus documenté **parmi ceux dont les règles sont disponibles** (auparavant le plus documenté, même sans règles, d’où « Version non couverte »).
- Diagnostic : tableau des valeurs « Référentiel » et « Version » réellement lues dans RAPPORT, avec le nombre d’opérations et le rattachement obtenu (ou la raison du refus).

## V6.14

**Exigences dans la fiche opération**
- Nouvel encart « Exigences sélectionnées pour cette opération » (onglet Vue d’ensemble de la fiche, repris dans l’export de la fiche) : rapprochement par **code interne d’opération** uniquement (espaces, casse et caractères invisibles normalisés ; zéros significatifs conservés ; jamais par nom, MOA, contrat ou code d’évaluation).
- Nombre d’exigences distinctes, code, intitulé, référentiel et version, regroupement par cible quand il est fiable. Plusieurs évaluations ou versions restent séparées (aucune n’est désignée « actuelle »). Doublons retirés par évaluation. La colonne « Exigence validée » est affichée telle quelle : une sélection n’est pas une validation.
- États explicites : source non connectée, chargement, accès refusé, source indisponible, aucune ligne associée (sans conclure à « aucune exigence »), correspondance partielle, plusieurs évaluations. Mise à jour d’une fiche déjà ouverte sans perte du défilement. Mode anonymisé respecté.
- Données lues via une interface figée (`NEWOSB_REQUIREMENTS.getOperationRequirements`), indépendante des filtres de l’onglet Exigences.

**Compatibilité des exigences sélectionnées avec les mentions** (bas de l’onglet Exigences, pleine largeur)
- Bouquet des 20 exigences les plus sélectionnées (opérations distinctes, filtres généraux de l’onglet, jamais la pagination ni le focus local). Trois cartes : 1re, 2e mention la plus compatible, 3e au choix (menu de toutes les mentions, regroupées par référentiel et version). Bouquet consultable, diagnostic des exigences sans correspondance fiable.
- Nouveau moteur `newosb-mentions.js` (ET, OU, au moins K parmi N, dépendances, conditions d’application, optionnelles/recommandées hors score, ambiguïtés) et catalogue `mentions_catalog.js` : BEE Logement Neuf 04/05/2026 (24 mentions) et BEE Logement Rénovation 18/06/2025 (7 mentions). Versions non fournies (LR 04/05/2026, Tertiaire Neuf, Tertiaire Exploitation) : « Version non couverte ».
- Cas de contrôle BEE LN 04/05/2026, collectif RE 2020 : Biodiversité 9/10 (90 %), BEE+ 8/9 (89 %), Habitat Qualité 6/8 (75 %).

**Sécurité des sources Google (les deux scripts changent)**
- Clé d’accès obligatoire et vérifiée côté serveur à chaque requête du pont ; plus aucune donnée par GET, JSON ou JSONP ; ping public minimal ; limitation des essais.
- `Code_Exigences.gs` : RAPPORT n’est plus exposé sans contrôle ; même pont sécurisé qu’OPERATIONS, chargement par blocs.
- Navigateur : clé saisie dans un champ et gardée en mémoire seulement (jamais dans l’URL ni le stockage) ; envoi ciblé vers l’origine exacte du pont ; fenêtre source et jeton vérifiés ; refus = suppression des données privées en mémoire ; plus de repli JSON/JSONP. Nouveau module partagé `newosb-bridge.js`.
- Mode anonymisé : les filtres MOA et Groupe MOA de l’onglet Exigences n’affichent plus de nom réel.

**Présentation : exports rétablis**
- PPTX (visuels de nouveau présents), PNG 4K / SVG (fichiers de nouveau produits) et Google Slides : le rendu passait par une image SVG en URL `blob:` qui bloquait le canvas dans Chrome ; la fenêtre Google était ouverte trop tard et bloquée comme pop-up. La présentation créée s’ouvre dans la fenêtre Google ouverte au clic.

**Rangement** : les copies d’anciens README/QA/scripts présentes à la racine (identiques à celles de `docs/`) et l’ancien `Code.gs` sont supprimées ; les guides V6.13.x sont déplacés dans `docs/historique/`.

**Tests** : 134 tests unitaires, 92 vérifications navigateur.

## V6.13.7

**Avancement : chiffres de la colonne BC et lecture renforcée**
- Page Certification, carte Avancement : nouvelle case **« Inclure annulés / abandonnés »**. Décochée (par défaut), le tunnel compte les projets actifs, comme avant. Cochée, les cartes reprennent les chiffres bruts de la colonne BC (annulés, abandonnés et perdus compris). Sur l'export du 30/09/26 : Non démarrée 745 → 1 264, Dossier incomplet 303 → 346, Analyse réalisée 1 227 → 1 351. Une note sous le tunnel indique combien d'affaires sont hors tunnel.
- En-têtes en double : si deux colonnes portent le même nom, la dernière écrasait silencieusement les autres. La colonne d'avancement est maintenant lue **par sa position (BC)**, même si son nom est dupliqué ; le doublon est signalé dans Qualité & données et dans le diagnostic.
- Diagnostic copiable : ajoute le nombre de lignes annoncées par la Sheet, le nombre de colonnes et les en-têtes en double.

**Tests** : 68 tests unitaires, 62 vérifications navigateur.

## V6.13.6

**Avancement : restauration du repli sur « État du dossier »**
- Correction d'une erreur introduite en V6.13 : le repli sur la colonne « État du dossier » (AV) avait été supprimé. Sur l'export réel du 30/09/26, 903 lignes historiques sans code interne n'ont aucune valeur en BC et portent leur avancement dans AV (754 « Évaluation conforme », 80 « Visite réalisée », 48 « Analyse réalisée », 16 « Non démarrée », 5 « Dossier incomplet »). Aucune ligne n'a les deux colonnes renseignées. Sans ce repli, elles tombaient en « Non renseigné » (V6.13 à V6.13.3) ou en « Proposition commerciale en cours » (V6.13.4 et V6.13.5), d'où une répartition très différente de la V6.12.
- Règle : BC d'abord ; si BC est vide, « État du dossier » ; une valeur BC non reconnue n'est pas remplacée (signalée en Qualité).
- « Proposition commerciale en cours » = ligne sans code interne ET sans avancement en BC ni en AV (88 lignes sur l'export, toutes annulées ou abandonnées).
- Résultat sur l'export réel (projets actifs) : Non démarrée 745, Dossier incomplet 303, Dossier complet 3, Analyse planifiée 73, Analyse réalisée 1 227, Visite réalisée 853, Évaluation conforme 1 943, Non renseigné 18 — contre 759 / 303 / – / 73 / 1 225 / 851 / 1 928 en V6.12.

**Visibilité**
- Qualité & données : tableau de contrôle avec lignes lues en BC, lignes lues en « État du dossier », lignes sans avancement, projets, annulés / abandonnés, projets dans le tunnel ; valeurs non reconnues listées par colonne.
- Message de connexion : colonnes lues et nombre de lignes lues en repli.
- Note sous le tunnel avec le nombre de projets « Non renseigné » et un lien pour les lister ; « Non renseigné » ajouté au filtre Avancement.
- Bouton « Copier le diagnostic de l'avancement » (version, colonnes, lignes par source, valeurs non reconnues, tunnel ; aucune donnée client).

**Tests** : 67 tests unitaires, 56 vérifications navigateur.

## V6.13.5

**Labels & performances — tableau croisé Mentions × performances**
- Les champs de recherche des deux listes à cocher ne masquaient aucune ligne (une règle CSS annulait le masquage). Ils fonctionnent : tous les mots saisis doivent apparaître, dans n'importe quel ordre, sans tenir compte des accents ni de la casse (« rt2012 -20 » trouve « BEE+ Niveau RT2012 -20% »). Un message « Aucun résultat pour cette recherche » s'affiche si rien ne correspond.
- Cocher une case ne ramène plus la liste en haut : la position de défilement, la recherche saisie et le focus sont conservés à chaque rafraîchissement du tableau.
- « Réinitialiser » efface aussi ces recherches.
- Même défaut corrigé dans les filtres déroulants du haut de page (Maître d'ouvrage, Référentiel…) : la liste revenait en haut à chaque case cochée.

**Tests** : 64 tests unitaires, 52 vérifications navigateur (dont recherche, défilement, focus et clics souris réels sur le tableau croisé).

## V6.13.4

**Avancement**
- Nouvelle première étape « Proposition commerciale en cours » : toute ligne sans code interne (colonne B). Ces lignes sont regroupées par numéro de contrat (et non plus par nom d'opération, qui fusionnait des contrats homonymes).
- Seuil de reconnaissance abaissé à 80 % des valeurs non vides de la colonne BC.
- Liste fermée élargie aux écarts d'écriture : majuscules, accents, espaces multiples ou collés, tirets et ponctuation, pluriels, e muet, numérotation, complément après le libellé, caractères invisibles, fautes de frappe légères (1 à 2 lettres), variantes courantes (« Eval. conforme », « Analyse faite », « Analyse prévue », « Visite »…). « Non conforme » n'est jamais lu comme « Évaluation conforme ».
- Tunnel (Observatoire et slide du générateur) à 8 étapes, sur une seule ligne.
- Dictionnaire mis à jour (il décrivait encore l'ancienne règle des 95 %).

**Performance**
- Connexion de la source fortement accélérée : la normalisation des en-têtes était recalculée des millions de fois. Sur l'export réel (7 003 lignes), le traitement dans le navigateur passe d'environ 85 s à environ 5 s. Pendant ce délai, les graphiques n'étaient pas encore alimentés.

## V6.13.3

- Projet à plusieurs lignes (même code interne) : avancement global = étape la **moins avancée** parmi ses lignes renseignées. La fiche détaillée de chaque opération garde le statut exact de sa ligne (colonne BC).
- Fiche : libellé « Avancement global (étape la moins avancée) » pour les projets à plusieurs lignes.
- Qualité & données : tableau de contrôle par valeur de la colonne BC — lignes Sheet, projets, dont annulés / abandonnés, dans le tunnel.
- Contrôlé sur l'export réel « Tous contrat 30/09/26 » (7 003 lignes) : les lignes lues par valeur de BC sont identiques à la Sheet.

## V6.13.2

**Avancement : colonne BC uniquement**
- L'avancement est lu exclusivement dans « Opération: Évaluation: Statut » (colonne BC). La recherche d'une autre colonne « par contenu » est supprimée.
- Si l'intitulé a changé, la colonne située en BC est utilisée à condition que son contenu corresponde.
- La colonne n'est plus jamais écartée : si moins de 95 % des valeurs sont reconnues, ou si la colonne n'est plus en BC, une alerte s'affiche à la connexion.
- Valeurs tolérées en plus : numérotation en tête (« 3 - Dossier complet », « 05. Analyse planifiée ») et complément après le libellé (« Analyse réalisée - en attente »).
- Nouveau contrôle ligne à ligne dans Qualité & données : chaque valeur distincte de la colonne BC, comment elle est lue, nombre de lignes ; passage lignes → projets → projets exclus → projets du tunnel ; projets dont les lignes ont des statuts différents.

**Tests** : 58 tests unitaires, 32 vérifications navigateur.

## V6.13.1

**Années**
- Année de certification : uniquement l'année de la colonne « Date de décision de certification » (plus de repli sur les dates CD, AP ou de réception, qui faussaient le filtre).
- Nouveau filtre « Année de création » : année de la colonne « Date de création » (et non « Affaire: Date de création » ou autre).
- Lecture des dates fiabilisée : 15/03/2024, 15/03/24 (année sur 2 chiffres, auparavant ignorée), 2024-03-15, 15 mars 2024, numéro de série Google Sheets.
- Chronologie « Statut par année » : désormais par année de création (un dossier en cours n'a pas d'année de certification).
- Dates illisibles signalées dans Qualité & données ; colonnes de dates absentes ou ambiguës signalées à la connexion.

**Avancement**
- Carte « Tunnel interactif » renommée « Avancement ».
- Les 7 étapes tiennent sur une seule ligne (défilement horizontal seulement sur petit écran).
- La lettre de la colonne utilisée (ex. BC) est affichée à la connexion et dans Qualité & données.

**Tests** : 54 tests unitaires, 30 vérifications navigateur (dont avancement lu en colonne BC, années, filtres, tunnel sur une ligne à 1440, 1100 et 900 px).

## V6.13

**Avancement**
- Lu exclusivement dans `Opération: Évaluation: Statut`, liste fermée de 7 valeurs : Non démarrée, Dossier incomplet, Dossier complet (nouvelle étape), Analyse planifiée, Analyse réalisée, Visite réalisée, Évaluation conforme.
- Colonne validée par son contenu (≥ 95 % de valeurs conformes) ; sinon recherche d'une autre colonne par contenu ; sinon « Non renseigné » avec message.
- Plus de repli sur « État du dossier » ni sur le statut commercial ; une cellule vide n'est plus comptée « Non démarrée ».
- Tunnel (Observatoire et slide du générateur), filtre, chronologie et fiche projet passent à 7 étapes.

**Lecture des données**
- Nouveau module partagé `newosb-rules.js` ; les trois lectures numériques divergentes sont unifiées.
- Corrigé : `n.c.` / `-` comptés 0 dans les moyennes ; « 2 » de `m2.K/W` lu comme R ; `12,3 / 15` lu 12,315 ; `0,14 m` lu 0,14 mm ; `2x100 mm` lu 100 ; `120 + 100 mm` lu 120 ; U en W/m².K lu comme R ; `1.234,5` illisible.
- Plages de vraisemblance (épaisseur 5–1000 mm, R 0,05–20) ; valeurs écartées signalées.
- Année de construction : « avant 1948 » → 1948.

**Qualité & données**
- Encart Avancement (colonne utilisée, colonnes écartées, valeurs hors liste, répartition).
- Encart Valeurs non interprétées (cellule, valeur saisie, raison).
- Contrôles qualité `unreadable:*` et `progress:*`.
- Mention « échantillon faible » sous 5 valeurs.

**Sécurité**
- Pont Apps Script : réponses uniquement aux sites de `NEWOSB_ALLOWED_ORIGINS` (avant : tout site).
- Clé d'accès optionnelle `NEWOSB_ACCESS_KEY` (OPERATIONS et Exigences).
- Mode serveur anonymisé `NEWOSB_ANONYMIZED_ONLY` (pseudonymes HMAC, suppression adresses / contacts / montants).
- Anonymisation navigateur : pseudonymes SHA-256 à clé secrète, sans collision ; montants masqués.
- Fonction de contrôle `configurerSecuriteObservatoire()`.

**Paquet**
- `Code.gs` supprimé (doublon de `Code_Operations.gs`, risque de double `doGet`).
- Copie périmée du script (V05.22) retirée de `app.js` ; l'aide charge `Code_Operations.gs` publié.
- Générateur : chargeait une version d'`app.js` en cache (6.5) ; versions alignées.
- Documentation rangée dans `docs/` ; suite de tests unique `tests/run_all.js` (45 tests) et test navigateur `tests/e2e_browser.js` (17 vérifications).

## Versions précédentes

Voir `docs/historique/` (README et QA de chaque version jusqu'à V6.12).
