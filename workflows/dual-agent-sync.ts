/**
 * Parallel coordination contract for Backend Agent and Frontend Agent
 * operating in isolated git worktrees against @vetflow/shared.
 */

export interface AgentWorkstreamResult {
  agent: 'backend' | 'frontend';
  worktreeBranch: string;
  changedFiles: string[];
  contractIssues: string[];
  testsPassed: boolean;
}

export interface DriftReport {
  hasBreakingChange: boolean;
  issues: string[];
}

export function evaluateContractDrift(
  backend: AgentWorkstreamResult,
  frontend: AgentWorkstreamResult,
): DriftReport {
  const issues = [...backend.contractIssues, ...frontend.contractIssues];

  const backendTouchedFrontend = backend.changedFiles.some((f) => f.startsWith('packages/frontend/'));
  const frontendTouchedBackend = frontend.changedFiles.some((f) => f.startsWith('packages/backend/'));

  if (backendTouchedFrontend) {
    issues.push('BOUNDARY_VIOLATION: backend-agent modified files under packages/frontend/');
  }
  if (frontendTouchedBackend) {
    issues.push('BOUNDARY_VIOLATION: frontend-agent modified files under packages/backend/');
  }

  return {
    hasBreakingChange: issues.length > 0,
    issues,
  };
}
