# Notice d'utilisation de l'Espace collaboratif Mobile 4.0.0

Notice technique d’utilisation de l’Espace collaboratif Mobile. Elle se décline en version Android ou iOS. Les captures d’écran sont faites depuis Android. Quelques éléments peuvent changer sous iOS.

## Sommaire

- [Prérequis](#prérequis)
- [Connexion](#connexion)
- [Perte de connexion](#perte-de-connexion)
- [Choix du groupe](#choix-du-groupe)
  - [Sélection d’un autre groupe](#sélection-dun-autre-groupe)
- [Chargement du guichet et des couches](#chargement-du-guichet-et-des-couches)
- [Eléments de l’interface](#eléments-de-linterface)
  - [Affichages des boutons](#affichages-des-boutons)
  - [Boutons de l’interface](#boutons-de-linterface)
  - [Positionnement](#positionnement)
  - [Eléments visuels de la carte :](#eléments-visuels-de-la-carte)
- [Menu principal](#menu-principal)
  - [Menu ‘Signalements’](#menu-signalements)
  - [Menu Guichet](#menu-guichet)
  - [Menu Mon compte](#menu-mon-compte)
- [Travailler dans un guichet](#travailler-dans-un-guichet)
  - [Boutons des couches](#boutons-des-couches)
  - [Editer un objet](#editer-un-objet)
  - [Gestion des conflits](#gestion-des-conflits)
- [Outils d’édition](#outils-dédition)
  - [Création d’une géométrie](#création-dune-géométrie)
  - [Utilisation du magnétisme](#utilisation-du-magnétisme)
- [Module de levé GNSS](#module-de-levé-gnss)
- [Menu Paramètres](#menu-paramètres)
  - [Affichage de la carte](#affichage-de-la-carte)
  - [Source GNSS](#source-gnss)
  - [Réglage trace GNSS](#réglage-trace-gnss)
  - [Paramètres avancés](#paramètres-avancés)
  - [Import/export](#importexport)
- [Fonctionnalités supplémentaires](#fonctionnalités-supplémentaires)
  - [Mes flux :](#mes-flux)
  - [Aller à :](#aller-à)
- [Aide :](#aide)
- [A propos :](#a-propos)
- [Annexe](#annexe)
  - [Signalement rapide](#signalement-rapide)

## Prérequis

L’utilisation de l’Espace Co mobile nécessite d’avoir un compte préalablement créé sur https://espacecollboratif.ign.fr.

![](assets/page04_img001.png)

![](assets/page04_img002.png)

L’application doit être téléchargée et installée depuis les stores Android ou iOs

## Connexion

A l’ouverture de l’application, lors de la première connexion, ou à chaque cycle (12h), l’invite de connexion s’affiche. Appuyer sur ‘Se connecter’

![](assets/page04_img003.png)

Choisir le mode de connexion : Espace CO ou ProConnect. Saisir login et mot de passe.

- Connexion standard (identifiants Espace Collaboratif)

![](assets/page04_img004.png)

- Connexion avec ProConnect

![](assets/page04_img005.png)

![](assets/page04_img006.png)

Note : un jeton de 12h est affecté à l’utilisateur. Il permet un lancement rapide de l’application dans ce laps de temps. En cas de changement d’utilisateur, utiliser le menu de Déconnexion

## Perte de connexion

Dans le cas d’absence de réseau mobile ou wifi, l’application peut être lancée en mode déconnecté via l’invitation sous le bouton qui apparait alors :

![](assets/page05_img007.png)

En cas de non-connexion au réseau, un bandeau informe l’utilisateur :

![](assets/page05_img008.jpeg)

Un message d’avertissement apparaît pour prévenir l’utilisateur et proposer l’activation du mode Hors-ligne.

![](assets/page05_img009.png)

![](assets/page05_img010.jpeg)

Le bandeau disparaît automatiquement dès que la connexion est rétablie, et l’utilisateur en est informé. Il peut désactiver le mode ‘Hors-ligne’.

![](assets/page05_img011.png)

![](assets/page05_img012.jpeg)

Les outils de signalement, de levé et d’édition restent fonctionnels, même sans connexion.

## Choix du groupe

Juste après la connexion : indication de l’utilisateur connecté et récupération du dernier groupe utilisé. Il est possible de retourner à la connexion pour changer d’utilisateur.

![](assets/page06_img013.png)

![](assets/page06_img014.png)

### Sélection d’un autre groupe

Utiliser le menu déroulant pour sélectionner un autre groupe.

![](assets/page06_img015.png)

## Chargement du guichet et des couches

L’application se charge avec un affichage par défaut des couches du groupe, à l’emplacement de l’utilisateur. L’affichage paramétré par la suite dans la session sera conservé lors de la prochaine utilisation.

![](assets/page06_img016.jpeg)

![](assets/page06_img017.jpeg)

## Eléments de l’interface

![](assets/page07_img018.jpeg)

### Affichages des boutons

Par défaut (mode Débutant)

![](assets/page07_img019.png)

Recherche par adresse, Parcelle ou coordonnées.

![](assets/page07_img020.png)

Bouton de Zoom/Dé-zoom

![](assets/page07_img021.png)

Optionnel

Pour un accès aux fonctionnalités d’affichage supplémentaire, changer de mode depuis ‘Mode d’affichage des Menus’

![](assets/page07_img022.png)

Outil de mesure (longueur et surface) (mode Confirmé et Expert)

### Boutons de l’interface

![](assets/page07_img023.png)

Entrer en mode signalement

![](assets/page07_img024.png)

Accès direct aux couches du guichet

Accès aux couches disponibles (signalements, données, fonds de carte et flux)

![](assets/page07_img025.png)

Accès aux signalements rapides. (Accessible en mode expert, avec le groupe Collecte MAJEC cf Annexe)

![](assets/page07_img026.png)

![](assets/page07_img027.png)

![](assets/page07_img028.png)

Navigation dans les volets

### Positionnement

![](assets/page08_img029.png)

![](assets/page08_img030.png)

Bouton de recentrage

• 1 tap : recentrage à la position de l’utilisateur. Si l’utilisateur est très dézoomé, zoom sur la position. Sinon recentrage simple. • Double tap (passe en vert ) : verrouillage de la position. En cas de déplacement, l’affichage ‘suit’ l’utilisateur. Recentrage toutes les 30s. Si l’utilisateur navigue sur la carte, le recentrage se fait 20s après la dernière action à l’écran.

![](assets/page08_img031.png)

![](assets/page08_img032.png)

![](assets/page08_img033.png)

![](assets/page08_img034.png)

Mode trace GNSS

Fonction accessible à partir du mode Confirmé. Une trace GNSS est une trace brute GNSS du trajet enregistré par l’utilisateur. La trace est la combinaison des positions enregistrées chaque seconde par l’appareil utilisé via la source GNSS paramétrée. (Voir source GNSS) La position de l’utilisateur est figurée par une flèche orientée dans le sens du déplacement et reste au centre de l’écran (exemple à gauche). Si l’utilisateur effectue une action sur la carte, le recentrage revient 10s après la dernière action. Ce mode de levé ne prend pas en compte les paramètres de déports et autres réglages disponibles en mode signalement GNSS. (Voir signalement via GNSS) Ce mode n’est pas préconisé pour les besoins en MAJEC.

![](assets/page08_img035.png)

L’enregistrement est décidé par l’utilisateur avec l’aide des boutons suivants apparus sur l’interface :

![](assets/page08_img036.png)

Lancement de la trace GNSS

![](assets/page08_img037.png)

Validation de la trace en cours

![](assets/page08_img038.png)

Annulation de la trace en cours

![](assets/page08_img039.png)

Pause de la trace en cours

Exploitation d’une trace GNSS

Depuis l’interface, appuyer sur la trace et choisir l’option ‘Travail sur les traces’

![](assets/page09_img040.png)

![](assets/page09_img041.jpeg)

L’utilisateur a le choix d’exporter la trace au format GPX ou de l’associer à un nouveau signalement. Le croquis sera alors joint directement au signalement. (Voir Création d’un signalement)

![](assets/page09_img042.png)

![](assets/page09_img043.jpeg)

### Eléments visuels de la carte :

Emplacement de l’utilisateur Légende des signalements sur la carte :

Reçu dans nos services

Pris en compte

Rejeté

Brouillon (non envoyé)

Cluster des signalements

![](assets/page09_img044.png)

5

![](assets/page10_img045.png)

## Menu principal

![](assets/page10_img046.png)

### Menu ‘Signalements’

![](assets/page10_img047.png)

Définition : un signalement est un objet ponctuel créé par un utilisateur à un emplacement géographique défini. Il contient un thème, une description. Il peut contenir des information attributaires. L’utilisateur peut y associer des objets géométriques, des photos ou des fichiers joints. C’est un outil de transfert de l’information d’un utilisateur vers un autre, ou un groupe d’utilisateurs.

Signalements du groupe

Permet de consulter tous les signalements d’un groupe. Ils sont classés du plus récent au plus ancien. Légende pour la consultation des signalements :

![](assets/page10_img048.jpeg)

Tous les signalements d’un groupe sont affichés.

![](assets/page10_img049.png)

Filtrer les signalements

Il est possible d’appliquer des filtres pour faciliter la consultation.

![](assets/page11_img050.png)

![](assets/page11_img051.png)

![](assets/page11_img052.png)

Mes signalements

Le menu ‘Mes signalements’ permet de consulter les signalements faits par l’utilisateur dans la session courante. On y retrouve les signalements envoyés et ceux en brouillon (non envoyés)

![](assets/page11_img053.png)

Envoyer depuis ‘Mes signalements’

Le bouton Envoyer (X) permet de transmettre les X signalements en brouillon dans le système de l’espace collaboratif. Depuis ce menu, l’envoi de signalements se fait en lot de X signalements en brouillon.

Vider la liste depuis ‘Mes signalements’

![](assets/page11_img054.png)

![](assets/page11_img055.jpeg)

Afin de faciliter la consultation des signalements de l’utilisateur, ce bouton permet de supprimer du cache :

- Les signalements déjà envoyés - Tous les signalements (ceux envoyés ET ceux en brouillon)

Consultation des signalements

Les signalements sont consultables : Depuis la liste des signalements : Menu > Signalements > Signalements du groupe. Après l’application des filtres (facultatif) puis en sélectionnant un signalement, on affiche le contenu de sa fiche. Il est possible de naviguer vers les autres signalements depuis les flèches :

![](assets/page12_img056.jpeg)

![](assets/page12_img057.png)

Depuis la carte : en sélectionnant un signalement, on accède à sa fiche de contenu. En cas de consultation depuis la liste, on peut naviguer d’un signalement à l’autre.

![](assets/page12_img058.jpeg)

Nouveau Signalement

3 cheminements sont possibles pour créer un signalement :

1. Signalement express depuis la carte

Depuis l’interface, exercer un appui long à l’emplacement voulu du signalement : Créer un signalement

![](assets/page13_img059.png)

![](assets/page13_img060.jpeg)

![](assets/page13_img061.png)

![](assets/page13_img062.png)

2. Signalement depuis le bouton de la barre d’outils

Via ce bouton, l’interface propose la création de signalements avec le même mode opératoire que ci-après :

3. Signalement depuis le Menu

Via ce menu, l’interface propose la création de signalement :

![](assets/page13_img063.jpeg)

Par défaut, l’emplacement du signalement est proche de la position de l’utilisateur. Déplacer la carte pour définir l’emplacement souhaité pour le signalement, puis choisir Signalement standard. Si vous souhaitez effectuer un lever GNSS, effectuer un Signalement via GNSS

Signalement standard

![](assets/page14_img064.png)

▪ Visuel de l’emplacement du signalement choisi par

![](assets/page14_img065.png)

▪ Rappel des coordonnées du signalement. Modifiable via ,

se déplacer sur la carte et Valider la position

![](assets/page14_img066.png)

▪ Choix du thème

o si présence d’attributs : les remplir

▪ Ajouter un commentaire au signalement.

▪ Ajout de photos depuis l’appareil ou la galerie. Pas de conservation des métadonnées des photos. ▪ Ajout d’objets d’un guichet, en tant que croquis (avec attributs). ▪ Ajout de croquis ponctuels, linéaires, surfaciques

▪ Envoyer le signalement ▪ Enregistrer en brouillon (à retrouver dans Mes signalements) ▪ Annuler la saisie en cours

Ajouter un croquis à signalement

Avec l’outil d’édition, tracer les croquis. Chaque objet apparaîtra sur la carte et dans la fiche du signalement.

![](assets/page14_img067.jpeg)

Ajouter un objet d’un guichet à un signalement

Développer la partie objet lors de la création du signalement puis Ajouter un objet. Sélectionner l’objet désiré depuis la carte. L’utilisateur peut également sélectionner un objet du guichet puis utiliser la fonction Signaler cet objet. Un croquis est alors créé à partir de la géométrie de l’objet sélectionné :

![](assets/page15_img068.png)

![](assets/page15_img069.png)

Signalement via GNSS

Le signalement sera créé à l’emplacement de l’utilisateur. L’ouverture du module de levé s’exécute après avoir appuyé sur Commencer (Voir Module de levé GNSS)

![](assets/page16_img070.png)

Enregistrement et Envoi d’un/des signalement(s)

Un fois achevé, un signalement peut être envoyé directement, mis en brouillon ou annulé.

![](assets/page16_img071.jpeg)

Modification d’un signalement

Pendant sa création ou tant qu’il n’a pas été envoyé, tout signalement fait dans la session est modifiable depuis le bouton Modifier tant qu’il est en brouillon. Chaque attribut est alors éditable. Pour modifier la position du signalement, cliquer sur le crayon puis se déplacer sur la carte et Valider la position :

![](assets/page16_img072.png)

![](assets/page16_img073.jpeg)

![](assets/page16_img074.jpeg)

![](assets/page16_img075.jpeg)

A propos des signalements

Retrouvez ici la définition d’un signalement et différentes explications.

![](assets/page17_img076.png)

### Menu Guichet

Mode Hors Ligne

Ce menu permet le paramétrage des zones ‘Hors Ligne’ : le chargement de données vecteur, ou de raster dans le cache de l’application. Possibilité de définir des Zone de chargement, effectuer une sélection de couches de données d’un guichet. Les données chargées sont stockées dans le cache de l'application. Toute opération de suppression du cache supprimera toutes données chargées par ce biais.

Etat du cache

Permet d’activer le mode Hors Ligne. Avoir le visuel sur l’état du cache.

![](assets/page17_img077.jpeg)

Zones

Section pour le paramétrage des zones et visualisation des zones déjà paramétrées. Utiliser le bouton Nouvelle zone pour lancer un paramétrage.

![](assets/page17_img078.png)

Définir une zone

La fenêtre offre deux possibilités : Définir une zone manuellement ou par sélection d’objet(s) surfacique(s) d’un guichet

![](assets/page18_img079.png)

![](assets/page18_img080.jpeg)

Personnalisée L’interface s’affiche avec le fond de carte par défaut.

![](assets/page18_img081.png)

Il est possible d’afficher les données du guichet pour faciliter la sélection. Avec Un fois la position définie, appuyer sur Ajouter la vue. Réitérer autant de fois que voulu et Valider.

![](assets/page18_img082.jpeg)

![](assets/page19_img083.jpeg)

Par sélection d’objets Ce mode consiste à s’appuyer sur des objets d’une couche du guichet utilisé, dont l’emprise sera la géométrie de la nouvelle zone. Les couches de sélection proposées sont celles disponibles sur le guichet. La couche de référence doit être visible dans l'interface avant d'entrer dans le menu Hors Ligne.

![](assets/page19_img084.png)

![](assets/page19_img085.png)

![](assets/page19_img086.png)

Depuis la carte, sélectionner les objets voulus. En cas de superposition d’objets, une liste de choix apparaît. Sélectionner l’objet voulu et ajouter la sélection. Répéter l’opération autant de fois que possible et Valider.

![](assets/page20_img087.jpeg)

![](assets/page20_img088.jpeg)

![](assets/page21_img089.jpeg)

Données vecteur

Pour ajouter des couches de données, appuyer sur Ajouter des couches

![](assets/page21_img090.jpeg)

Sélectionner les couches désirées en utilisant le bouton de bascule et les cases de sélection. Et Valider.

![](assets/page21_img091.png)

![](assets/page21_img092.jpeg)

![](assets/page21_img093.png)

![](assets/page21_img094.png)

![](assets/page21_img095.png)

![](assets/page21_img096.png)

![](assets/page21_img097.png)

![](assets/page21_img098.png)

Une fois validées, les couches apparaissent en attente de chargement :

![](assets/page21_img099.png)

Afin de lancer le téléchargement, appuyer sur Charger

![](assets/page22_img100.jpeg)

Sélectionner la Zone voulue s’il y en a plusieurs.

![](assets/page22_img101.png)

![](assets/page22_img102.jpeg)

Visualisation de l’avancement du chargement (couches en cours et tuiles). Il est possible d’annuler un chargement en cours.

![](assets/page22_img103.png)

Une fois le chargement terminé, une notification apparaît quelques secondes.

![](assets/page22_img104.png)

Une fois les couches chargées, il est possible de les supprimer, ou de relancer un

![](assets/page22_img105.png)

chargement séparé des couches via les boutons . Ou de manière globale avec les boutons suivants :

![](assets/page22_img106.jpeg)

Fonds de cartes

La section pour le chargement des fonds hors ligne se situe en bas du module Hors- Ligne :

Ajouter une carte

Appuyer sur le bouton Ajouter une carte

![](assets/page23_img107.jpeg)

Nommer la carte, sélectionner le fond de carte désiré. Choisir l’intervalle des échelles à charger. Valider

![](assets/page23_img108.png)

![](assets/page23_img109.png)

![](assets/page23_img110.png)

![](assets/page23_img111.jpeg)

![](assets/page23_img112.png)

![](assets/page23_img113.png)

Choisir la zone pour laquelle on souhaite charger le fond de carte

![](assets/page23_img114.png)

![](assets/page23_img115.png)

Récapitulatif du chargement à venir. Appuyer sur Charger.

![](assets/page23_img116.png)

![](assets/page23_img117.jpeg)

Note : Si clic sur Annuler, la configuration est enregistrée, et le chargement peut être lancé plus tard :

![](assets/page24_img118.png)

![](assets/page24_img119.jpeg)

Aperçu du déroulement du chargement. Il est possible d’annuler le chargement.

![](assets/page24_img120.png)

Une fois le chargement terminé, la configuration apparait avec les options suivantes :

![](assets/page24_img121.jpeg)

Afficher/masquer | Centrer la carte sur l’emprise mise en cache |paramétrée | Rafraîchir

le chargement | Renommer le fond | Supprimer la configuration

A propos du guichet

Informations et description du guichet en cours d’utilisation. Description des couches et légendes

![](assets/page24_img122.png)

### Menu Mon compte

Mes informations

Récapitulatif des données de l’utilisateur connecté.

![](assets/page24_img123.jpeg)

Mes groupes

Menu permettant l’accès à tous les groupes dont l’utilisateur est le membre Sélectionner le groupe cible et Changer pour ce groupe.

![](assets/page25_img124.png)

Groupe actuel

Groupe cible

Il est possible de demander à rejoindre un autre groupe avec Rejoindre un autre groupe :

![](assets/page25_img125.png)

Avertissement avant changement de groupe :

![](assets/page26_img126.png)

![](assets/page26_img127.jpeg)

Déconnexion

Utiliser ce menu pour déconnecter l’utilisateur de l’application, et empêcher l’utilisation du compte par une autre personne utilisant le même appareil.

![](assets/page26_img128.png)

![](assets/page26_img129.jpeg)

## Travailler dans un guichet

Accéder aux couches du guichet via les boutons de l’interface. Le bouton Guichet donne l’accès direct aux couches de Données du guichet. Le bouton Couche donne accès aux couches liées au guichet :

![](assets/page27_img130.png)

![](assets/page27_img131.png)

- Signalements : accès aux 3 couches

o Signalements (du groupe) o Croquis (des signalements en brouillon) o Mes signalements (non envoyés) - Guichet : indique le nombre de couches et leur donne l’accès - Mes flux : gérer l’affichage et le paramétrage d’un flux (Voir Mes flux) - Fonds de carte : gérer l’affichage des Fonds de cartes associés à un guichet

![](assets/page27_img132.png)

La visualisation des couches peut se gérer par les ‘yeux’ de façon globale ou par couche :

![](assets/page27_img133.png)

![](assets/page27_img134.png)

L’opacité des couches ainsi que leur ordre d’empilement se gère grâce au curseur de chaque couche, et par cliquer-glisser via le bouton

![](assets/page27_img135.png)

![](assets/page27_img136.jpeg)

![](assets/page27_img137.png)

### Boutons des couches

![](assets/page28_img138.png)

Entrer en mode édition

![](assets/page28_img139.png)

Envoyer les modifications

![](assets/page28_img140.png)

Recharger la totalité de la couche

![](assets/page28_img141.png)

Verrouiller/déverrouiller la couche (cadenas vert = couche modifiable)

![](assets/page28_img142.png)

Informations sur la couche

![](assets/page28_img143.png)

![](assets/page28_img144.jpeg)

![](assets/page28_img145.png)

Choisir le style de la couche (si disponible)

### Editer un objet

Depuis l’interface, cliquer sur l’objet choisi. Si plusieurs objets sont superposés, une fenêtre de sélection apparaît. Choisir l’objet désiré.

![](assets/page28_img146.png)

![](assets/page28_img147.jpeg)

Pour sélectionner un autre objet proposé appuyer sur la flèche allant à gauche depuis le titre de la fiche, puis sélectionner l’objet réellement désiré.

![](assets/page28_img148.png)

Pour entrer en édition Editer l’objet :

![](assets/page28_img149.jpeg)

Astuce : En cas de déplacement de la carte avec un objet sélectionné, on peut revenir sur l’objet en cours de sélection en effleurant le titre ‘Fiche objet’ de droite à gauche ou inversement.

Edition attributaire

Une fois en mode édition, il est possible d’éditer les attributs de l’objet.

![](assets/page29_img150.jpeg)

![](assets/page29_img151.png)

Modification géométrique

Entrer en mode édition géométrique depuis les couches et . Ou fermer la fiche attributaire en cours d’édition. La barre d’outils d’édition apparaît avec l’information de la classe en cours de modification. Avec la barre d’outils d’édition, il est possible de créer de nouveaux objets (ponctuel, linéaire et surfacique en fonction de la classe d’objet), de modifier les objets existants et d’en supprimer. En fonction de la classe d’objet, le mode de création bascule entre ponctuel, linéaire ou surfacique. Une fois l’objet validé, éditer les attributs et Enregistrer. Se référer à la section Outils d’édition pour son utilisation.

![](assets/page29_img152.png)

Envoyer ses modifications

Le récapitulatif des modifications est visible au niveau de l’ensemble des couches ou au niveau de chaque couche où les modifications ont eu lieu. Appuyer sur l’icône d’envoi à l’emplacement au choix. (Globalement ou individuellement)

![](assets/page30_img153.png)

![](assets/page30_img154.png)

ou

![](assets/page30_img155.jpeg)

![](assets/page30_img156.png)

Un message averti l’utilisateur du succès ou non de la modification.

Annulation des modifications

![](assets/page30_img157.png)

Pour annuler TOUTES les modifications d’une couche, utiliser le bouton accessible depuis Mes Couches

![](assets/page30_img158.jpeg)

![](assets/page30_img159.png)

### Gestion des conflits

Un conflit survient quand un objet a subi une évolution sur le serveur et que l’utilisateur intervient sur ce même objet sur une version antérieur à cette modification (objet non encore synchronisé dans l’application). La base de données doit avoir été configurée pour gérer ces cas. Le module de gestion des conflits entre en jeu. Ci-après, exemple de cas sur le champ nature_detaillee d’une construction ponctuelle. Considérant les valeurs suivantes :

- Valeur V0 du serveur : Pylône météo - Valeur V1 chargée sur l’interface : Antenne - Valeur V2 modifiée par utilisateur : Radôme Au moment de l’envoi sur le serveur, s’il y a conflit entre les données, apparition des modules de conflit et de comparaison :

Module de conflit :

![](assets/page31_img160.png)

![](assets/page31_img161.jpeg)

La première fenêtre détaille les objets concernés et l’action à mener par objet Forcer : remplace les données serveur par les données utilisateur Supprimer : supprime les modification utilisateur et reviens à l’état serveur Signaler : génère un signalement avec le croquis de l’objet utilisateur avec tous les attributs locaux incluant les modifications utilisateur, sans modifier l’objet serveur. Choisir un thème de signalement avant de fermer le module.

Module de comparaison :

Les valeurs différentes (serveur/local) apparaissent. Il est possible de consulter le reste des attributs de l’objet en traitement.

![](assets/page31_img162.png)

![](assets/page31_img163.png)

Une fois que l’utilisateur a choisi une action, celle-ci est récapitulée dans la cellule du module de conflit. L’utilisateur doit alors Valider ses actions.

![](assets/page31_img164.jpeg)

## Outils d’édition

Le fonctionnement de l’outil d’édition est identique pour le mode croquis et pour l’édition des données.

![](assets/page32_img165.png)

![](assets/page32_img166.png)

L’outil apparaît :

![](assets/page32_img167.png)

![](assets/page32_img168.png)

• Pendant la rédaction d’un signalement via Ajouter un croquis • En mode édition d’un guichet. La classe concernée apparait sous la barre d’outils :

![](assets/page32_img169.png)

![](assets/page32_img170.png)

Création d’objet ponctuel

![](assets/page32_img171.png)

![](assets/page32_img172.png)

Création d’objet linéaire

![](assets/page32_img173.png)

![](assets/page32_img174.png)

Création d’objet surfacique

![](assets/page32_img175.png)

![](assets/page32_img176.png)

Modification de géométrie, par appui long sur le nœud de l’objet et déplacement

![](assets/page32_img177.png)

![](assets/page32_img178.png)

Sélection

![](assets/page32_img179.png)

![](assets/page32_img180.png)

Suppression

![](assets/page32_img181.png)

![](assets/page32_img182.png)

Annulation du dernier point de la saisie en cours

![](assets/page32_img183.png)

![](assets/page32_img184.png)

Magnétisme ON/OFF

![](assets/page32_img185.png)

![](assets/page32_img186.png)

Fermer

### Création d’une géométrie

En fonction de la classe d’objet, le mode de création bascule entre ponctuel, linéaire ou surfacique. Exemple pour une surface :

![](assets/page33_img187.jpeg)

Créer les différents points de la géométrie par appui simple, et valider par double tap. Note :apparition de la longueur ou de la surface en cours de saisie.

### Utilisation du magnétisme

La saisie peut être facilité par l’activation du magnétisme. La géométrie en cours de saisie ou en cours de modification peut interagir avec elle-même ou les géométries des objets d’un guichet.

![](assets/page33_img188.jpeg)

En cours de saisie, si un objet existe sous la saisie, la géométrie créée se rattache à lui. Pour cibler un nœud particulier, effectuer un appui long pour activer le pointeur

![](assets/page34_img189.jpeg)

Glisser vers le nœud ou la ligne désirée > changement de couleur du pointeur Relâcher : le point est accroché.

![](assets/page34_img190.jpeg)

Terminer la saisie en bouclant la forme ou par double tap.

## Module de levé GNSS

Le module de levé s’active dans le cas d’un Signalement via GNSS ou depuis le bouton Signalement Rapide du mode expert de certains groupes. (Voir Signalement Rapide) Dans l’interface : apparition du thème utilisé en haut de l’écran :

![](assets/page35_img191.png)

![](assets/page35_img192.png)

Barre d’outils de levé

![](assets/page35_img193.jpeg)

De gauche à droite :

- Lancer le levé - Pause du levé (interruption du tracé, mais reprise en restant accroché au précédent linéaire) - Valider le levé - Stopper le levé en cours / Quitter l’interface de levé

![](assets/page35_img194.png)

- Objet suivant (découpe)

![](assets/page35_img195.png)

- Changer de thème

![](assets/page35_img196.png)

- Changer de mode (voiture/piéton)

- Accès aux réglages des déports et intervalles d’enregistrement. Affichage des paramètres courants. En cours de levé, la position de l’utilisateur est symbolisée par une flèche orientée dans le sens du déplacement. Le tracé enregistré apparait au fur et à mesure de la saisie. L’information en bas de l’écran indique le nombre de points enregistrés et la longueur de l’objet levé depuis le début de sa création :

![](assets/page35_img197.png)

![](assets/page35_img198.png)

![](assets/page35_img199.jpeg)

Note : à chaque coupure réalisée, un nouveau signalement est créé au départ du nouveau linéaire.

![](assets/page35_img200.png)

![](assets/page35_img201.png)

Réglages des déports et intervalles d’enregistrement

![](assets/page36_img202.png)

![](assets/page36_img203.png)

![](assets/page36_img204.jpeg)

![](assets/page36_img205.png)

![](assets/page36_img206.png)

![](assets/page36_img207.jpeg)

Déports :

Accès au réglage des déports depuis la barre d’outils (compensation de la hauteur d’antenne et latéralité de l’axe du véhicule). Permet de basculer en négatif. • Un décalage à gauche implique un paramétrage négatif du déport planimétrique. Cas d’usages :

![](assets/page36_img208.png)

-1.5 (déport à gauche) 4 (déport à droite)

![](assets/page36_img209.png)

![](assets/page36_img210.png)

Déport altimétrique à paramétrer : Le déport planimétrique sert à soustraire la hauteur d’antenne aux mesures effectuées, au moment du traitement des levés GNSS.

Déport altimétrique 1,5 Déport altimétrique 1,1

![](assets/page36_img211.png)

![](assets/page36_img212.png)

Les valeurs paramétrées dans chacun des modes de levé (Voiture ou piéton) sont sauvegardées. Les paramètres sont récupérés lorsque l’utilisateur bascule de l’un à l’autre des modes. Un fois configurés, les déports sont affichés dans la barre d’outils.

Intervalle minimale entre point(m) : Par défaut configuré à 5m. Ce paramètre empêche l’enregistrement de points dont l’écart est inférieur à la valeur définie.

Intervalle d’enregistrement :

Ce paramètre peut être configuré en mètres ou en secondes. Il permet d’influencer l’intervalle d’enregistrement des points. Recommandations : En levé motorisé : Paramétrage en secondes. Plus la vitesse de déplacement est rapide, moins la valeur devra être élevée. 1s est adapté dans la plupart des cas. En cas de déplacement ‘lent’ le paramètre peut être passé à 5s. En levé à pied : Privilégier le paramétrage en mètres. 2 à 5m pour des levés classiques. En cas de tracé sinueux, passer à 1m. Ce ne sont que des recommandations, l’utilisateur est libre de choisir les paramètres, chaque levé est différent, l’utilisateur est le meilleur juge en fonction de la réalité du terrain.

## Menu Paramètres

![](assets/page38_img213.png)

### Affichage de la carte

Paramétrages des outils visibles sur la carte à partir du mode Confirmé

![](assets/page38_img214.png)

![](assets/page38_img215.png)

### Source GNSS

Choix de la source GNSS. Par défaut, l’antenne interne de l’appareil est utilisée. En cas d’utilisation d’antenne externe, une fois paramétrée, vous pourrez l’utiliser avec l’option GNSS externe.

![](assets/page38_img216.png)

![](assets/page38_img217.png)

Note : en cas d’utilisation d’une antenne externe, nous recommandons la désactivation de la précision de localisation Google qui pourrait interférer avec l’antenne GNSS. Cette option est disponible depuis les Services de localisation de l’appareil Android.

![](assets/page38_img218.png)

![](assets/page38_img219.png)

![](assets/page38_img220.png)

Accéder depuis Paramètres Appliquer les configurations suivantes :

![](assets/page38_img221.png)

•

![](assets/page38_img222.jpeg)

•

### Réglage trace GNSS

Configuration par défaut des précisions GNSS minimales attendues afin de pouvoir afficher une position ainsi que la distance minimale pour l’enregistrement entre 2 points. Ces paramètres sont supplantés par les paramètres de déport et d’intervalle s’ils ont été paramétrés.

![](assets/page39_img223.png)

### Paramètres avancés

![](assets/page39_img224.png)

Mode d’affichage des menus

L’affichage des Menus et certaines fonctionnalités dépendent du paramètre Débutant/Confirmé/Expert afin de s’adapter aux besoins de l’utilisateur. Changer le mode depuis le ‘Mode d’affichage des menus’

No Cache

Permet une purge des données du cache au prochain lancement de l’application. ATTENTION : perte de tout travail non synchronisé et des données hors lignes chargées.

![](assets/page39_img225.png)

Maintenance

![](assets/page39_img226.png)

Voir le statut de la mémoire occupée par l’appareil.

### Import/export

Exporter : Génère un fichier JSON avec les choix indiqués. L’utilisateur dispose au choix d’exporter :

• Les préférences : o Ordre opacité et visibilité des couches o Zones hors ligne (définitions) o Paramètres GNSS

• Les signalements non envoyés : o Les signalements en brouillon, avec leur description et leurs croquis Importer : rapatrie les préférences et/ou signalements précédemment exportés depuis l’application.

![](assets/page40_img227.png)

## Fonctionnalités supplémentaires

### Mes flux :

![](assets/page41_img228.png)

Depuis le menu Mes couches, appuyer sur le bouton pour paramétrer un flux :

![](assets/page41_img229.png)

![](assets/page41_img230.png)

Entrer l’adresse du flux désiré :

![](assets/page41_img231.png)

![](assets/page41_img232.png)

Appuyer sur Rechercher et sélectionner la couche désirée puis Charger

![](assets/page41_img233.png)

![](assets/page41_img234.jpeg)

Le flux est alors disponible dans Mes couches > Mes Flux

![](assets/page41_img235.png)

### Aller à :

L’appui long sur la carte permet d’accéder à la fonction Aller à, qui définit l’emplacement désigné comme destination d’un géonavigateur au choix de l’utilisateur. Ainsi l’utilisateur peut utiliser l’itinéraire suggéré par son application de navigation.

![](assets/page41_img236.jpeg)

![](assets/page41_img237.png)

![](assets/page41_img238.jpeg)

![](assets/page41_img239.png)

![](assets/page41_img240.jpeg)

![](assets/page41_img241.png)

![](assets/page42_img242.png)

## Aide :

FAQ suivante :

• Signalement o Comment faire un signalement ? o Comment envoyer un signalement ? o Consulter les signalements • Guichet o Qu’est-ce qu’un guichet ? o Comment créer un objet ? o Comment modifier un objet ? • Mon compte o Accéder à mon compte (lien) o Comment créer mon compte ?(lien)

![](assets/page42_img243.png)

## A propos :

• Note de version. • Description de l’application • Mentions légales

## Annexe

### Signalement rapide

Mode de saisie de signalement accessible avec le mode expert du groupe Collecte MAJECChoisir un thème rapide proposé, ou Autres en bas de la liste pour voir les autres thèmes disponibles.

![](assets/page43_img244.png)

![](assets/page43_img245.jpeg)

Dans l’interface : apparition du thème utilisé en haut de l’écran : L’utilisation du module de levé GNSS reste identique.

![](assets/page43_img246.png)

![](assets/page43_img247.png)
