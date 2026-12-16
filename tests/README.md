# PENSEZ A TESTER !

## Tests unitaires

Les tests unitaires vérifient des fonctions seules : une entrée, une sortie attendue, sans écran, sans réseau et sans téléphone. Ils utilisent [Vitest](https://vitest.dev) et tournent en quelques millisecondes.

```bash
npm test             # lance tous les tests une fois (c'est ce que fait la CI)
npm run test:watch   # relance les tests à chaque sauvegarde
```

La CI (`.github/workflows/ci.yml`) lance à chaque push le lint, le typecheck, les tests unitaires et le build, et en parallèle les tests Playwright.

Avant chaque commit, un hook git lance déjà le lint, le typecheck et les tests unitaires, en quelques secondes : voir « Vérifications avant chaque commit » dans le `README.md` à la racine.

La page **Summary** du run liste chaque test avec son résultat et sa durée, et affiche l'erreur des tests en échec. Pour les tests Playwright, elle donne aussi le résultat de chaque cas du cahier de recette et un lien vers le rapport complet. Ce résumé est écrit par les reporters de `tests/reporters/`.

### Où les mettre

Dans `tests/unit/`, un dossier par domaine, un fichier `*.test.ts` par fichier testé :

```
tests/unit/
├── community/   # src/domain/community, src/features/community/utils
├── infra/       # fonctions pures de src/infra
├── map/         # src/features/map/utils et mappers : mesures, regroupements, couches, croquis
├── report/      # src/domain/report, src/features/report/utils : objets, croquis envoyé, tracé GNSS
├── search/      # src/features/search/utils
├── shared/      # src/shared/utils
└── user/        # src/domain/user
```

Les imports passent par l'alias `@/`, comme dans l'appli. Les géométries OpenLayers (`ol/geom`, `ol/sphere`, `ol/proj`…) s'utilisent normalement dans les tests. En revanche, une vraie carte (`ol/Map`) a besoin d'un navigateur : une fonction qui la reçoit se teste avec un petit objet qui n'a que les méthodes appelées, ou dans un parcours Playwright.

### Quoi tester

En priorité la logique pure de `src/domain/` et des dossiers `utils/` : conversions de données de l'API, validations de formulaire, calculs. Les écrans et les parcours complets sont couverts par les tests Playwright ci-dessous.

### La règle : un bug corrigé = un test

Quand un bug est remonté :

1. écrire un test qui reproduit le bug : il échoue ;
2. corriger le code : le test passe ;
3. si le bug revient un jour, la CI le signale.

### Exemple

```ts
import { describe, expect, it } from 'vitest';

import { toNumber } from '@/shared/utils/coercion';

describe('toNumber', () => {
  it('reads numeric strings', () => {
    expect(toNumber('12.5')).toBe(12.5);
  });
});
```

## Tests Playwright (parcours utilisateur)

Les tests Playwright ouvrent l'appli dans Chromium, en taille téléphone, et cliquent comme un utilisateur : un test = un parcours du cahier de recette. Ils suivent le modèle de Cartes IGN.

```bash
npm run test:e2e                         # build de test + tous les parcours (c'est ce que fait la CI)
npx playwright test tests/e2e/report.spec.ts   # un seul fichier
npx playwright test --ui                 # mode interactif : on voit chaque étape
npx playwright show-report               # rapport du dernier lancement
```

La première fois, installer le navigateur : `npx playwright install chromium`.

### Comment ça marche

- **Build de test.** `npm run build:e2e` construit l'appli dans `dist-e2e/` avec `.env.e2e`. Les adresses des serveurs y finissent en `.test` : aucun vrai serveur ne peut répondre. `.env.e2e` redéfinit toutes les variables du `.env` : le `.env` local ne change pas le build de test, identique à celui de la CI. Une variable ajoutée au `.env` doit donc l'être aussi dans `.env.e2e`.
- **Pas de SSO.** `signIn()` écrit une session valide dans le `localStorage`, comme le ferait une vraie connexion (Capacitor Preferences y range ses valeurs avec le préfixe `CapacitorStorage.`). L'appli la restaure au démarrage. `signIn(page, { accessTokenExpired: true })` simule un téléphone resté inutilisé : l'appli doit renouveler son jeton auprès du SSO (`SSO_URL/token`).
- **Faux serveurs.** `mockServers()` répond aux appels de l'API collaborative avec les données de `support/testData.ts`. Tout autre appel reçoit une erreur 404. Un test peut ajouter ses propres réponses avec `page.route(...)` :
  - pour une adresse à laquelle `mockServers()` ne répond pas, avant ou après `openHome()` ;
  - pour remplacer une réponse de `mockServers()` (une erreur 503 par exemple), après `mockServers()` : la dernière route déclarée l'emporte (voir `serverOutage.spec.ts`).
- **Pas de réseau.** `route.abort('internetdisconnected')` simule un téléphone sans réseau sur une requête. `page.context().setOffline(true)` coupe tout le réseau. Le code de l'appli (`dist-e2e/assets/`) est alors lu sur le disque par `mockServers()`, comme sur un téléphone où l'appli est installée. Sans ça, un morceau de code chargé tard, comme la géolocalisation de Capacitor sur la machine plus lente de la CI, ne se chargerait pas, et l'appli se rechargerait sans réseau.
- **Données déjà sur le téléphone.** `storeReports()` range des brouillons dans le `localStorage` avant le démarrage, comme s'ils avaient été enregistrés plus tôt.
- **Temps simulé.** `page.clock.install()` puis `page.clock.fastForward('02:00:00')` font passer deux heures en un instant, par exemple pour faire expirer la session.
- **Position GPS simulée.** Le téléphone est à l'IGN, à Saint-Mandé (`playwright.config.ts`).
- **Faux Matomo.** `.env.e2e` fait pointer Matomo vers `https://matomo.test/` : le vrai `matomo.js` ne se charge jamais, donc les commandes de suivi restent dans `window._paq`, où les tests les lisent.

```
tests/e2e/
├── support/
│   ├── app.ts             # openHome, signIn, mockServers, storeReports, readStoredReports, storeDisplayMode
│   └── testData.ts        # utilisateur, guichet, thème Voirie, brouillons et réponses de l'API
├── startup.spec.ts        # bienvenue, connexion, choix du groupe
├── account.spec.ts        # déconnexion, persistance de la session, perte de réseau, Mon compte
├── session.spec.ts        # renouvellement du jeton, session refusée ou expirée
├── serverOutage.spec.ts   # bandeau de panne de l'Espace collaboratif
├── settings.spec.ts       # modes d'affichage des menus, boutons de la carte, maintenance
├── layers.spec.ts         # panneau des couches, fonds de carte, WMS externe, changement de guichet
├── directContribution.spec.ts # contribution directe : envoi en plusieurs transactions, conflits, modification après redémarrage
├── guichetObjects.spec.ts # objets du guichet superposés : choix dans la liste, cadrage de la carte, retour à la liste, mise en évidence, signalements dans la liste
├── report.spec.ts         # création, brouillon et envoi d'un signalement, envoi sans réseau
├── reportCreation.spec.ts # annuler, déplacer, appui long, attributs, thème lié à une table, changer de groupe
├── myReports.spec.ts      # Mes signalements : modifier, supprimer, envoyer, vider la liste
├── groupReports.spec.ts   # Signalements du groupe : consulter, cloner, répondre, filtrer
├── search.spec.ts         # recherche d'adresse et par coordonnées
├── parcelSearch.spec.ts   # recherche de parcelle
└── matomo.spec.ts         # mesure d'audience au démarrage, refus du suivi dans À propos
```

### Cahier de recette

`tests/CAHIER_DE_RECETTE.md` indique, cas par cas, ce que les tests couvrent, ce qui reste à faire à la main et les bugs trouvés.

Chaque test indique le cas qu'il vérifie avec `testBookCase()`, en reprenant le nom du cas dans le cahier :

```ts
test('saves a draft report on the phone', testBookCase('5.1a Créer (simple)'), async ({ page }) => {
```

La page **Summary** du run en tire un tableau « Résultat par cas » (✅, ❌ ou ⚠️ pour chaque cas), et le rapport HTML affiche le cas sur la page de chaque test. Un test qui ne correspond à aucun cas du cahier n'en a pas : le résumé les compte à part.

### Écrire un parcours

- Trouver les éléments comme un utilisateur : `getByRole('button', { name: 'Envoyer' })`, `getByText(...)`, `getByRole('textbox', { name: 'Commentaire' })`. Les classes CSS sont générées par les CSS modules : ne pas les utiliser.
- Laisser Playwright attendre : `await expect(...).toBeVisible()` réessaie tout seul pendant 5 secondes. Jamais de `waitForTimeout`.
- La carte est un canvas : Playwright ne voit pas ce qui est dessiné dessus. Vérifier plutôt ce qui change autour (panneau, formulaire, message, requête envoyée).
- Pour trouver le nom d'un élément, lancer `npx playwright test --ui` et pointer l'élément : Playwright propose le sélecteur.

### Quand un test échoue en CI

Ouvrir le run dans l'onglet **Actions** de GitHub. La page **Summary** donne le test en échec, son erreur et le cas du cahier concerné : c'est souvent suffisant pour comprendre.

Sinon, le lien **Télécharger le rapport**, en bas de la page Summary, donne le rapport HTML. Pour chaque test en échec, il contient :

- une capture d'écran de la page au moment de l'échec ;
- la trace du premier essai : chaque action, la page avant et après, la console et le réseau.

Pour l'ouvrir, dézipper puis lancer `npx playwright show-report <dossier>`. Sans Node, `index.html` s'ouvre directement et montre les erreurs et les captures, et une trace s'ouvre en déposant son fichier (`data/<nom>.zip`) sur https://trace.playwright.dev.

En local, le même rapport est dans `playwright-report/` après `npm run test:e2e` : `npx playwright show-report` l'ouvre.

Un test marqué ⚠️ **instable** a échoué puis réussi au second essai : la CI passe, mais le test ou l'écran a un problème de timing à corriger.

### Exemple

```ts
import { expect, test } from '@playwright/test';

import { openHome } from './support/app';

test('opens the layers panel', async ({ page }) => {
  await openHome(page);

  await page.getByRole('button', { name: 'Couches' }).click();

  await expect(page.getByRole('heading', { name: 'Mes couches' })).toBeVisible();
});
```
