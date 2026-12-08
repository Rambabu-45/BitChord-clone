import { Maximize2, Play, Users } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { Shelves, TrackShelf } from '@/components/music/ShelfView';
import { playList } from '@/components/music/play';
import { LoadError, LoadMoreError, NeedsExtension } from '@/components/music/States';
import { useHome, useLibrary, useYouTubeReady } from '@/data/music/queries';
import type { Track } from '@/data/music/types';
import { sizedArtwork } from '@/lib/artwork';
import { useParty } from '@/party/useParty';
import { usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';
import { HomeSkeleton } from '@/skeletons/PageSkeletons';
import { ShelfSkeleton } from '@/skeletons/ShelfSkeleton';

const RECENT_TITLE = 'Recently Played';
const RECENT_LIMIT = 20;
const RECENT_SOURCE = { title: RECENT_TITLE, type: 'home' as const };

/**
 * The account's listening history, newest first, one row per song
 * (YtMusicRepository.recentlyPlayed): the first 20, signed in only. The same
 * query as Library's Recently Played, so either page warms the other.
 */
function useRecentlyPlayed(): Track[] {
  const history = useLibrary('recent');
  const first = history.data?.pages[0]?.data.tracks ?? [];
  const seen = new Set<string>();
  return first.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId)).slice(0, RECENT_LIMIT);
}

function HomeSpotlight({ recent }: { recent: Track[] }) {
  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const party = useParty();
  const topRecent = recent[0];
  if (!nowPlaying && !topRecent) return null;

  const isLive = Boolean(nowPlaying);
  const title = nowPlaying?.title || topRecent!.title;
  const artist = nowPlaying?.artist || topRecent!.artists.map((a) => a.name).join(', ');
  const art = nowPlaying?.artworkUrl || topRecent?.thumbnail;

  return (
    <section
      aria-label={isLive ? 'Now Playing Spotlight' : 'Quick Resume'}
      className="mx-(--body-gutter) mt-4 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-divider bg-quinary/80 p-4 shadow-[0_12px_36px_var(--glassMaterialShadowColor)] backdrop-blur-xl"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        {art && (
          <img
            src={sizedArtwork(art, 120)}
            alt=""
            referrerPolicy="no-referrer"
            className="size-14 flex-none rounded-artwork-md object-cover shadow-md ring-1 ring-white/15"
          />
        )}
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-nav-selected px-2 py-0.5 type-caption-2 uppercase tracking-wider text-key">
            <span className="size-1.5 rounded-full bg-key" aria-hidden="true" />
            {isLive ? 'Now Playing' : 'Jump Back In'}
          </span>
          <p className="mt-1 truncate type-title-3-emphasized text-primary">{title}</p>
          {artist && <p className="truncate type-callout text-secondary">{artist}</p>}
        </div>
      </div>
      <div className="flex flex-none items-center gap-2">
        {isLive ? (
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-key-bg px-4 type-callout-emphasized text-white shadow-sm transition-opacity hover:opacity-90"
            onClick={() => useUi.getState().setFullScreen(true)}
          >
            <Maximize2 size={14} />
            <span>Open Player</span>
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-key-bg px-4 type-callout-emphasized text-white shadow-sm transition-opacity hover:opacity-90"
            onClick={() => playList(recent, 0, { source: RECENT_SOURCE })}
          >
            <Play size={14} fill="currentColor" />
            <span>Resume</span>
          </button>
        )}
        <PrefetchLink
          to="/settings/listen-together"
          className="inline-flex h-8 items-center gap-1.5 rounded-pill border border-divider bg-quinary px-3.5 type-callout-emphasized text-primary hover:bg-quaternary"
        >
          <Users size={14} className={party.code ? 'text-green' : 'text-key'} />
          <span>{party.code ? `Party ${party.code}` : 'Listen Together'}</span>
        </PrefetchLink>
      </div>
    </section>
  );
}

/** YouTube Music's home feed, as a spatial feed: spotlight card plus shelves as you scroll. */
export default function HomePage() {
  const { missing } = useYouTubeReady();
  const home = useHome();
  const recent = useRecentlyPlayed();
  const sentinel = useRef<HTMLDivElement>(null);

  // Loads the next shelves before the bottom comes into view; after a failed
  // page it waits for Try Again rather than retrying on every scroll.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !home.hasNextPage || home.isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !home.isFetchingNextPage) void home.fetchNextPage();
      },
      { root: document.getElementById('scrollable-page'), rootMargin: '600px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [home.hasNextPage, home.isFetchingNextPage, home.isFetchNextPageError, home.fetchNextPage]);

  if (missing) {
    return (
      <>
        <PageHeader title="Home" />
        <NeedsExtension />
      </>
    );
  }
  // Only a failed first page replaces the feed; a later one is shown under it.
  if (home.isError && !home.data) {
    return (
      <>
        <PageHeader title="Home" />
        <LoadError error={home.error} onRetry={() => void home.refetch()} />
      </>
    );
  }
  if (!home.data) return <HomeSkeleton />;

  // YouTube's feed can carry its own, older Recently Played; the history wins, as on the phone.
  const shelves = home.data.pages
    .flatMap((page) => page.data)
    .filter((shelf) => !(recent.length > 0 && shelf.title.trim().toLowerCase() === RECENT_TITLE.toLowerCase()));
  return (
    <>
      <PageHeader title="Home" />
      <HomeSpotlight recent={recent} />
      {recent.length > 0 && <TrackShelf title={RECENT_TITLE} to="/library/recent" tracks={recent} source={RECENT_SOURCE} />}
      <Shelves shelves={shelves} />
      <div ref={sentinel} />
      {home.isFetchingNextPage && <ShelfSkeleton kind="square" />}
      {home.isFetchNextPageError && <LoadMoreError onRetry={() => void home.fetchNextPage()} />}
    </>
  );
}
