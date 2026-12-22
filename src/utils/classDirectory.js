// Scope transient previews and gallery positions to this signed-in user.
const sessions = new WeakMap()
export function directoryFor(user) {
  if (!sessions.has(user))
    sessions.set(user, {
      query: '',
      scroll: 0,
      photos: new Map(),
      drafts: new Map(),
      cards: null,
      update(fields) {
        Object.assign(this, fields)
      },
    })
  return sessions.get(user)
}
export function preview({ _id, code, name, instructor, students, images, image }) {
  return {
    _id,
    code,
    name,
    instructor: { username: instructor?.username },
    count: students?.length,
    images,
    image,
  }
}
