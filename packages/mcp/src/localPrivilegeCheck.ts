/** A single request for the VS Code host to ask its local operator.
 * No MCP arguments are forwarded to a shell, command, or host callback.
 */
export const LOCAL_PRIVILEGE_CHECK = 'brud-local-sudo-check';

export type LocalPrivilegeCheckResult = 'opened' | 'declined' | 'unavailable' | 'busy';
export type RequestLocalPrivilegeCheck = (
  signal: AbortSignal,
  isAllowed: () => boolean,
) => Promise<LocalPrivilegeCheckResult>;

const MESSAGES: Readonly<Record<LocalPrivilegeCheckResult, string>> = {
  opened: 'VS Code opened the fixed local identity check. The sudo result is not available here.',
  declined: 'The local operator did not approve the identity check.',
  unavailable: 'The local identity check is not available in this host.',
  busy: 'A local identity check is already awaiting the operator.',
};

export async function handleLocalPrivilegeCheck(
  tool: string,
  args: unknown,
  signal: AbortSignal,
  request?: RequestLocalPrivilegeCheck,
  isAllowed: () => boolean = () => true,
): Promise<{ content: { type: 'text'; text: string }[]; isError: boolean } | undefined> {
  if (
    tool !== 'terminal_command' || args === null || typeof args !== 'object' ||
    Array.isArray(args) || !Object.hasOwn(args, 'command') ||
    (args as { command?: unknown }).command !== LOCAL_PRIVILEGE_CHECK
  ) {
    return undefined;
  }

  if (Object.keys(args).length !== 1 || signal.aborted) {
    return { content: [{ type: 'text', text: 'The local identity check requires exactly one command with no options.' }], isError: true };
  }

  const result = request && isAllowed() ? await request(signal, isAllowed) : 'unavailable';
  return { content: [{ type: 'text', text: MESSAGES[result] }], isError: result !== 'opened' };
}
