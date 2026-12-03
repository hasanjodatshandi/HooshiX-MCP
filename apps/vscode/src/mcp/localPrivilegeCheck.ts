import type { LocalPrivilegeCheckResult, RequestLocalPrivilegeCheck } from '@brud/mcp';

export const SUDO_EXECUTABLE = '/usr/bin/sudo';
export const SUDO_IDENTITY_ARGV = Object.freeze(['-k', '-u', 'root', '--', '/usr/bin/id', '-u']);

interface LocalPrivilegeHost {
  canRequest(): boolean;
  confirm(): Promise<boolean>;
  openIdentityTerminal(): void;
}

/** One host-wide approval at a time; the MCP client cannot approve or supply parameters. */
export function createLocalPrivilegeCheck(host: LocalPrivilegeHost): RequestLocalPrivilegeCheck {
  let awaitingApproval = false;

  return async (signal: AbortSignal, isAllowed: () => boolean): Promise<LocalPrivilegeCheckResult> => {
    if (signal.aborted || !isAllowed() || !host.canRequest()) return 'unavailable';
    if (awaitingApproval) return 'busy';
    awaitingApproval = true;
    try {
      if (!(await host.confirm()) || signal.aborted) return 'declined';
      if (!isAllowed() || !host.canRequest()) return 'unavailable';
      host.openIdentityTerminal();
      return 'opened';
    } finally {
      awaitingApproval = false;
    }
  };
}
