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

  lines.push('### Détail par fichier', '');
  for (const file of summary.files) {
    lines.push(
      '<details>',
      `<summary>${getFileIcon(file)} ${file.name} : ${file.tests.length} tests</summary>`,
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

function getFileIcon(file: SummaryFile): string {
  if (file.tests.some((test) => test.status === 'failed')) {
    return ICONS.failed;
  }
  if (file.tests.some((test) => test.status === 'flaky')) {
    return ICONS.flaky;
  }
  return ICONS.passed;
}

function formatDuration(milliseconds: number): string {
  if (milliseconds < 1000) {
    return `${Math.round(milliseconds)} ms`;
  }
  return `${(milliseconds / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;
}
