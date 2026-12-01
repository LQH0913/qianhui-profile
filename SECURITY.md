# Security

This is a static site hosted by GitHub Pages. It does not run an application
server, database, login system, admin panel, or server-side input handler.

## Active controls

- GitHub Pages serves the site through HTTPS and redirects HTTP requests to
  HTTPS.
- `index.html` applies a restrictive Content Security Policy, limits base URLs
  and forms, disables objects and frames, and restricts outbound connections.
- External JavaScript is self-hosted. GSAP is pinned to 3.15.1, React and React
  DOM to 19.3.1, and OGL to 1.0.11.
- GitHub Actions dependencies are pinned to explicit versions and monitored
  weekly by Dependabot.
- The repository history is the recoverable source of truth for the site.
  Release tags provide durable restore points.

## GitHub Pages limitations

GitHub Pages does not expose a configurable firewall, request-rate limiter,
custom response headers, or a public error page that reveals server internals.
GitHub manages the platform and provides its own DDoS protections. A custom
proxy such as Cloudflare is required for configurable WAF rules, rate limiting,
or protections against high-frequency crawler traffic.

## Handling changes

1. Update vendored libraries from their official npm releases.
2. Run the site locally and verify script loading, the carousel, animations,
   media playback, and the browser console.
3. Commit and tag the deployed version, then verify the public HTTPS URL.
4. Review Dependabot pull requests weekly.
