# Change Log

Tous les changements notables du projet sont documentés dans ce fichier.

Le format suit [Keep a Changelog](http://keepachangelog.com/)
et le projet suit [Semantic Versioning](http://semver.org/).

## [Unreleased]

### Added
- Les groupes du panneau « Mes couches » se déplacent par glisser-déposer, comme les couches dans un groupe : on peut par exemple dessiner « Mes flux » au-dessus du guichet. « Signalements » reste toujours en haut. L'ordre est gardé pour chaque groupe et chaque utilisateur, et inclus dans l'export des préférences (ticket [#112](https://github.com/IGNF/espaceco-mobile-refonte/issues/112))

### Changed

### Fixed
- L'ordre des couches du bloc « Fonds de carte » est gardé et respecté sur la carte : les fonds IGN et ceux du guichet se superposent dans l'ordre choisi. Seuls les fonds du guichet changeaient d'ordre, toujours dessinés au-dessus des fonds IGN, et l'ordre des fonds IGN revenait à celui par défaut
- Un fond IGN aussi proposé par le guichet n'est plus dessiné deux fois sur la carte : comme dans le panneau, seul le fond IGN est affiché

## [4.2.0] - 2026-12-xx

### Added
- Ajout des contenu des réponses dans la fiche du signalement (ticket [#108](https://github.com/IGNF/espaceco-mobile-refonte/issues/108))
- L'objet de guichet dont la fiche est ouverte est mis en évidence sur la carte : contour orange bordé de blanc pour une ligne ou une surface (sans remplissage), anneau autour du symbole pour un point (ticket [#114](https://github.com/IGNF/espaceco-mobile-refonte/issues/114))

### Changed
- Quand plusieurs objets d'un guichet sont superposés, le retour à la liste des objets remet la carte comme au moment où on l'a touchée, pour revoir tous les objets (ticket [#113](https://github.com/IGNF/espaceco-mobile-refonte/issues/113))

### Fixed
- Toucher la carte là où un signalement se trouve sur un objet de guichet n'ouvre plus la fiche du signalement et celle de l'objet en même temps : une liste « Choisir un objet ou un signalement » propose les objets et le signalement, distingué par un tag « Signalement ». Le retour depuis la fiche choisie ramène à cette liste
- La carte se cale maintenant sur chaque objet de guichet choisi, en zoomant en avant comme en arrière : elle ne faisait que dézoomer, et restait trop loin d'un petit objet choisi après un grand (ticket [#113](https://github.com/IGNF/espaceco-mobile-refonte/issues/113))
- Les signalements envoyés depuis l'application ne sont plus indiqués comme « Saisie sur le site web » : l'application les déclare maintenant comme saisis depuis un smartphone (ticket [#117](https://github.com/IGNF/espaceco-mobile-refonte/issues/117))
- Un signalement lié à un objet surfacique d'un guichet n'est plus refusé : l'API le refusait avec l'erreur « [sketch error] type and geometry are incompatible » quand la géométrie de l'objet était multiple (MultiPolygon), comme pour la plupart des objets de la BDUni. Corrigé dans mobile-core 1.0.9, qui corrige aussi le type envoyé pour les lignes multiples (ticket [#116](https://github.com/IGNF/espaceco-mobile-refonte/issues/116))

## [0.0.27] - 2026-11-27

### Added
- Ajout d'un outil "snap" pour accrocher de nouveaux points à des objets existants, lors de l'édition géométrique ou la création de croquis (ticket [#47](https://github.com/IGNF/espaceco-mobile-refonte/issues/47))
- Ajout d'un viseur à l'appui long sur la carte lors de l'édition géométrique ou la création de croquis (ticket [#47](https://github.com/IGNF/espaceco-mobile-refonte/issues/47))

### Changed
- La page de création d'un signalement GNSS s'ouvre maintenant en modale flottante (ticket [#97](https://github.com/IGNF/espaceco-mobile-refonte/issues/97))
- Chargement initial plus rapide : le premier centrage utilise une position récente déjà connue du téléphone (moins de 30 s, sur Android) et se fait sans animation, et la géolocalisation n'attend plus qu'une fois en cas de délai dépassé (15 s au plus au lieu de 30) (ticket [#100](https://github.com/IGNF/espaceco-mobile-refonte/issues/100))
- Les messages affichés lors du tour guidé (à la première ouverture) comportent maintenant une mention de l'appui long pour créer un nouveau signalement (l'ajout du label "ou des coordonnées" a été traité avec le ticket 41) (ticket [#99](https://github.com/IGNF/espaceco-mobile-refonte/issues/99))
- Le message "Géolocalisation" du tour guidé mentionne maintenant le double tap sur l'icône pour recentrer automatiquement sur sa position (ticket [#99](https://github.com/IGNF/espaceco-mobile-refonte/issues/99))

### Fixed
- Le message "Une erreur est survenue lors du chargement de l'application" ne s'affiche plus quand le chargement initial dépasse 20 s : ce n'était pas une erreur. Seul un message d'information s'affiche désormais, si des données du guichet sont encore en cours de chargement (ticket [#100](https://github.com/IGNF/espaceco-mobile-refonte/issues/100))
- Au premier lancement, la carte se centre maintenant bien sur la position de l'utilisateur après l'acceptation de la permission de localisation (ticket [#100](https://github.com/IGNF/espaceco-mobile-refonte/issues/100))
- Sur Android, la position approximative est maintenant acceptée pour centrer la carte (ticket [#100](https://github.com/IGNF/espaceco-mobile-refonte/issues/100))
- Un appui long sur la carte n'ouvre plus en même temps la sélection des objets du guichet, des signalements ou des croquis situés sous le doigt (ticket [#98](https://github.com/IGNF/espaceco-mobile-refonte/issues/98))
- Dans le tour guidé, le bouton de géolocalisation est de nouveau mis en surbrillance à l'étape "Géolocalisation" (ticket [#99](https://github.com/IGNF/espaceco-mobile-refonte/issues/99))

### Security
- Passage de Capacitor (`@capacitor/android`, `@capacitor/ios`, `@capacitor/core`, `@capacitor/cli`) en 8.6.3 pour corriger la faille [GHSA-jjx3-p5hf-mvvc](https://github.com/ionic-team/capacitor/security/advisories/GHSA-jjx3-p5hf-mvvc) (routes internes et parcours de chemin permettant à du contenu non fiable de s'exécuter avec l'origine de l'app)
- La description HTML d'une communauté, affichée dans la page « À propos de la communauté », est maintenant nettoyée avec DOMPurify avant affichage (suppression des scripts, iframes et gestionnaires d'événements)


## [0.0.26] - 2026-11-20

### Added
- Ajout de la recherche par coordonnées, en degrés décimaux ou DMS (ticket [#41](https://github.com/IGNF/espaceco-mobile-refonte/issues/41))
- On peut maintenant cloner un signalement (ticket [#46](https://github.com/IGNF/espaceco-mobile-refonte/issues/46))
- La longueur d'une ligne ou la surface d'un polygone s'affiche sous la barre d'outils pendant la saisie d'un croquis ou d'un objet en contribution directe (ticket [#83](https://github.com/IGNF/espaceco-mobile-refonte/issues/83))

### Changed
- La couleur des boutons de centrage et de navigatiopn sont maintenant en vert plus foncé lorsqu'ils sont activés (ticket [#86](https://github.com/IGNF/espaceco-mobile-refonte/issues/86))
 
### Fixed
- Correctif au niveau de la gestion du token expiré : en cas d'ouverture de l'app sans réseau avec un token expiré, puis après une reconnexion au réseau, on affiche maintenant une alerte proposant la reconnexion (ticket [#38](https://github.com/IGNF/espaceco-mobile-refonte/issues/38))
- Sur une tablette type Galaxy tab, la vue de l'app ne passe maintenant plus derrière le dock de la tablette (ticket [#40](https://github.com/IGNF/espaceco-mobile-refonte/issues/40))
- Le numéro de version de l'app affiché dans la page 'À propos' est maintenant le bon (ticket [#92](https://github.com/IGNF/espaceco-mobile-refonte/issues/92))

## [0.0.25] - 2026-11-13

### Added
- Ajout d'un repère visuel constant du signalement en cours sur la carte (ticket #178)

### Changed
- Ajout de deux nouvelles tailles définies pour les modales (en %, 20, **35, 45,** 55, 95 - défaut à 55) (ticket #175)
- Mémorisation de la dernière taille utilisée pour les modales pour l'utiliser en tant que taille par défaut (ticket #175)
- Lors de l'utilisation des outils de mesure, en cas de mesure de surface, on n'affiche plus la longueur des segments (ticket #168)
- Ajout d'un bouton de fermeture sur les modales qui n'en ont pas, uniformisation des modales et animations (ticket #176)
- Remplacement de deux textes ('Géoportail' et 'Géoservices') par 'Fonds de carte' (ticket #181)
- Augmentation de la zone de tolérance lors d'un tap sur la carte, pour la sélection d'un objet (ticket #177)

### Fixed
- Le bouton de changement de thèmes s'affiche maintenant lors d'un signalement GNSS (ticket #180)
- Le tap sur 'Autres' lors du choix de thème d'un signalement rapide permet de choisir un thème parmi tous les thèmes disponibles (ticket #180)

## [0.0.24] - 2026-11-06

### Added

### Changed
- Mise à jour des dépendances vers mobile-core et collaboratif-client-api, pour résoudre le problème de chargement de tuiles (ticket #161)
- L'icone "undo" dans la barre d'outils d'édition (ajout de croquis, modification/ajout d'objets) annule maintenant le dernier point ajouté, peu importe l'outil sélectionné

### Fixed

## [0.0.23] - 2026-10-30

### Added
- Ajout d'un mode "non connecté" qui permet à un utilisateur d'utiliser l'application sans connection réseau (ticket #170)
- Ajout de badges dans le menu de gauche et dans le panel contenant les groupes de couches pour afficher le nombre de signalements en brouillon (ticket #174)
- Ajout de messages d'erreurs en français, en se basant sur les codes erreur retournés par l'API espace co (ticket #167)
- Ajout d'une alerte proposant la reconnexion lorsqu'on fait une requête vers l'espace co et que le token est expiré (ticket #167)
- Ajout d'une bannière d'alerte en haut de l'écran d'accueil en cas d'erreur 500 venant des API de l'Espace Co (serveur HS) (ticket #165)
- Ajout d'outils de mesure de distance et surface, activable dans les paramètres de l'application. L'icône s'affiche à côté de l'icône de recherche, dans le header de la home page (ticket #168)

### Changed
- Les valeurs de déport sont maintenant affichées dans la barre d'outils uniquement si le déport est activé (ticket #14)
- Si la valeur de déport altimétrique est négative, elle est indiquée en rouge (ticket 14)
- Certaines pages (notamment le formulaire de signalement et la page couches) sont maintenant des modales qui ne prennent que la moitié basse de l'écran, pour laisser un visuel sur la carte. Sur tablette, elle s'ouvre dans un panel sur le côté droit de l'appareil (tickets #148 et #149)

### Fixed
- On peut maintenant envoyer un signalement lié à un thème partagé (non lié au groupe actif de l'utilisateur connecté) (ticket #173)

## [0.0.22] - 2026-10-14

### Added
- Des cercles de couleur représentant la précision de la géolocalisation ont été ajoutés autour de la pastille de position en mode levé ou trace (ticket #156)
- Les valeurs de déport sont affichées dans la barre d'outils (ticket #14)
- Ajout d'un intervalle d'enregistrement dans la modale de déport GNSS, avec option secondes/mètres (ticket #12)

### Changed
- Le design de la pastille indiquant la position de l'utilisateur a été amélioré (ticket #156)

### Fixed

## [0.0.21] - 2026-10-09

### Added
- Un rate limit a été ajouté dans le package 'collaboratif-client-api', puis implémenté ici. Défaut à 25 requêtes/s + 3 retries pour une requête qui termine en 429 (tickets #137 et #161)

### Changed
- Le niveau de zoom est maintenant conservé lors des recentrages, sauf si le niveau de zoom actuel est < 9 ET que l'utilisateur se recentre via un tap unique sur le bouton de recentrage (ticket #169)

### Fixed
- À l'ouverture, le fond de carte, les signalements et les couches ne se chargent plus sur le centrage par défaut (Paris). Le chargement attend une position reçue, ou un déplacement volontaire si la géolocalisation échoue (ticket #171)

## [0.0.20] - 2026-10-02

### Added
- On peut maintenant visualiser les signalements en brouillon sur la carte, signalés par un cercle gris (ticket #163)

### Changed
- La flèche de navigation affichée au centre de la carte devient un simple point. On affiche en revanche une flèche, orientée selon l'axe de déplacement du périphérique, en move levé ou trace (ticket #156)
- Les signalements en brouillon sont maintenant exportés en .geojson (ticket #67)

### Fixed
- L'outil d'édition affiche maintenant le nom de la couche en cours d'édition (ticket #162)

## [0.0.19] - 2026-09-29

### Added
- Sauvegarde (import/export) des préférences de l'utilisateur depuis les paramètres : ordre et opacité des couches, zones définies pour le hors ligne, paramètres GNSS (réglages trace GNSS et réglages déport GNSS) (ticket #67)
- Export des signalements non envoyés depuis les paramètres (ticket #67)

### Changed
- Le switch de masquage/affichage des couches complètes devient un icone œil, qui agit maintenant comme un toggle complet plutôt que de réafficher les préférences précédentes (ticket #150)

### Fixed
- Le warning/bloquage dans la création de nouveau signalement s'applique maintenant au signalements rapides et à l'appui long sur la carte (ticket #71)

## [0.0.18] - 2026-09-23

### Added

- Si un utilisateur est en cours de signalement/modification d'un objet et que le verrouillage de position est activé, ce dernier reste en pause jusqu'à ce que l'utilisateur ait fini son activité (ticket #16)
- Ajout d'une fonctionnalité d'avertissement en cas de création de nouveau signalement, si un utilisateur a plus de 40 signalements en attente (ticket #71)
- Ajout d'une fonctionnalité de bloquage de création de nouveau signalement, si un utilisateur a plus de 80 signalements en attente (ticket #71)
- La page 'À propos du guichet' affiche maintenant la légende des couches du guichet (ticket #46)

### Changed

- Au clic sur un cluster de signalements, on zoome maintenant sur le cluster, et si les signalements qui y sont sont indivisbles, on les affiche dans une alerte pour choisir le bon signalement (ticket #145)
 
### Fixed

- La barre d'outils d'édition est maintenant masquée / cachée lorsqu'on n'en a pas besoin (ticket #157)
- Corrige un problème qui pouvait dupliquer certaines requêtes (ticket #158)

## [0.0.17] - 2026-09-21

### Added
- La fonction 'retour' est active si le périphérique a le mode de navigation par bouton activé (ticket #153)
- L'appui sur le bouton 'retour' du périphérique ferme les modales et pages (ticket #153)
- Possibilité de masquer/afficher toutes les couches d'un guichet à partir de la page du guichet (ticket #150)
- Ajout du Plan IGN J+1 aux couches téléchargeables hors ligne (ticket #151)

### Changed
 
### Fixed
- Correction d'une faute d'orthographe dans les paramtètres de l'app (ticket #149)
- Correction du problème de récupération des styles et symbologies (ticket #142)
- L'affichage de la bottom tabbar se fait sans superposition avec le dock/boutons d'action du périphérique (ticket #146)

## [0.0.16] - 2026-06-08

### Added
- Un message a été ajouté dans le header de l'app si l'utilisateur est en mode hors ligne
- On peut maintenant ouvrir la fiche de détails d'un signalement en tapant sur ce signalement sur la carte (ticket #145)

### Changed
- Une déconnexion désactive maintenant le mode hors ligne
- Les principaux boutons d'action (tabs) sont désactivés lors de la saisie des zones du mode hors ligne (ticket #120)
- Les blocs qui s'affichent lors de la saisie des zones du mode hors ligne sont maintenant centrés pour ne plus se superposer à d'autres éléments visuels (ticket #120)
- Amélioration de l'affichage des clusters de signalement sur la carte (ticket #145)
 
### Fixed

## [0.0.15] - 2026-06-05

### Added

### Changed
 
### Fixed
- Correction d'un bug qui faisait planter l'application au moment de la suppression d'une couche du cache hors-ligne (ticket #120)

## [0.0.14] - 2026-06-04

### Added
- Un bouton d'annulation lors de la capture d'une trace a été ajouté, pour arrêter l'enregistrement et annuler cette trace (ticket #110)

### Changed
- Amélioration des styles CSS pour plus de cohérence
 
### Fixed
- Amélioration des performances

## [0.0.13] - 2026-06-04

### Added
- Gestion des flux externes (ticket #6)

### Changed
- Les textes de l'action sheet pour l'ajout/la prise de photo lors d'un signalement sont maintenant en français (ticket #113)
 
### Fixed
- L'interruption d'une trace GPS, puis l'enregistrement d'une nouvelle, ne la lie plus à la trace précédemment arrêtée (ticket #135)

## [0.0.12] - 2026-06-03

### Added
- Lorsqu'on visualise un signalement sur la carte depuis la fiche de signalement, les objets ou croquis sont mis en évidence (surlignés en orange, et l'opacité du reste de la carte - les couches visibles - passe à 0.25) (ticket #109)

### Changed
- Le "Signalement via GNSS" (depuis la page de nouveau signalement) suit maintenant le chemin attendu, via l'ajout direct d'une trace (ticket #122)
- Amélioration de l'affichage de l'icone représentant la localisation de l'utilisateur (ticket #122)

### Fixed
- Correctifs CSS
- Les triggers du centrage/reset de zoom ont été changés (ticket #122)
- L'interruption d'une trace GPS, puis l'enregistrement d'une nouvelle, ne la lie plus à la trace précédemment arrêtée (ticket #135)

## [0.0.11] - 2026-06-01

### Added

### Changed
- Amélioration de la gestion de l'appui long sur la carte, pour déclencher l'ouverture de l'action sheet
- Remplacement des label 'GPS' par 'GNSS'
- Une erreur s'affiche systématiquement dans un Toast is l'envoi d'un signalement ne fonctionne pas
- Lors de la résolution des conflits, on n'affiche que les valeurs n'étant pas 'undefined' (ticket #124)
- Sur la page 'Mes signalements', en cas d'erreur d'envoi de signalement, on affiche ces erreurs directement sur la page (ticket #124 et #102)
- Lors de l'enregistrement direct d'une trace, le rond rouge (record) est remplacé par un carré rouge, qui arrête l'enregistrement au tap (ticket #135)
- S'il y a plusieurs éléments différents à l'endroit où on tap sur la carte (typiquement, trace GPS et objet de couche), on affiche une modal pour demander à l'utilisateur sur quel type d'éléments il veut travailler (ticket #135)
 
### Fixed
- Il n'y a plus de changement brusque de zoom/recentrage lors de l'enregistrement d'une trace (ticket #135)
- On peut maintenant enregistrer plusieurs traces à la suite sans qu'elles n'écrasent la précédente (ticket #135)

## [0.0.10] - 2026-05-29

### Added
- On peut maintenant changer le style des couches qui supportent cette option (ticket #143)
- La configuration de l'app (bundle ID, nom, icones, etc.) est maintenant correcte
- La sélection de l'app EspaceCo/Naviforest est maintenant effective, via des scripts, comme sur l'app actuelle
- La page 'Mes signalements' affiche maintenant les signalements envoyés durant la session (ticket #105)
- Des boutons d'action ont été ajoutés dans la page 'Mes signalements', pour envoyer tous les signalements, ou nettoyer la liste des signalements listés (ticket #105)

### Changed
- L'ordre des boutons d'action sur la page de signalement (en édition ou en brouillon) a été modifié (ticket #100)
- Le bouton de visualisation de la position d'un signalement sur la carte est maintenant sur la page de détails du signalement, plus sur la page d'édition (ticket #100)
 
### Fixed
- Pour le mode hors ligne, la liste des couches sélectionnables est maintenant dans le même ordre que les couches du guichet (ticket #120)
- La transaction (envoi) d'un polygone après saisie directe fonctionne maintenant (ticket #115)
- Correctifs CSS
- Correctif d'un bug qui empêchait l'envoi de signalement

## [0.0.9] - 2026-05-22

### Added
- Un utilisateur peut maintenant retourner vers la page de login depuis la page de sélection de groupe actif (à l'ouverture de l'app) (ticket #5)
- La page de sélection de groupe actif (à l'ouverture de l'app) affiche maintenant le nom/pseudo de l'utilisateur connecté (ticket #5)
- La page "À propos" a été ajoutée (ticket #119)
- La page "Aide" a été ajoutée (ticket #119)
- On peut maintenant signaler un objet depuis sa fiche (au tap sur un objet sur la carte) (ticket #141)

### Changed
- Sur les pages secondaires comportant un header avec boutons de navigation, ce header est maintenant en "sticky" pour être toujours visible (ticket #140)
- Le geste de swipe back ne redirige plus vers la page de choix du groupe (ticket #140)
- La "status bar" est maintenant obligatoirement affichée en light mode pour garder les informations peu importe le thème du device (ticket #139)

### Fixed
- Les couches 'Carte topographique( (IGN Sanc 25)' et 'Carte IGN' sont maintenant correctement affichées (ticket #98)

## [0.0.8] - 2026-05-20

### Added
- On peut maintenant visualiser la localisation d'un signalement sur la carte, depuis la page de détails du signalement (ticket #99)
- On peut maintenant naviguer entre les signalements depuis la page de détails des signalements (ticket #99)
- La position de l'utilisateur est maintenant indiquée sur la carte à tout moment
- Le bouton pour verrouiller la vue sur la position de l'utilisateur a été ajouté (ticket #135)
- On peut maintenant créer un tracé directement depuis la home page, depuis les boutons d'accès rapide (ticket #135)
- Fonctionnalité de Signalement Rapide (ticket #122)

### Changed
- Les boutons de zoom ont été déplacés en haut à droite de l'écran
- Un appui long sur al carte ouvre une action sheet (en bas de l'écran) et non plus une alerte, pour ne pas cacher l'écran (ticket #106)

### Fixed
- Un geste de zoom sur la carte ne déclenche plus la fonction d'appui long (ticket #106)
- Une nouvelle trace dans un signalement n'écrase plus la trace précédente (ticket #110)

## [0.0.7] - 2026-05-07

### Added

- Un double-tap sur le bouton de centrage vérouille maintenant le centrage, avec un recentrage déclenché toutes les 30 secondes (ticket #135)
- On peut maintenant visualiser un signalement sur la carte depuis le brouillon de celui-ci (ticket #100)
- Un appui long sur la carte ouvre maintenant une alerte pour proposer à l'utilisateur de créer un signalement à cet endroit, ou d'ouvrir cet endroit dans une appli de navigation (ticket #106)
- On peut maintenant ajouter une trace GPS avant de créer un signalement, et l'exporter au format GPX (ticket #110)

### Changed

- La liste des thèmes proposés dans un nouveau signalement sont ceux par défaut (shared themes) si un utilisateur n'a as de groupe associé
- La position d'un signalement peut maintenant être modifiée lorsqu'on modifie un brouillon (ticket #103)
- Dans la page listant les signalements, ceux-ci s'affichent maintenant dans l'ordre décroissant par ID, et la date de mise à jour est également affichée dans la liste (ticket #102)
- La source du GPS n'est modifiable qu'en mode expert
- Le niveau de zoom au recentrage est passé de 13 à 16  (ticket #135)

### Fixed

- L'opacité des couches Géoservices (Plan IGN) fonctionne à présent (ticket #98)
- L'opacité des "groupes de couches" sont maintenant décorrélées des couches elles-mêmes (ticket #98)
- On peut maintenant correctement ajouter un objet à un signalement, sans collision avec le mode signalement direct (ticket #138)
- Ajouter une nouvelle trace à un signalement ne supprime plus la précédente trace (ticket #110)

## [0.0.6] - 2026-05-06

### Added

### Changed

- Un utilisateur qui n'a pas de groupe est maintenant redirigé vers la home page et non plus vers la page de choix de groupe après connexion

### Fixed

## [0.0.5] - 2026-04-30

### Added

- Choix du mode d'affichage (débutant, confirmé, expert) dans les paramètres de l'application
- Ajout des options de l'affichage de la carte (zoom, recherche, rotation) dans les paramètres de l'application
- Ajout du mode "no cache" dans l'app, et dans les paramètres de l'application
- Ajout des informations de "Maintenance" dans les paramètres de l'application

### Changed

- Le contenu de la page "A propos du guichet" affiche maintenant la valeur du champ editorial ou description du groupe. (ticket #118)
- Item "Guichet" du menu de gauche supprimé (ticket #92)
- La tab "Guichet" de la tabbar ouvre maintenant les couches du guichet utilisé (ticket #92)

### Fixed

- Les couches s'affichent maintenant dans le bon ordre

## [0.0.4] - 2026-04-27

### Added

- Support du more hors ligne (téléchargement de zones, couches, fonds de carte ; switch online/offline ; gestion du cache)
- Pages 'À propos du guichet'
- Pages 'À propos des signalements'

### Changed

### Fixed

## [0.0.3] - 2026-04-07

### Added

- Un utilisateur peut maintenant changer de groupe via la page Mes Groupes
- Un utilisateur peut maintemander demander à rejoindre un groupe via la page Mes Groupes
- L'app affiche maintenant un loader à l'ouverture, pour éviter un écran blanc de quelques secondes
- L'app pré-sélectionne automatiquement le dernier groupe actif, lors de la page de sélection après login (voir ticket #5)
- Ajout du lien "Mot de passe oublié"

### Changed

- Le module d'authentification a été externalisé dans le package mobile-core. La refonte utilise maintenant l'auth depuis ce package, et non plus localement.
- Remplacement des libellés "Profil actif" par "Groupe" (voir ticket #5)
- Ajustements de style dans divers endroits de l'app

### Fixed

- Lors de la sélection du groupe, un text "common.loading" s'affichait brièvement à l'appui sur le bouton. C'est corrigé. (voir ticket #5)

## [0.0.2] - 2026-03-27

### Added

- Ajout des contributions directes avec gestion des conflits

### Changed

### Fixed

- Résolution d'un problème provoquant un chargement à l'ouverture long, qui pouvait faire planter l'application

## [0.0.1] - 2026-03-23

### Added

- Implémentation basique des pages 'Aide' et 'À propos'.
- Meilleure gestion des erreurs et des logs d'erreurs.

### Changed

- La modale d'onboarding est maintenant affichée seulement après la fin de l'écran de chargement initial.
- Le chargement au démarrage est plus fluide, le timeout mieux géré.
- Le nom du groupe actif est maintenant affiché à la place du placeholder

### Fixed

- La déconnexion vide maintenant complètement la session locale, donc une réouverture de l'application renvoie bien vers la page de connexion.
- Sur mobile, fermer le navigateur de connexion sans se connecter réinitialise maintenant correctement le bouton "Se connecter".
- Au redémarrage de l'application, les utilisateurs connectés ne voient plus brièvement la page de connexion avant la redirection.
- Sur Android, le tap sur les boutons, switches et éléments de menu ne montre plus le "highlight" bleu.
