// Cloudflare Pages -> GitHub Pages redirect.
//
// GitHub Pages (https://shard-jailbreak.github.io) is the canonical host for
// the SHARD project page. This project, shard-site.pages.dev, only exists
// because Cloudflare could password-gate the site before the paper was public;
// that gate is gone, so everything here forwards to the canonical host.
//
// Pages Functions middleware runs on EVERY request before any static asset is
// served, which is why the redirect reaches static/media/ too — a _redirects
// file or a client-side redirect would leave the videos fetchable by direct
// URL. The site's files are still deployed alongside this, so reverting to
// serving from Cloudflare is just a matter of deleting this file.
//
// 302, not 301: browsers cache a 301 indefinitely, which would burn
// shard-site.pages.dev as a staging URL for anyone who ever loaded it. Switch
// the status below to 301 once GitHub Pages is settled as the permanent home
// and you want search engines to consolidate on it.

const CANONICAL_ORIGIN = 'https://shard-jailbreak.github.io';

export const onRequest = ({ request }) => {
  const url = new URL(request.url);
  return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 302);
};
