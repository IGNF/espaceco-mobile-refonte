// Must match TEST_BOOK_ANNOTATION in tests/reporters/playwrightSummaryReporter.ts.
const TEST_BOOK_ANNOTATION = 'Cahier de recette';

/**
 * Links a test to the case of the test book (cahier de recette, exported from Squash TM) that it checks.
 * The summary of the GitHub Actions run and the HTML report show the result of each case.
 *
 * test('saves a draft report on the phone', testBookCase('5.1a Créer (simple)'), async ({ page }) => { ... });
 */
export function testBookCase(caseName: string) {
  return { annotation: { type: TEST_BOOK_ANNOTATION, description: caseName } };
}
