# RepBeat

RepBeat builds a playlist around your workout, so soft songs play while you warm up and your hardest tracks land on your heaviest sets.

**The problem:** I warm up to slow, soft songs and lift heavy to gym hardstyle mixes and anime motivation tracks. A normal playlist doesn't know where I am in my workout, so a hype song gets wasted on a rest period and a slow one starts during a heavy set.

![A 41-minute leg day drawn as a loaded barbell, with one plate per block](docs/workout.jpg)

Every workout is drawn as a loaded barbell, which also looks like a sound wave. Wider plates last longer, and taller plates have more energy. The colours follow competition weight plates.

| Playlist, one plate per song | Songs, as plates with record grooves |
| --- | --- |
| ![A leg day playlist as a barbell](docs/playlist.jpg) | ![Song library grouped by energy](docs/songs.jpg) |

| Live session | On a phone |
| --- | --- |
| ![Live session on a computer](docs/live.jpg) | <img src="docs/live-mobile.jpg" alt="Live session on a phone" width="240"> |

## Features

- **Separate pages** for home, workouts, songs, playlists and the live session, each with its own address
- **Workouts** made of blocks: warm-up, heavy, light and cool-down, each with a length
- **Copy a workout** to make a variation without entering every block again
- **Song library** with an energy rating from 1 to 5, shown as competition weight plates and grouped by hype
- **Song search** that fills in the title, artist and length, with no login or API key
- **Hype check** that compares your heavy minutes with the proven songs you have for them
- **Playlist builder** that matches songs to blocks and gives a reason for every choice
- **New and proven songs:** a song you haven't tested never plays during a heavy set
- **Live session** that turns the whole screen the colour of the song, and plays your own audio files, or keeps time while you use another music app
- **Optional Spotify login** that searches Spotify and plays the full songs, for Premium accounts
- **Generated beat** for songs without an audio file: calm notes at 70 BPM for energy 1, up to a hardstyle-style 150 BPM for energy 5
- **Sound bars** behind the song title that follow the sound RepBeat is playing
- **Heavy set now:** jumps straight to a hype song when your rest runs longer or shorter than planned
- **Playlist history** that stays the same even if you later edit or delete a song
- Warnings when you need more songs, such as "Heavy squats has about 6 min of repeats"

## Technologies

- **MongoDB** with Mongoose
- **Express 5** on **Node.js**
- **React** with Vite and plain CSS
- **iTunes Search API** for song details
- **Spotify Web API and Web Playback SDK** (optional), with an OAuth login that needs no client secret
- **IndexedDB** for audio files, which stay in the browser and are never uploaded
- **Web Audio API** for the generated beat and sound bars, and **View Transitions** for movement between screens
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

### Optional: Spotify

RepBeat works fully without this. Spotify limits new apps to the owner and five people they add, so you need your own Client ID to try it:

1. Create an app in the [Spotify dashboard](https://developer.spotify.com/dashboard) with a Premium account. Use `http://127.0.0.1:5173/` as the redirect address.
2. Copy `client/.env.example` to `client/.env` and paste in the Client ID. The Client Secret is not needed.
3. Restart RepBeat, open http://127.0.0.1:5173 and select **Connect Spotify** at the bottom of the page.

### Tests

```bash
npm test
```

There are 32 tests: 12 for the playlist rules, 4 for matching songs to Spotify, and 16 for the API, its validation, song search and what is saved. Song search is tested with a stand-in for Apple's service, so the tests don't need the internet for it. They use the same MongoDB binary as `npm run local`.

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
  App.jsx          loads data and picks the page to show
  route.js         reads the page from the address, so Back and refresh work
  api.js           every request to the server
  audioStore.js    audio files in IndexedDB
  usePlayer.js     plays a session, with audio or a timer
  spotify.js       the optional Spotify login, search and playback
  songMatch.js     decides whether a Spotify result is the same song
  sound.js         the generated beat, and the sound levels for the bars
  transition.js    animates from one screen to the next
  components/      screens, forms and the barbell drawing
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
| POST | `/api/workouts/:id/copy` | Save a copy of a workout |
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
- A workout whose name is longer than 73 characters can't be copied until it is shortened, because " (copy)" would push it past the 80-character limit.
- The generated beat is a stand-in, not the real song, and its tempo comes from the energy rating. The sound bars can't follow music playing in another app.
- Spotify playback needs Premium and an app you register yourself. It was tested by hand with one account.
- RepBeat only links a song to Spotify when the title matches and the length is within 15 seconds. It leaves the rest for you to choose.
- The sound bars don't run during Spotify songs, because Spotify doesn't share the sound with other apps.
- The playlist rules and API have automated tests. The React app was checked by hand.

## AI development experience

I chose the problem and made the design decisions: embedded blocks, playlist snapshots, repeating hype songs, and keeping new songs out of heavy sets. The first version was built from those decisions with AI assistance. I then used Code0 for the tasks below, approving each change before it was saved. I also had AI help reviewing what Code0 proposed, and with the visual redesign and Spotify option that came after these tasks.

| Task | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- |
| **1. Understand how a playlist is built** | Traced the path from the Build playlist button to the saved playlist, across the React and Express code | Searched the project for the functions it named. `generatePlaylist` is in `App.jsx`, not `api.js` as it said. It also never named `workoutRoutes.js`, which connects the request to the controller | A mostly correct explanation, with one wrong file and one missing step |
| **2. Copy a workout: API** | Wrote `copyWorkout` and its route, reusing the existing `findOrFail` helper | Copied my Leg day by calling the endpoint from PowerShell, then changed squats to 20 minutes in the copy. The original stayed at 15 | Accepted as first proposed |
| **3. Copy a workout: button** | Added the request to `api.js` and a Copy button to the Workouts page | Checked that the button appeared on every workout and that editing a workout still saved | The first version was rejected. It put `${id}` inside normal quotes, so the real id would never be filled in, which would have broken editing and deleting too. The corrected version was accepted |
| **4. Tests for copying** | Wrote three tests: a correct copy, a copy that is independent of the original, and an unknown id | Ran all 27 tests. Then I changed the copied name on purpose, saw one test fail, restored it and saw all 27 pass | The first version was rejected because it used a block type and a route that don't exist. The corrected tests were accepted |

What I took from this: Code0 was quick at finding its way around the code and writing small changes, but it sometimes guessed at details. Reading each change before approving it, and running it afterwards, caught those mistakes.
