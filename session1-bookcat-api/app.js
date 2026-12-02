const express = require("express");
const sql = require('mssql');
const dbConfig = require('./dbConfig');

const app = express();

app.use(express.json());

app.get('/authors', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);

    const result = await pool.request()
      .query('SELECT * FROM Author');

    await pool.close();

    res.json({
      connected: true,
      total: result.recordset.length,
      authors: result.recordset,
    });
  } catch (err) {
    res.status(500).json({ connected: false, error: err.message });
  }
});

app.get('/authors/:id', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);

    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Author WHERE AuthorID = @id');

    await pool.close();

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Author not found' });
    }

    res.json(result.recordset[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



app.post('/authors', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();

    request.input('id', req.body.id);
    request.input('name', req.body.name);

    const result = await request.query(
      'INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)'
    );

    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});


app.put('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);

  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid author id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();

    request.input('id', authorId);
    request.input('name', req.body.name);

    const result = await request.query(
      'UPDATE Author SET Name = @name OUTPUT INSERTED.* WHERE AuthorID = @id'
    );

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});


app.delete('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);

  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid author id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();

    request.input('id', authorId);

    const result = await request.query(
      'DELETE FROM Author WHERE AuthorID = @id'
    );

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) await connection.close();
  }
});

app.listen(3000, () => {
  console.log("Listening on port 3000");
});