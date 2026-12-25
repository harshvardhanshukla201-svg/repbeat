/** Thrown for any failed request. `fields` maps form field names to messages. */
export class RequestError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new RequestError('Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  // A proxy error page is not JSON, so fall back to a general message.
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new RequestError(
      data?.error?.message ?? 'The server is not responding properly. Try again shortly.',
      data?.error?.fields,
    );
  }
  return data;
}

// The same four actions for each kind of record.
const resource = (path) => ({
  list: () => request(path),
  create: (body) => request(path, { method: 'POST', body }),
  update: (id, body) => request(`${path}/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`${path}/${id}`, { method: 'DELETE' }),
});

export const songsApi = resource('/songs');
export const workoutsApi = {
  ...resource('/workouts'),
  copy: (id) => request(`/workouts/${id}/copy`, { method: 'POST' }),
};
export const splitsApi = {
  list: () => request('/splits'),
  add: (id) => request(`/splits/${id}/workouts`, { method: 'POST' }),
  remove: (id) => request(`/splits/${id}/workouts`, { method: 'DELETE' }),
};
export const searchSongs = (term) => request(`/songs/search?${new URLSearchParams({ term })}`);
export const playlistsApi = {
  list: () => request('/playlists'),
  generate: (workoutId) => request(`/workouts/${workoutId}/playlists`, { method: 'POST' }),
  remove: (id) => request(`/playlists/${id}`, { method: 'DELETE' }),
};

/** Resolves once the API answers. On startup the page can load before it does. */
export async function waitForServer(attempts = 10) {
  for (let i = 1; ; i += 1) {
    try {
      return await request('/health');
    } catch (err) {
      if (i >= attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}
