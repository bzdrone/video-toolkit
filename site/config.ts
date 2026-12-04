// Settings for the video log. The base URL can be overridden at build time
// (`npm run site -- --base-url https://example.com/videos/`); links between
// pages are relative, so the site also works from any sub-path.

export const SITE = {
  title: 'Video Log',
  description: 'Short videos made with code: game-style scenes, simulations and synthesized soundtracks.',
  author: 'bzdrone',
  /** Where the site is served from; used for the feed and share previews. Must end with a slash. */
  baseUrl: 'http://127.0.0.1:4173/',
  /** Link to the source repository, once it is public. Leave empty to hide source links. */
  repoUrl: '',
};
