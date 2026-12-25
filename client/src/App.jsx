import { useCallback, useEffect, useState } from 'react';
import { playlistsApi, songsApi, waitForServer, workoutsApi } from './api.js';
import HomeView from './components/HomeView.jsx';
import LiveSession from './components/LiveSession.jsx';
import PlaylistPage from './components/PlaylistPage.jsx';
import PlaylistsView from './components/PlaylistsView.jsx';
import SpotifyBar from './components/SpotifyBar.jsx';
import SongsView from './components/SongsView.jsx';
import WorkoutPage from './components/WorkoutPage.jsx';
import WorkoutsView from './components/WorkoutsView.jsx';
import { navigate, useRoute } from './route.js';
import { spotifyAvailable } from './spotify.js';
import { withTransition } from './transition.js';

const MENU = [
  ['home', 'Home'],
  ['workouts', 'Workouts'],
  ['songs', 'Songs'],
  ['playlists', 'Playlists'],
];

export default function App() {
  const [data, setData] = useState(null); // { songs, workouts, playlists }
  const [error, setError] = useState('');
  const { page, id } = useRoute();

  const reload = useCallback(async () => {
    try {
      await waitForServer();
      const [songs, workouts, playlists] = await Promise.all([
        songsApi.list(),
        workoutsApi.list(),
        playlistsApi.list(),
      ]);
      await withTransition(() => {
        setData({ songs, workouts, playlists });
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

  // The one workout or playlist named in the address, if there is one.
  const workout = page === 'workouts' && data?.workouts.find((item) => item._id === id);
  const playlist = ['playlists', 'live'].includes(page) && data?.playlists.find((item) => item._id === id);

  if (page === 'live' && playlist) {
    return (
      <LiveSession
        playlist={playlist}
        songs={data.songs}
        onProve={(songId) => runAction(() => songsApi.update(songId, { proven: true }))}
        onExit={() => navigate(`playlists/${playlist._id}`)}
      />
    );
  }

  function renderPage() {
    if (workout) {
      return (
        <WorkoutPage
          key={id}
          workout={workout}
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
          workouts={data.workouts}
          runAction={runAction}
          onGenerate={generatePlaylist}
        />
      );
    }
    if (page === 'home') return <HomeView {...data} onGenerate={generatePlaylist} />;
    if (page === 'workouts' && !id) return <WorkoutsView workouts={data.workouts} reload={reload} />;
    if (page === 'songs') return <SongsView songs={data.songs} reload={reload} runAction={runAction} />;
    if (page === 'playlists' && !id) return <PlaylistsView playlists={data.playlists} />;
    return <p className="empty">This page doesn't exist, or it was deleted. <a href="#/">Go home</a></p>;
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>
          <a href="#/">
            <img src="/logo.svg" alt="" />
            RepBeat
          </a>
        </h1>
        <nav aria-label="Main">
          {MENU.map(([name, label]) => (
            <a key={name} href={`#/${name}`} aria-current={page === name ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
      </header>

      {error && (
        <div className="banner" role="alert">
          <span>{error}</span>
          <button onClick={() => (data ? setError('') : reload())}>{data ? 'Dismiss' : 'Try again'}</button>
        </div>
      )}

      <main>
        {!data && !error && <p className="empty">Loading…</p>}
        {data && renderPage()}
      </main>
      {spotifyAvailable && <SpotifyBar />}
    </div>
  );
}
