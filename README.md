# RepBeat

RepBeat builds a playlist around your workout, so soft songs play while you warm up and your hardest tracks land on your heaviest sets.

**The problem:** I warm up to slow, soft songs and lift heavy to gym hardstyle mixes and anime motivation tracks. A normal playlist doesn't know where I am in my workout, so a hype song gets wasted on a rest period and a slow one starts during a heavy set.

![A 41-minute leg day playlist, with one bar per song showing its energy](docs/playlist.jpg)

| Live session | On a phone |
| --- | --- |
| ![Live session on a computer](docs/live.jpg) | <img src="docs/live-mobile.jpg" alt="Live session on a phone" width="240"> |

## Features

- **Workouts** made of blocks: warm-up, heavy, light and cool-down, each with a length
- **Song library** with an energy rating from 1 to 5, coloured like competition weight plates
- **Song search** that fills in the title, artist and length, with no login or API key
- **Playlist builder** that matches songs to blocks and gives a reason for every choice
- **New and proven songs:** a song you haven't tested never plays during a heavy set
- **Live session** that plays your own audio files, or keeps time while you use another music app
- **Heavy set now:** jumps straight to a hype song when your rest runs longer or shorter than planned
- **Playlist history** that stays the same even if you later edit or delete a song
- Warnings when you need more songs, such as "Heavy squats has about 6 min of repeats"

## Technologies

- **MongoDB** with Mongoose
- **Express 5** on **Node.js**
- **React** with Vite and plain CSS
- **iTunes Search API** for song details
- **IndexedDB** for audio files, which stay in the browser and are never uploaded
- **Tests:** Node's built-in test runner, Supertest and an in-memory MongoDB

## Setup

You need Node.js 22.12 or newer.

```bash
npm run install:all
```

### Easiest: no MongoDB install

```bash
npm run local
```

Open http://localhost:5173. This downloads a MongoDB binary on the first run (over 700 MB on Windows, so it can take several minutes), adds sample songs, and keeps your data in `server/.data`.

### With your own MongoDB

1. Copy `server/.env.example` to `server/.env`.
2. Set `MONGODB_URI` to a local MongoDB or a MongoDB Atlas connection string. Keep `PORT=5000` for development, because the Vite proxy expects it.
3. Run `npm run dev` and open http://localhost:5173.

For a production-style run, use `npm run build` and then `npm start`. Express serves the API and the built React app together at http://localhost:5000.

### Tests

```bash
npm test
```

There are 24 tests: 12 for the playlist rules, and 12 for the API, its validation, song search and what is saved. Song search is tested with a stand-in for Apple's service, so the tests don't need the internet for it. They use the same MongoDB binary as `npm run local`.

## How the playlist is built

For each block, in order:

1. **Find songs that fit.** Warm-up and cool-down use energy 1–2, light uses 2–3, and heavy uses 4–5. Heavy blocks only use proven songs.
2. **Pick the least-played song,** so every song that fits plays once before any repeats. Never play the same song twice in a row unless there is only one.
3. **Near the end of the block,** pick the song that finishes closest to the planned end.
4. **Stop** when another song would miss the planned end by more than stopping now would. Heavy music may start slightly early, but not minutes late.

If there aren't enough hype songs, they repeat instead of being replaced by softer ones. Mid-set is the wrong time for a song that doesn't hype you up.

The rules are in [`playlistBuilder.js`](server/src/services/playlistBuilder.js), a plain function that knows nothing about Express or MongoDB.

## Architecture

```
React (client/)  →  /api  →  Express routes  →  controllers  →  Mongoose models  →  MongoDB
                                                    ↓
                                             playlistBuilder
```

```
client/src/
  App.jsx          loads data and switches between screens
  api.js           every request to the server
  audioStore.js    audio files in IndexedDB
  usePlayer.js     plays a session, with audio or a timer
  components/      screens, forms and the energy timeline
server/src/
  app.js           Express setup
  server.js        reads settings, connects to MongoDB, starts listening
  routes/          URL to controller mapping
  controllers/     request handling
  services/        the playlist rules and song search
  models/          Mongoose schemas and validation
  middleware/      id checks and the shared error handler
server/tests/      automated tests
```

### Data

| Collection | Stores | Why |
| --- | --- | --- |
| `songs` | title, artist, length, energy, proven | Their own collection, because one song is used in many playlists |
| `workouts` | name and an embedded list of blocks | A block only makes sense as part of its workout |
| `playlists` | a copy of the workout and song details, with start times, reasons and warnings | A playlist is a record of a past session, so later changes must not alter it |

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/songs` | List or add songs |
| GET | `/api/songs/search?term=` | Find song details online |
| PATCH, DELETE | `/api/songs/:id` | Edit or delete a song |
| GET, POST | `/api/workouts` | List or add workouts |
| PATCH, DELETE | `/api/workouts/:id` | Edit or delete a workout |
| POST | `/api/workouts/:id/playlists` | Build and save a playlist |
| GET | `/api/playlists` | List the 50 newest playlists |
| GET, DELETE | `/api/playlists/:id` | Get or delete a playlist |
| GET | `/api/health` | Check the server is running |

Errors always look like `{ "error": { "message": "...", "fields": { "title": "..." } } }`. `fields` is only present for validation errors.

## Known limitations

- There are no user accounts. Anyone who can reach the app shares the same data, so do not deploy it publicly with private data.
- Audio files stay in the browser where you added them. Your phone and laptop each need their own copy.
- Phones may pause the page when the screen locks.
- Song search finds details, not full songs. To hear a song in RepBeat, add your own audio file.
- Apple limits song search to about 20 searches a minute.
- There is no Spotify or YouTube playback.
- The playlist rules and API have automated tests. The React app was checked by hand.

## AI development experience

I chose the problem and made the design decisions: embedded blocks, playlist snapshots, repeating hype songs, and keeping new songs out of heavy sets. The first version was built from those decisions with AI assistance. I then used Code0 for the tasks below.

<!-- TODO: fill in from your own Code0 sessions, then delete this comment. -->

| Task | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- |
| TODO | TODO | TODO | TODO |
| TODO | TODO | TODO | TODO |
| TODO | TODO | TODO | TODO |
