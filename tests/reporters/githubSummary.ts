import { appendFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';

export type SummaryStatus = 'passed' | 'failed' | 'flaky' | 'skipped';

export interface SummaryTest {
  title: string;
  status: SummaryStatus;
  // In milliseconds.
  duration: number;
  // Message of the error, for a failed test.
  error?: string;
  // Cases of the test book (cahier de recette) checked by the test.
  testBookCases?: string[];
}

export interface SummaryFile {
  name: string;
  tests: SummaryTest[];
}

export interface TestSummary {
  title: string;
  // In milliseconds.
  duration: number;
  files: SummaryFile[];
  // Shown under the failed tests, to say where to find more details.
  failureHelp?: string;
}

const ICONS: Record<SummaryStatus, string> = {
  passed: '✅',
  failed: '❌',
  flaky: '⚠️',
  skipped: '⏭️',
};

/**
 * Adds the result of the tests to the summary page of the GitHub Actions run.
 * GitHub sets GITHUB_STEP_SUMMARY to a markdown file that it shows on that page.
 */
export function writeGithubSummary(summary: TestSummary): void {
  const allTests = summary.files.flatMap((file) => file.tests);
  const failedTests = allTests.filter((test) => test.status === 'failed');
  const flakyTests = allTests.filter((test) => test.status === 'flaky');
  const skippedTests = allTests.filter((test) => test.status === 'skipped');
  const passedTests = allTests.filter((test) => test.status === 'passed');

  const lines = [
    `## ${summary.title}`,
    '',
    '| ✅ Réussis | ❌ En échec | ⚠️ Instables | ⏭️ Ignorés | Durée |',
    '| :-: | :-: | :-: | :-: | :-: |',
    `| ${passedTests.length} | ${failedTests.length} | ${flakyTests.length} | ${skippedTests.length} | ${formatDuration(summary.duration)} |`,
    '',
  ];

  if (flakyTests.length > 0) {
    lines.push('> ⚠️ Un test instable a échoué une première fois, puis réussi au nouvel essai : à surveiller.', '');
  }

  if (failedTests.length > 0) {
    lines.push('### Tests en échec', '');
    for (const file of summary.files) {
      for (const test of file.tests.filter((fileTest) => fileTest.status === 'failed')) {
        lines.push(`**${file.name}** › ${test.title}`, '', '```text', stripVTControlCharacters(test.error ?? ''), '```', '');
      }
    }
    if (summary.failureHelp) {
      lines.push(summary.failureHelp, '');
    }
  }

  lines.push(...getTestBookLines(allTests));

  lines.push('### Détail par fichier', '');
  for (const file of summary.files) {
    lines.push(
      '<details>',
      `<summary>${ICONS[getOverallStatus(file.tests)]} ${file.name} : ${file.tests.length} tests</summary>`,
      '',
      '| | Test | Durée |',
      '| :-: | --- | --: |',
    );
    for (const test of file.tests) {
      lines.push(`| ${ICONS[test.status]} | ${test.title} | ${formatDuration(test.duration)} |`);
    }
    lines.push('', '</details>', '');
  }

  appendFileSync(process.env.GITHUB_STEP_SUMMARY!, lines.join('\n'));
}

/**
 * Lists the cases of the test book (cahier de recette), each with the result of the tests linked to it.
 * Returns no line when no test is linked to a case.
 */
function getTestBookLines(allTests: SummaryTest[]): string[] {
  const testsByCase = new Map<string, SummaryTest[]>();
  for (const test of allTests) {
    for (const caseName of test.testBookCases ?? []) {
      testsByCase.set(caseName, [...(testsByCase.get(caseName) ?? []), test]);
    }
  }
  if (testsByCase.size === 0) {
    return [];
  }

  // Sorted like the test book: "5.10" after "5.9", and the cases without number last.
  const cases = [...testsByCase.entries()].sort(([left], [right]) => left.localeCompare(right, 'fr', { numeric: true }));
  const failedCaseNames = cases
    .filter(([, caseTests]) => getOverallStatus(caseTests) === 'failed')
    .map(([caseName]) => caseName);
  const linkedTests = allTests.filter((test) => (test.testBookCases ?? []).length > 0);
  const unlinkedTestCount = allTests.length - linkedTests.length;

  const lines = [
    '### Cahier de recette',
    '',
    `${cases.length} cas du cahier vérifiés par ${linkedTests.length} tests. ${unlinkedTestCount} tests ne sont rattachés à aucun cas.`,
    '',
  ];
  if (failedCaseNames.length > 0) {
    lines.push(`**Cas en échec** : ${failedCaseNames.join(', ')}.`, '');
  }

  lines.push(
    // Opened when a case failed, so it is seen at once.
    failedCaseNames.length > 0 ? '<details open>' : '<details>',
    '<summary>Résultat par cas</summary>',
    '',
    '| | Cas | Tests |',
    '| :-: | --- | :-: |',
  );
  for (const [caseName, caseTests] of cases) {
    lines.push(`| ${ICONS[getOverallStatus(caseTests)]} | ${caseName} | ${caseTests.length} |`);
  }
  lines.push('', '</details>', '');

  return lines;
}

/**
 * The result of a group of tests: failed if one failed, then flaky if one was flaky, then skipped if all were skipped.
 */
function getOverallStatus(tests: SummaryTest[]): SummaryStatus {
  if (tests.some((test) => test.status === 'failed')) {
    return 'failed';
  }
  if (tests.some((test) => test.status === 'flaky')) {
    return 'flaky';
  }
  if (tests.every((test) => test.status === 'skipped')) {
    return 'skipped';
  }
  return 'passed';
}

function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${Math.round(milliseconds)} ms`;
  }
  return `${(milliseconds / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;
}
