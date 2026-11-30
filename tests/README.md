# PENSEZ A TESTER !

## Tests unitaires

Les tests unitaires vérifient des fonctions seules : une entrée, une sortie attendue, sans écran, sans réseau et sans téléphone. Ils utilisent [Vitest](https://vitest.dev) et tournent en quelques millisecondes.

```bash
npm test             # lance tous les tests une fois (c'est ce que fait la CI)
npm run test:watch   # relance les tests à chaque sauvegarde
```

La CI (`.github/workflows/ci.yml`) lance le lint, le typecheck, les tests et le build à chaque push.

### Où les mettre

Dans `tests/unit/`, un dossier par domaine, un fichier `*.test.ts` par fichier testé :

```
tests/unit/
├── community/   # src/domain/community
├── report/      # src/domain/report
├── search/      # src/features/search/utils
└── shared/      # src/shared/utils
```

Les imports passent par l'alias `@/`, comme dans l'appli.

### Quoi tester

En priorité la logique pure de `src/domain/` et des dossiers `utils/` : conversions de données de l'API, validations de formulaire, calculs. Les composants React et les parcours complets seront couverts plus tard par des tests Playwright, sur le modèle de Cartes IGN.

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
