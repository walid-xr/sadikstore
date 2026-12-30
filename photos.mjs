// Split WebP uploads across rows to stay within D1's per-row limit.
function photos(db) {
  return {
    async get(path) {
      const { results } = await db
        .prepare('SELECT bytes FROM photos WHERE path=? ORDER BY part')
        .bind(path)
        .all()
      if (!results.length) return null
      return { body: new Blob(results.map((row) => new Uint8Array(row.bytes))) }
    },
    async put(path, bytes) {
      const statements = []
      const size = 512 * 1024
      for (let offset = 0; offset < bytes.length; offset += size) {
        statements.push(
          db
            .prepare('INSERT INTO photos(path, part, bytes) VALUES (?, ?, ?)')
            .bind(
              path,
              offset / size,
              bytes.slice(offset, offset + size).buffer,
            ),
        )
      }
      await db.batch(statements)
    },
    async delete(path) {
      await db.prepare('DELETE FROM photos WHERE path=?').bind(path).run()
    },
  }
}
