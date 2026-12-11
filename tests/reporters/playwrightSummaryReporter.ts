import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

import { writeGithubSummary, type SummaryStatus, type SummaryTest } from './githubSummary';

// Must match TEST_BOOK_ANNOTATION in tests/e2e/support/testBook.ts.
const TEST_BOOK_ANNOTATION = 'Cahier de recette';

// Playwright calls "expected" a test that passed and "unexpected" a test that failed.
const STATUSES: Record<ReturnType<TestCase['outcome']>, SummaryStatus> = {
  expected: 'passed',
  unexpected: 'failed',
  flaky: 'flaky',
  skipped: 'skipped',
};

/**
 * Lists the end-to-end tests in the summary page of the GitHub Actions run.
 */
export default class PlaywrightSummaryReporter implements Reporter {
  private testFiles: Suite[] = [];

  onBegin(_config: FullConfig, rootSuite: Suite): void {
    // The root suite holds one suite per project (here only chromium), which holds one suite per test file.
    this.testFiles = rootSuite.suites.flatMap((projectSuite) => projectSuite.suites);
  }

  onEnd(result: FullResult): void {
    writeGithubSummary({
      title: 'Tests de bout en bout (Playwright)',
      duration: result.duration,
      files: this.testFiles.map((testFile) => ({
        name: testFile.title,
        tests: testFile.allTests().map(toSummaryTest),
      })),
      failureHelp: 'Capture d’écran et trace de chaque test en échec : voir **Rapport Playwright** en bas de cette page.',
    });
  }
}

function toSummaryTest(test: TestCase): SummaryTest {
  const lastAttempt = test.results.at(-1);
  return {
    // titlePath() starts with the root, the project and the file: keep the describe blocks and the test name.
    title: test.titlePath().slice(3).join(' › '),
    status: STATUSES[test.outcome()],
    duration: lastAttempt?.duration ?? 0,
    error: lastAttempt?.error?.message,
    testBookCases: test.annotations
      .filter((annotation) => annotation.type === TEST_BOOK_ANNOTATION)
      .map((annotation) => annotation.description ?? ''),
  };
}
