/** Not signed in, or not allowed. The user sees the generic "no permission" message. */
export class ActionError extends Error {}

/** A message meant for the user. Either plain text, or a key of the dictionary's `errors` section. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly vars: Record<string, string | number> = {},
  ) {
    super(message);
  }
}
