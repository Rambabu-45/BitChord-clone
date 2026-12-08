import { Search, SlidersHorizontal, Users } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { APP_NAME } from '@/brand';
import { resumeSession } from '@/party/listenTogether';
import { startPartySync } from '@/party/partySync';
import { useParty } from '@/party/useParty';
import { useDiscordPresence } from '@/playback/discordPresence';
import { startHistoryReporting } from '@/playback/historyReporting';
import { startLivePresence } from '@/playback/livePresence';
import { Outlet } from 'react-router';
import { PrefetchLink } from '@/components/PrefetchLink';
import { config } from '@/config';
import { useExtension } from '@/extension/useExtension';
import { useArtworkColor } from '@/lib/artworkColor';
import { isMobileBrowser } from '@/lib/platform';
import { usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { Banner, bannerButtonClass } from './Banner';
import { MobileTopBar } from './MobileTopBar';
import { PlayerBar } from './PlayerBar';
import { SidePanel } from './SidePanel';
import { Sidebar } from './Sidebar';

const mobile = isMobileBrowser();

// It carries am-lyrics; loaded the first time it opens, as the side panel's lyrics are.
const FullScreenPlayer = lazy(() => import('./FullScreenPlayer').then((m) => ({ default: m.FullScreenPlayer })));

function TopUtilityStrip() {
  const party = useParty();
  const extension = useExtension();
  const pill =
    'pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-pill border border-divider bg-glass px-3 type-callout-medium text-primary shadow-sm backdrop-blur-xl transition-colors hover:bg-quinary';

  return (
    <div className="pointer-events-none sticky top-3 z-(--z-bubbles) flex items-center justify-end gap-2 px-(--body-gutter) max-sm:hidden">
      <PrefetchLink to="/search" className={pill} aria-label="Search music">
        <Search size={13} className="text-key" />
        <span>Search</span>
      </PrefetchLink>
      <PrefetchLink to="/settings/listen-together" className={pill}>
        <Users size={13} className={party.code ? 'text-green' : 'text-key'} />
        <span>{party.code ? `Party ${party.code}` : 'Listen Together'}</span>
      </PrefetchLink>
      <PrefetchLink to="/settings" className={pill} aria-label="Theme and settings" title="Theme and settings">
        <SlidersHorizontal size={13} className="text-secondary" />
        <span>Themes</span>
      </PrefetchLink>
      {extension.state === 'present' && (
        <span className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-pill border border-divider bg-glass px-2.5 type-footnote text-secondary backdrop-blur-xl" title="Extension connected">
          <span className="size-1.5 rounded-full bg-green shadow-[0_0_6px_var(--systemGreen)]" aria-hidden="true" />
          <span>Ready</span>
        </span>
      )}
    </div>
  );
}

/**
 * The app frame: glass sidebar, reactive obsidian canvas, floating player
 * pill, slide-over side panel, and banner when needed.
 */
export function AppShell() {
  useKeyboardShortcuts();
  useDiscordPresence();
  // Listen Together: pick a party back up after a reload, and keep the player in step with it.
  useEffect(() => {
    resumeSession();
    return startPartySync();
  }, []);
  // Plays into the account's YouTube Music history (Settings › Share Listening Activity).
  useEffect(() => startHistoryReporting(), []);
  // Counts this tab in the "listening now" figure beside the phone and PC apps.
  useEffect(() => startLivePresence(), []);
  const extension = useExtension();
  const bannerDismissed = useUi((s) => s.installBannerDismissed);
  const dismissBanner = useUi((s) => s.dismissInstallBanner);
  const fullScreen = useUi((s) => s.fullScreen);
  const nowPlayingArt = usePlayer((s) => s.nowPlaying?.artworkUrl);
  const artworkTint = useArtworkColor(nowPlayingArt);

  let banner = null;
  if (mobile) {
    banner = (
      <Banner
        title={`${APP_NAME} is better in the app.`}
        detail={`Phone browsers can’t run the ${APP_NAME} extension. The Android app has everything.`}
        action={
          <a className={bannerButtonClass} href={config.androidAppUrl} target="_blank" rel="noreferrer">
            Get the App
          </a>
        }
      />
    );
  } else if (extension.state === 'missing' && !bannerDismissed) {
    banner = (
      <Banner
        title={`Play YouTube Music with the ${APP_NAME} extension.`}
        detail="Playback, YouTube Music sign-in, Spotify and Discord need the extension. Addons and lyrics work without it."
        action={
          <PrefetchLink className={bannerButtonClass} to="/extension">
            Get the Extension
          </PrefetchLink>
        }
        onDismiss={dismissBanner}
      />
    );
  }

  return (
    <div className="grid h-full grid-rows-[minmax(0,1fr)_auto]">
      {/* The side panel slides in from beyond the right edge; never let it scroll the page. */}
      <div className="relative min-h-0 overflow-hidden">
        <Sidebar />
        <MobileTopBar />
        {/* The page scrolls under the fixed sidebar and the floating player. */}
        <main
          id="scrollable-page"
          className="pulsewave-ambient absolute inset-0 overflow-x-hidden overflow-y-auto pl-(--web-navigation-width) [scrollbar-gutter:stable] data-tint:bg-(--page-tint) data-tint:[background-image:none] data-tint:transition-[background-color] data-tint:duration-300 data-tint:ease-in max-sm:pt-(--mobile-top-bar-height) max-sm:pl-0"
        >
          {artworkTint && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[360px] opacity-35 transition-opacity duration-500 [[data-tint]_&]:opacity-0"
              style={{
                background: `radial-gradient(680px 260px at 45% 0%, ${artworkTint.background}, transparent 75%)`,
              }}
            />
          )}
          <TopUtilityStrip />
          {/* Clears the floating pill: its height, its offset, and some air. */}
          <div className="relative min-h-full pb-[calc(var(--player-pill-height)+var(--player-bottom-offset)+44px)]">
            <Outlet />
          </div>
        </main>
        <PlayerBar />
        <SidePanel />
      </div>
      {banner}
      {fullScreen && (
        <Suspense fallback={null}>
          <FullScreenPlayer />
        </Suspense>
      )}
    </div>
  );
}
