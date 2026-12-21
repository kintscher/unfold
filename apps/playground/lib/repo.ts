/**
 * The public repository, linked from the top bar, the hosted-demo note and the Demo-mode fallback answer.
 * A fork can point it elsewhere with NEXT_PUBLIC_REPO_URL, or set it to an empty string to hide the links.
 */
export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? 'https://github.com/kintscher/unfold';
