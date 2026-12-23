import { useCallback, useEffect, useState } from 'react';
import { playlistsApi, songsApi, waitForServer, workoutsApi } from './api.js';
import LiveSession from './components/LiveSession.jsx';
import PlaylistsView from './components/PlaylistsView.jsx';
import SongsView from './components/SongsView.jsx';
import WorkoutsView from './components/WorkoutsView.jsx';

const TABS = [
  ['workouts', 'Workouts'],
  ['songs', 'Songs'],
  ['playlists', 'Playlists'],
];

export default function App() {
  const [data, setData] = useState(null); // { songs, workouts, playlists }
  const [error, setError] = useState('');
  const [tab, setTab] = useState('workouts');
  const [openPlaylistId, setOpenPlaylistId] = useState(null);
  const [livePlaylist, setLivePlaylist] = useState(null);

  const reload = useCallback(async () => {
    try {
      await waitForServer();
      const [songs, workouts, playlists] = await Promise.all([
        songsApi.list(),
        workoutsApi.list(),
        playlistsApi.list(),
      ]);
      setData({ songs, workouts, playlists });
      setError('');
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
    if (playlist) {
      setOpenPlaylistId(playlist._id);
      setTab('playlists');
    }
  };

  if (livePlaylist) {
    return (
      <LiveSession
        playlist={livePlaylist}
        songs={data.songs}
        onProve={(songId) => runAction(() => songsApi.update(songId, { proven: true }))}
        onExit={() => setLivePlaylist(null)}
      />
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>RepBeat</h1>
        <nav aria-label="Main">
          {TABS.map(([id, label]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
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
        {data && tab === 'workouts' && (
          <WorkoutsView
            workouts={data.workouts}
            reload={reload}
            runAction={runAction}
            onGenerate={generatePlaylist}
          />
        )}
        {data && tab === 'songs' && <SongsView songs={data.songs} reload={reload} runAction={runAction} />}
        {data && tab === 'playlists' && (
          <PlaylistsView
            playlists={data.playlists}
            workouts={data.workouts}
            openId={openPlaylistId}
            onOpen={setOpenPlaylistId}
            onGenerate={generatePlaylist}
            onStart={setLivePlaylist}
            runAction={runAction}
          />
        )}
      </main>
    </div>
  );
}
