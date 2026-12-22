/**
 * @fileoverview Where an old /register link goes now (used by
 * RegisterRedirect; its file header has the why). Kept in its own file so the
 * component file only exports a component (fast refresh).
 */

/**
 * Where an old /register link should go now.
 *
 * @param params - the /register query string.
 * @returns the path to forward to.
 */
export function registerForwardPath(params: URLSearchParams): string {
  const claim = params.get('claim');
  const token = params.get('token');
  if (claim && token) {
    return `/claim-player?${new URLSearchParams({ claim, token }).toString()}`;
  }
  const next = new URLSearchParams({ new: '1' });
  const redirect = params.get('redirect');
  // Login checks the redirect is one of ours (getSafeRedirectPath).
  if (redirect) next.set('redirect', redirect);
  return `/login?${next.toString()}`;
}
