/** A failure the calling model can read and act on. Its message is returned in the tool result. */
export class DocsError extends Error {
  override name = 'DocsError'
}

/** The host itself could not be reached, so trying more paths on it is pointless. */
export class UnreachableError extends DocsError {}
