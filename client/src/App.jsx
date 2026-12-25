import { useCallback, useEffect, useState } from 'react';
import { BarbellIcon, CalendarDotsIcon, HouseIcon, MusicNotesIcon, PlaylistIcon } from '@phosphor-icons/react';
import { playlistsApi, songsApi, splitsApi, waitForServer, workoutsApi } from './api.js';
import HomeView from './components/HomeView.jsx';
import LiveSession from './components/LiveSession.jsx';
import PlaylistPage from './components/PlaylistPage.jsx';
import PlaylistsView from './components/PlaylistsView.jsx';
import SpotifyBar from './components/SpotifyBar.jsx';
import SongsView from './components/SongsView.jsx';
import SplitPage from './components/SplitPage.jsx';
import SplitsView from './components/SplitsView.jsx';
import ThemeSwitch from './components/ThemeSwitch.jsx';
import Welcome from './components/Welcome.jsx';
import WorkoutPage from './components/WorkoutPage.jsx';
import WorkoutsView from './components/WorkoutsView.jsx';
import { navigate, useRoute } from './route.js';
import { spotifyAvailable } from './spotify.js';
import { daysOf } from './week.js';
import { withTransition } from './transition.js';

const MENU = [
  ['home', 'Home', HouseIcon],
  ['splits', 'Splits', CalendarDotsIcon],
  ['workouts', 'Workouts', BarbellIcon],
  ['songs', 'Songs', MusicNotesIcon],
  ['playlists', 'Playlists', PlaylistIcon],
];

export default function App() {
  const [data, setData] = useState(null); // { songs, workouts, playlists, splits }
  const [error, setError] = useState('');
  const { page, id } = useRoute();

  const reload = useCallback(async () => {
    try {
      await waitForServer();
      const [songs, workouts, playlists, splits] = await Promise.all([
        songsApi.list(),
        workoutsApi.list(),
        playlistsApi.list(),
        splitsApi.list(),
      ]);
      await withTransition(() => {
        setData({ songs, workouts, playlists, splits });
        setError('');
      });
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  /** For buttons outside forms: run a request, refresh, and show any error. */
  const runAction = async (action) => {
    try {
      const result = await action();
      await reload();
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  const generatePlaylist = async (workoutId) => {
    const playlist = await runAction(() => playlistsApi.generate(workoutId));
    if (playlist) navigate(`playlists/${playlist._id}`);
  };

  // The one workout, split or playlist named in the address, if there is one.
  const split = page === 'splits' && data?.splits.find((item) => item.id === id);
  const splitDays = split ? daysOf(data.workouts, split.id) : [];
  const workout = page === 'workouts' && data?.workouts.find((item) => item._id === id);
  const playlist = ['playlists', 'live'].includes(page) && data?.playlists.find((item) => item._id === id);

  if (page === 'live' && playlist) {
    return (
      <LiveSession
        key={playlist._id}
        playlist={playlist}
        songs={data.songs}
        onProve={(songId) => runAction(() => songsApi.update(songId, { proven: true }))}
        onExit={() => navigate(`playlists/${playlist._id}`)}
      />
    );
  }

  function renderPage() {
    if (splitDays.length > 0) {
      return (
        <SplitPage
          split={split}
          days={splitDays}
          songs={data.songs}
          reload={reload}
          runAction={runAction}
          onGenerate={generatePlaylist}
        />
      );
    }
    // A split that has not been added yet shows the list, where it can be.
    if (page === 'splits') return <SplitsView splits={data.splits} workouts={data.workouts} runAction={runAction} />;
    if (workout) {
      return (
        <WorkoutPage
          key={id}
          workout={workout}
          split={data.splits.find((item) => item.id === workout.splitId)}
          songs={data.songs}
          reload={reload}
          runAction={runAction}
          onGenerate={generatePlaylist}
        />
      );
    }
    if (playlist) {
      return (
        <PlaylistPage
          key={id}
          playlist={playlist}
          songs={data.songs}
          workouts={data.workouts}
          runAction={runAction}
          onGenerate={generatePlaylist}
        />
      );
    }
    if (page === 'home') return <HomeView {...data} onGenerate={generatePlaylist} />;
    if (page === 'workouts' && !id) return <WorkoutsView workouts={data.workouts} splits={data.splits} reload={reload} />;
    if (page === 'songs') return <SongsView songs={data.songs} reload={reload} runAction={runAction} />;
    if (page === 'playlists' && !id) return <PlaylistsView playlists={data.playlists} />;
    return <p className="empty">This page doesn't exist, or it was deleted. <a href="#/">Go home</a></p>;
  }

  return (
    <div className="app">
      <header className="sidebar">
        <a className="brand" href="#/">
          <img src="/logo.svg" alt="" />
          RepBeat
        </a>
        <nav aria-label="Main">
          {MENU.map(([name, label, Icon]) => (
            <a key={name} href={`#/${name}`} aria-current={page === name ? 'page' : undefined}>
              <Icon weight={page === name ? 'fill' : 'regular'} aria-hidden="true" />{label}
            </a>
          ))}
        </nav>
        <ThemeSwitch />
      </header>

      <main className="page">
        {error && (
          <div className="banner" role="alert">
            <span>{error}</span>
            <button onClick={() => (data ? setError('') : reload())}>{data ? 'Dismiss' : 'Try again'}</button>
          </div>
        )}
        {!data && !error && <p className="empty">Loading…</p>}
        {data && renderPage()}
      </main>
      {spotifyAvailable && <SpotifyBar />}
      <Welcome />
    </div>
  );
}
