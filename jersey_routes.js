module.exports = function(app, pool) {
  // GET /api/jersey/list — Получение списка всех комплектов
  app.get('/api/jersey/list', async (req, res) => {
    try {
      const { rows } = await pool.query('SELECT number, color, holder_name, holder_username, holder_id, updated_at FROM basketball_jerseys ORDER BY number ASC');
      const blue = {}, white = {};
      rows.forEach(r => {
        const obj = {
          number: r.number,
          color: r.color,
          holderName: r.holder_name,
          holderUsername: r.holder_username,
          holderId: r.holder_id,
          updatedAt: r.updated_at
        };
        if (r.color === 'blue') blue[r.number] = obj;
        else white[r.number] = obj;
      });
      res.json({ blue, white });
    } catch (err) {
      console.error('[API] Jersey list error:', err);
      res.status(500).json({ error: 'Database error' });
    }
  });

  // POST /api/jersey/toggle — Занять или освободить форму
  app.post('/api/jersey/toggle', async (req, res) => {
    try {
      const { number, color, userId, userName, userUsername } = req.body;
      if (!number || !color) return res.status(400).json({ error: 'Missing params' });

      const check = await pool.query('SELECT holder_id FROM basketball_jerseys WHERE number = $1 AND color = $2', [number, color]);
      if (check.rows.length === 0) return res.status(404).json({ error: 'Jersey not found' });

      const currentHolderId = check.rows[0].holder_id;
      if (currentHolderId && String(currentHolderId) === String(userId)) {
        // Если уже занята этим пользователем — освобождаем
        await pool.query('UPDATE basketball_jerseys SET holder_name = NULL, holder_username = NULL, holder_id = NULL, updated_at = NOW() WHERE number = $1 AND color = $2', [number, color]);
        return res.json({ ok: true, action: 'released' });
      } else {
        // Иначе — занимаем форму
        await pool.query('UPDATE basketball_jerseys SET holder_name = $1, holder_username = $2, holder_id = $3, updated_at = NOW() WHERE number = $4 AND color = $5', [userName, userUsername, userId, number, color]);
        return res.json({ ok: true, action: 'claimed' });
      }
    } catch (err) {
      console.error('[API] Jersey toggle error:', err);
      res.status(500).json({ error: 'Database error' });
    }
  });
};
