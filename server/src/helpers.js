import { ApiError } from './middleware/errors.js';

/** Copies only the listed fields, so clients cannot set anything else. */
export function pick(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source?.[key] !== undefined) result[key] = source[key];
  }
  return result;
}

/** Loads a document by id, or responds with 404. */
export async function findOrFail(Model, id) {
  const document = await Model.findById(id);
  if (!document) throw new ApiError(404, `${Model.modelName} not found`);
  return document;
}
