import { diffLines } from 'diff';

export interface DiffLineEntry {
  type: 'unchanged' | 'added' | 'removed';
  text: string;
  solutionLineNumber: number | null;
}

/**
 * Computes line-by-line diff between learner code and solution code for Hint Level 3 (D-03, FX-08).
 */
export function computeSolutionDiff(learnerCode: string, solutionCode: string): DiffLineEntry[] {
  const normalizedLearner = learnerCode.replace(/\r\n/g, '\n');
  const normalizedSolution = solutionCode.replace(/\r\n/g, '\n');

  const changes = diffLines(normalizedLearner, normalizedSolution);
  const entries: DiffLineEntry[] = [];
  let solutionLine = 1;

  for (const change of changes) {
    const rawLines = change.value.split('\n');
    // Remove trailing empty element produced by final newline.
    if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
      rawLines.pop();
    }

    for (const line of rawLines) {
      if (change.added) {
        entries.push({
          type: 'added',
          text: line,
          solutionLineNumber: solutionLine,
        });
        solutionLine += 1;
      } else if (change.removed) {
        entries.push({
          type: 'removed',
          text: line,
          solutionLineNumber: null,
        });
      } else {
        entries.push({
          type: 'unchanged',
          text: line,
          solutionLineNumber: solutionLine,
        });
        solutionLine += 1;
      }
    }
  }

  return entries;
}
