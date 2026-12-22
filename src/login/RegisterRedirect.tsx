/**
 * @fileoverview /register, kept only so old links still work.
 *
 * The password sign-up page is retired (onboarding overhaul 2.1b, Ed
 * 2026-12-22): signing in with an emailed code creates the account, so the
 * sign-in page is also the sign-up page. Links already out in the world
 * (invite emails, bookmarks, shared QR codes) are forwarded:
 *  - an invite (`?claim=…&token=…`) → the invite page, /claim-player;
 *  - anything else → sign-in in "create account" wording (`?new=1`),
 *    keeping `?redirect` so the visitor still lands where they were going.
 *
 * A `?claim=` WITHOUT a token is not honoured: the old page let anyone with
 * that link take over the placeholder. It goes to plain sign-up instead.
 */
import React from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { registerForwardPath } from './registerForwardPath';

/** Forwards /register to where that link should go now (see the file header). */
export const RegisterRedirect: React.FC = () => {
  const [params] = useSearchParams();
  return <Navigate to={registerForwardPath(params)} replace />;
};
