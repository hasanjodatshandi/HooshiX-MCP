# Local privileged diagnostic in Brud Code

This fork of the VS Code extension is based on Brud Code 0.1.6
(`45d15fd5dfeccf6af8babad863458ebf1e657950`, MIT).
The current BrudOS repository removed the VS Code application; this is
the extension line, not the standalone BrudOS CLI.

An existing MCP client can request the fixed identity probe through
`terminal_command` with exactly `{"command":"brud-local-sudo-check"}`.
This reserved request is not an alias for arbitrary terminal execution.
In local, focused, trusted Linux VS Code, the extension may ask the
operator to open a terminal for the fixed `sudo -k -u root -- /usr/bin/id -u`
probe. The operating system handles authorization in that terminal.
No credentials, local output, or claim of successful execution are
returned through MCP. No system configuration changes are performed.

The feature is off by default. Only the local machine-level user setting
`brud.localPrivilegeCheckEnabled` can enable requests. The existing
`terminal_command` tool deny-list remains effective; permission is
checked again just before opening the terminal.

No headless or remote UI support, shell argument forwarding, sudoers
changes, new MCP tool/server, installation, or publishing are included.
The cloud workspace has no sudo executable; real OS authentication must
be verified on a host that has it. Do not configure passwordless access
or run the MCP server itself with elevated privileges.
