# Cahier de recette et tests automatiques

Correspondance entre le cahier de recette (export Squash TM du 4 décembre 2026) et les tests Playwright de `tests/e2e/`. Chaque test automatique indique le cas qu'il couvre avec `testBookCase('5.1a Créer (simple)')`, et la page **Summary** de chaque run GitHub Actions donne le résultat de chaque cas.

Le cahier décrit encore l'ancienne application. Les tests suivent l'intention de chaque cas et l'adaptent aux écrans actuels ; la colonne « Écarts » liste ce qui a changé, pour aider à mettre le cahier à jour.

| Statut | Signification |
| :-: | --- |
| ✅ | Automatisé : à ne plus dérouler à la main, sauf sur téléphone avant une livraison |
| 🟡 | En partie : les étapes non couvertes restent à faire à la main |
| ✋ | Manuel : besoin d'un vrai téléphone, du vrai SSO, du site web ou de la carte dessinée |
| ➖ | N'existe plus dans l'application actuelle : à retirer ou réécrire dans le cahier |

## 1. Connexion

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 1.0 Création du compte de test | ✋ | `account` : liste des groupes et demande d'affiliation en attente | Création du compte et validation par mail : site web |
| 1.1 Connexion via l'API-v4 et plus | 🟡 | `startup` : page de connexion sans session, retour du SSO (code échangé, refus), « Bonjour… » et choix du groupe ; `account` : informations du compte, déconnexion | Saisie des identifiants sur le vrai SSO (bons et mauvais) |
| 1.1 Connexion (ancien) | ➖ | | Connexion depuis les paramètres, comptes sai1 à sai4 : ancienne application |
| 1.4 Persistance de connexion | ✅ | `account` | |
| 1.6 Déconnexion | ✅ | `account` (confirmer, annuler) | |
| 1.7 Fonctionnement en perte de réseau | 🟡 | `account` : connexion sans réseau depuis la page de connexion, alertes de perte et de retour du réseau, sortie du mode hors ligne | Démarrer l'appli sans réseau : impossible dans un navigateur. « Continuer sans connexion » n'apparaît qu'en mode expert, après un premier compte |

## 2. Ergonomie

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 2.1 Localisation | ✋ | | GNSS réel et déplacement du téléphone |
| 2.2 Recherche | 🟡 | `search` : suggestions d'adresses, fermeture de la liste | Centrage de la carte : invisible pour Playwright (la carte est un canvas) |
| 2.3 Recherche de parcelle | ✅ | `parcelSearch` | Centrage de la carte sur la parcelle |
| 2.4 Rechercher un objet | ✋ | | WFS externe avec identifiants |
| 2.5 Trace GPS | ✋ | | GNSS réel, export GPX sur le téléphone |
| 2.6 Affichage des menus selon le groupe | ➖ | | Le menu est le même quels que soient le groupe et le mode |
| 2.7 Mode débutant | ✅ | `settings` | |
| 2.8 Mode confirmé | ✅ | `settings` | |
| 2.9 Mode expert | ✅ | `settings` | |

## 3. Paramètres

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 3.2 Choix des paramètres d'affichage | ✅ | `settings` : boutons zoom, mesure et recherche ; rotation et flèche du nord | La rotation à deux doigts est simulée à la souris |
| Gestion des thèmes | ➖ | | Pas de réglage « Thématique étendue » |

## 4. Couches

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 4.1a Affichage des couches | ✅ | `layers` | |
| 4.1b Gérer le bloc « Fonds de carte » | 🟡 | `layers` : liste, opacité, œil du bloc masqué ou réaffiché automatiquement, choix gardés | Ordre des couches : voir bug 1. Les 3 fonds IGN sont toujours listés en plus de ceux du groupe |
| 4.2a Accès hors-ligne (interdit) | ➖ | | L'appli demande toujours un compte |
| 4.2f Persistance des choix d'affichage | ✅ | `layers`, et le test unitaire `infra/geoportailLayers` pour la carte elle-même | Le bloc « Cartes hors-ligne » n'est plus dans le panneau |
| 4.3a Affichage d'un WFS externe | ✋ | | Serveur externe avec identifiants |
| 4.3b Affichage d'un WMS externe | ✅ | `layers` | Pas de nom grisé selon le zoom |

