// Page templates for the video log, rendered to static HTML at build time.
// Links are relative (`root` is the path back to the site root), so the site
// works from any sub-path and from a local preview server.

import type {FC, ReactNode} from 'react';
import {TAGS, type Tag} from '../lib/tags';
import {SITE} from './config';

export type EntryFormat = {name: string; width: number; height: number; src: string; poster: string};

/** Everything a page needs to know about one video. */
export type Entry = {
  name: string;
  slug: string;
  title: string;
  date: string;
  durationSeconds: number;
  summaryHtml: string;
  summaryText: string;
  tags: Tag[];
  thumb: string;
  formats: EntryFormat[];
};

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});

const formatDuration = (seconds: number) => {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/* ------------------------------------------------------------------- Layout */

type LayoutProps = {
  root: string;
  title: string;
  description: string;
  /** Absolute URLs for share previews. */
  share?: {url: string; image?: string; type?: 'website' | 'video.other'};
  search?: boolean;
  children: ReactNode;
};

export const Layout: FC<LayoutProps> = ({root, title, description, share, search, children}) => {
  const fullTitle = title === SITE.title ? title : `${title} · ${SITE.title}`;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{fullTitle}</title>
        <meta name="description" content={description} />
        <link rel="stylesheet" href={`${root}theme.css`} />
        <link rel="alternate" type="application/atom+xml" title={SITE.title} href={`${root}feed.xml`} />
        {share && (
          <>
            <meta property="og:site_name" content={SITE.title} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:type" content={share.type ?? 'website'} />
            <meta property="og:url" content={share.url} />
            {share.image && <meta property="og:image" content={share.image} />}
            <meta name="twitter:card" content={share.image ? 'summary_large_image' : 'summary'} />
          </>
        )}
        <script src={`${root}site.js`} defer />
      </head>
      <body>
        <header className="site-header">
          <a className="site-title" href={`${root}index.html`}>
            {SITE.title}
          </a>
          <nav>
            <a href={`${root}index.html`}>Videos</a>
            <a href={`${root}tags/index.html`}>Tags</a>
            <a href={`${root}feed.xml`}>Feed</a>
          </nav>
        </header>
        {search && (
          <div className="search">
            <input id="search" type="search" placeholder="Search titles, descriptions and tags" aria-label="Search videos" />
          </div>
        )}
        <main>{children}</main>
        <footer className="site-footer">
          Made with code by {SITE.author}. Videos licensed{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          {SITE.repoUrl && (
            <>
              {' '}
              · <a href={SITE.repoUrl}>Source</a>
            </>
          )}
          .
        </footer>
      </body>
    </html>
  );
};

/* -------------------------------------------------------------------- Parts */

const TagList: FC<{tags: Tag[]; root: string}> = ({tags, root}) => (
  <ul className="tags">
    {tags.map((t) => (
      <li key={t}>
        <a href={`${root}tags/${t}/index.html`}>#{t}</a>
      </li>
    ))}
  </ul>
);

const Meta: FC<{e: Entry}> = ({e}) => (
  <p className="meta">
    <time dateTime={e.date}>{formatDate(e.date)}</time> · {formatDuration(e.durationSeconds)}
  </p>
);

const EntryCard: FC<{e: Entry; root: string}> = ({e, root}) => {
  const href = `${root}videos/${e.slug}/index.html`;
  const searchText = [e.title, e.summaryText, ...e.tags, ...e.tags.map((t) => TAGS[t].label)].join(' ').toLowerCase();
  return (
    <article className="entry" data-search={searchText}>
      <a className="entry-thumb" href={href}>
        <img src={`${root}${e.thumb}`} width={480} height={270} alt="" loading="lazy" />
        <span className="duration">{formatDuration(e.durationSeconds)}</span>
      </a>
      <div className="entry-body">
        <h2>
          <a href={href}>{e.title}</a>
        </h2>
        <Meta e={e} />
        <div className="summary" dangerouslySetInnerHTML={{__html: e.summaryHtml}} />
        <TagList tags={e.tags} root={root} />
      </div>
    </article>
  );
};

/* -------------------------------------------------------------------- Pages */

export const HomePage: FC<{entries: Entry[]}> = ({entries}) => (
  <Layout root="" title={SITE.title} description={SITE.description} share={{url: SITE.baseUrl}} search>
    <p className="intro">{SITE.description}</p>
    <div className="entries">
      {entries.map((e) => (
        <EntryCard key={e.name} e={e} root="" />
      ))}
    </div>
    <p className="no-results" hidden>
      No videos match.
    </p>
  </Layout>
);

export const VideoPage: FC<{e: Entry}> = ({e}) => {
  const root = '../../';
  const first = e.formats[0];
  return (
    <Layout
      root={root}
      title={e.title}
      description={e.summaryText}
      share={{url: `${SITE.baseUrl}videos/${e.slug}/index.html`, image: `${SITE.baseUrl}${e.thumb}`, type: 'video.other'}}
    >
      <article className="video-page">
        {first ? (
          <figure className="player">
            <video
              controls
              playsInline
              preload="none"
              poster={`${root}${first.poster}`}
              width={first.width}
              height={first.height}
              data-format={first.name}
            >
              <source src={`${root}${first.src}`} type="video/mp4" />
            </video>
            {e.formats.length > 1 && (
              <div className="formats" role="group" aria-label="Format">
                {e.formats.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    data-src={`${root}${f.src}`}
                    data-poster={`${root}${f.poster}`}
                    data-width={f.width}
                    data-height={f.height}
                    aria-pressed={f === first}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
          </figure>
        ) : (
          <p className="missing">This video hasn't been rendered for the site yet.</p>
        )}
        <h1>{e.title}</h1>
        <Meta e={e} />
        <div className="summary" dangerouslySetInnerHTML={{__html: e.summaryHtml}} />
        <TagList tags={e.tags} root={root} />
        <p className="downloads">
          Download:{' '}
          {e.formats.map((f, i) => (
            <span key={f.name}>
              {i > 0 && ' · '}
              <a href={`${root}${f.src}`} download>
                {f.name} ({f.width}×{f.height})
              </a>
            </span>
          ))}
        </p>
      </article>
    </Layout>
  );
};

export const TagPage: FC<{tag: Tag; entries: Entry[]}> = ({tag, entries}) => {
  const root = '../../';
  const info = TAGS[tag];
  return (
    <Layout root={root} title={`#${tag}`} description={info.description} share={{url: `${SITE.baseUrl}tags/${tag}/index.html`}}>
      <h1>#{tag}</h1>
      <p className="intro">{info.description}</p>
      <div className="entries">
        {entries.map((e) => (
          <EntryCard key={e.name} e={e} root={root} />
        ))}
      </div>
    </Layout>
  );
};

export const TagsIndexPage: FC<{counts: {tag: Tag; count: number}[]}> = ({counts}) => {
  const root = '../';
  return (
    <Layout root={root} title="Tags" description={`All tags used on ${SITE.title}.`} share={{url: `${SITE.baseUrl}tags/index.html`}}>
      <h1>Tags</h1>
      <ul className="tag-index">
        {counts.map(({tag, count}) => (
          <li key={tag}>
            <a href={`${root}tags/${tag}/index.html`}>#{tag}</a> <span className="count">{count}</span>
            <p>{TAGS[tag].description}</p>
          </li>
        ))}
      </ul>
    </Layout>
  );
};
