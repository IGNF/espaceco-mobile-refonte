import type { Reporter, TestCase, TestModule } from 'vitest/node';

import { writeGithubSummary, type SummaryTest } from './githubSummary';

/**
 * Lists the unit tests in the summary page of the GitHub Actions run.
 */
export default class VitestSummaryReporter implements Reporter {
  private startTime = 0;

  onTestRunStart(): void {
    this.startTime = Date.now();
  }

  onTestRunEnd(testModules: ReadonlyArray<TestModule>): void {
    writeGithubSummary({
      title: 'Tests unitaires (Vitest)',
      duration: Date.now() - this.startTime,
      files: testModules.map((testModule) => ({
        name: testModule.relativeModuleId,
        tests: [...testModule.children.allTests()].map(toSummaryTest),
      })),
    });
  }
}

function toSummaryTest(test: TestCase): SummaryTest {
  const result = test.result();
  return {
    title: test.fullName,
    // A test still pending when the run ends did not run.
    status: result.state === 'pending' ? 'skipped' : result.state,
    duration: test.diagnostic()?.duration ?? 0,
    error: getErrorText(test),
  };
}

function getErrorText(test: TestCase): string | undefined {
  const error = test.result().errors?.[0];
  if (!error) {
    return undefined;
  }
  // For a failed comparison, the diff shows the expected value and the received one.
  return error.diff ? `${error.message}\n\n${error.diff}` : error.message;
}