## 5. Signalements

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 5.1a Créer (simple) | ✅ | `report`, `reportCreation` : brouillon, compteur du menu, liste | |
| 5.1b Créer (photo) | ✋ | | Appareil photo et album du téléphone |
| 5.1c Créer (annuler) | ✅ | `reportCreation` | Une alerte « Quitter la page ? » demande confirmation |
| 5.1d Créer (déplacer) | ✅ | `reportCreation` | |
| 5.1e Créer (pointé) | ✅ | `reportCreation` | Le premier thème est présélectionné, pas avec « Signalement standard » |
| 5.1f Créer (thème) | ➖ | | Pas de thème par défaut par groupe |
| 5.1g Créer (thème 2) | ✅ | `reportCreation` : groupe sans thème | |
| 5.1h Créer (thèmes IGN) | ➖ | | Pas de thèmes IGN à part |
| 5.1i Créer (attributs) | ✅ | `report`, `reportCreation` : valeurs par défaut, texte, nombres, attributs obligatoires, enregistrement | Calendrier des dates : sélecteur natif |
| 5.1j Créer (thème lié à une table) | ✅ | `report`, `reportCreation` : titres des colonnes, libellés des listes, valeurs par défaut, valeurs manquantes, longueurs et limites | La forme de ces thèmes dans l'API est supposée d'après l'ancienne appli, à vérifier sur la qualif (thème 375) |
| 5.1k Créer (croquis) | ✋ | | Dessin sur la carte |
| 5.2a Consulter (simple) | ✋ | | Appui sur un signalement de la carte |
| 5.2b Consulter (liste) | ✅ | `groupReports` : fiche, réponses (repliées à l'ouverture, la plus récente d'abord) | Centrage de la carte. L'étape 5 (légendes du guichet) n'est pas couverte. La forme des réponses dans l'API est supposée d'après l'ancienne appli, à vérifier sur la qualif |
| 5.3a Avancé (lier un objet) | 🟡 | `objectReport` : surface (MultiPolygon) et ligne d'un guichet signalées depuis leur fiche, croquis envoyé avec le type attendu par l'API (ticket #116) | Sélection d'objets sur la carte depuis le formulaire |
| 5.3b Avancé (lier un objet WMS) | ✋ | | Sélection d'objets sur la carte |
| 5.3c Avancé (lier une trace GPS) | ✋ | | GNSS réel |
| 5.3d Changer de groupe | ✅ | `account`, `reportCreation` | Le changement se fait dans Mon compte > Mes groupes |
| 5.3e Modifier | ✅ | `myReports` | |
| 5.3f Supprimer | 🟡 | `myReports` : supprimer un brouillon, vider toute la liste | Les choix « envoyés / ayant eu une réponse / clos » sont devenus « envoyés durant cette session / tous » |
| 5.4a Envoyer | ✅ | `report`, `myReports` | |
| 5.4b Envoyer (hors connexion) | ✅ | `report`, `myReports` | |
| 5.5 Actualiser | ✋ | | Réponses faites sur le site web ; l'appli n'a plus de réponses en attente |
| 5.6a, 5.6b, 5.6c Visualiser | ✋ | | Comparaison avec le site web, signalements dessinés sur la carte |
| 5.7a à 5.7d Filtrer | ✅ | `groupReports` : thème, statut, « Mes signalements », date, plusieurs filtres, effacement | Les filtres s'appliquent à la liste « Signalements du groupe », pas à la carte. Seuls 4 statuts sont proposés (question pour la MOA) |
| 5.8a Répondre | 🟡 | `groupReports` : statuts proposés, réponse obligatoire | La réponse part tout de suite : plus d'« Enregistrer » ni de réponse en attente. 9 statuts proposés au lieu de 6 |
| 5.8b Valider | ✅ | `groupReports` : réponse, nouveau statut dans la fiche et dans la liste | |
| 5.8c Répondre avec conflit | ✋ | | Réponse croisée avec le site web |
| 5.9 Cloner | ✅ | `groupReports` | Le clone devient un brouillon sans ouvrir de formulaire, et garde la position d'origine |
| 5.10 Y aller | ✋ | | Application de navigation du téléphone |
| Utilisateur sans groupe | ✅ | `reportCreation` : brouillon et envoi sans thème | À vérifier sur la qualif : le signalement part avec le groupe 0 |

## 6. Guichets

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 6.1a Affichage d'un guichet | ✅ | `layers` : couches du nouveau groupe, groupe proposé pour un signalement | Œil du bloc Guichet |
| 6.1b Consultation d'objets vecteur | 🟡 | `guichetObjects` : choix parmi des objets superposés, carte cadrée sur chaque objet choisi (zoom arrière et avant), retour à la vue du toucher avec la liste, objet consulté mis en évidence sur la carte, signalements (brouillon ou du groupe) proposés dans la liste avec les objets, retour à la liste depuis un signalement, liste fermée après la suppression du brouillon choisi | Plus de bandeau en bas de l'écran : la fiche s'ouvre quand on touche un objet, et une liste propose les objets superposés, avec les signalements au même endroit (titre « Choisir un objet ou un signalement », tag « Signalement »). Reste à la main : apparence de la mise en évidence (contour d'une surface, anneau autour d'un point) |
| 6.2b à 6.2f Modifier, annuler, champs dépendants | ✋ | | Édition d'objets sur la carte (automatisable plus tard en simulant les WFS) |
| Contribution directe, envoi de plus de 40 modifications | ✅ | `directContribution` : brouillon de 45 modifications envoyé en deux transactions (40 + 5) | L'API n'accepte que 40 actions par transaction. Vérifier une fois sur la qualif que 40 actions passent |
| Contribution directe, modification envoyée après un redémarrage | ✅ | `directContribution` : objet touché sur la carte, nom modifié, appli rechargée puis envoi avec le nouveau nom ; brouillon enregistré sans la liste des champs modifiés (mobile-core 1.0.7 et avant) | Bug corrigé dans mobile-core 1.0.8 : la modification partait sans les champs modifiés |
| Contribution directe, conflits à l'envoi | ✅ | `directContribution` : seule la transaction en conflit reste dans le brouillon, « Forcer » puis nouvel envoi avec l'empreinte du serveur ; conflits de deux transactions dans une seule fenêtre | Conflit réel provoqué depuis le site web : sur la qualif |

## 7. BDUni et hors ligne

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 4.2b, 4.2c, 4.2d, 4.2g Cartes hors ligne | ✋ | | Téléchargement de tuiles, redémarrage du téléphone |
| 4.2e Hors-ligne (suivi) | ✅ | `settings` : tailles dans Maintenance | « Espace disponible » vaut « - » dans un navigateur |
| 6.2d Ne pas afficher les objets détruits | ✋ | | Synchronisation avec le site web |
| 7.1a à 7.1d Signalements GPS | ✋ | | GNSS réel, QGIS |
| 7.2a à 7.2c Guichet BDUni | ✋ | | Guichet BDUni réel |

## 8. Réinitialisation

| Cas | Statut | Tests | Reste à faire / écarts |
| --- | :-: | --- | --- |
| 7.1 Réinitialiser l'application | ➖ | | Pas d'action de réinitialisation : les données s'effacent depuis les réglages du téléphone. Le premier lancement est couvert par `startup` |

## Bugs trouvés en écrivant les tests

Aucun test ne vérifie le comportement fautif : quand un bug sera corrigé, ajouter le test qui le couvre.

Déjà corrigés, avec leurs tests : attributs de type texte absents du formulaire, titres et contraintes des thèmes liés à une table ignorés, envoi impossible sans thème, format des nombres vérifié seulement sur les attributs obligatoires, fonds de carte choisis perdus au redémarrage, liste « Signalements du groupe » pas mise à jour après une réponse.

1. **L'ordre des fonds de carte n'est pas gardé** (`src/features/map/hooks/useLayers.ts:329-344`) : seuls les fonds du groupe changent d'ordre, et ils restent dessinés au-dessus des fonds IGN.
2. **Alerte de perte de réseau** (`src/app/providers/OfflineProvider.tsx`, vers la ligne 250) : elle s'affiche sans le délai de 3 secondes prévu, et propose d'activer le mode hors ligne même quand il est déjà actif.
3. **« Activer le mode hors ligne » ne fait rien sans données hors ligne** (`OfflineProvider.tsx`, vers la ligne 1120) : l'erreur part dans la console et l'alerte reste ouverte. Relevé en lisant le code, pas vérifié dans l'appli.
4. **Nom de groupe vide** : « dans le groupe "" » pour un utilisateur sans groupe (`src/features/report/pages/NewReportChoice/NewReportPage.tsx:60`).
5. **Accessibilité** : plusieurs champs n'ont pas de libellé lié (réponse et nouveau statut d'un signalement, date des filtres, interrupteurs et liste des Paramètres), les boutons de suppression des filtres s'appellent « Remove », et les statuts des filtres ne disent pas s'ils sont sélectionnés. Les tests contournent ces manques ; les corriger rendrait les tests et l'appli plus simples à utiliser.

## Questions pour la MOA

- Filtres : seuls 4 statuts sont proposés (Prise en compte, Reçu, En cours, Rejeté). Faut-il aussi les statuts « en attente » et « en demande de qualification » du cahier ? Le libellé « Prise en compte » diffère du statut « Pris en compte ».
- Réponse : l'appli propose 9 statuts, le cahier en attend 6.
- Clonage : le cahier place le clone au centre de la carte, l'appli garde la position d'origine.
