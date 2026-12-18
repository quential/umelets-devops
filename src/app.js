const express = require('express');
const { pool } = require('./db');
const { calcReadyHours, validate } = require('./rules');
const { log } = require('./log');
const { register, httpRequests, httpDuration, created } = require('./metrics');

const app = express();
app.disable('x-powered-by');
const ordersPath = '/api/print-orders';
const orderPath = ordersPath + '/:id';

app.use((req, res, next) => {
  const end = httpDuration.startTimer();
  res.once('finish', () => {
    const labels = {
      method: req.method,
      route: req.route?.path ?? 'unmatched',
      status: String(res.statusCode),
    };
    httpRequests.inc(labels);
    end(labels);
  });
  next();
});
app.use(express.json({ limit: '16kb' }));

app.get('/', (_req, res) => res.type('text').send('УМЕЛЕЦ.Принт — заказы типографии «Умелец»'));
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'up' });
  } catch {
    res.status(503).json({ status: 'error', db: 'down' });
  }
});
app.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType).send(await register.metrics());
});

app.param('id', (req, res, next, value) => {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ error: 'id должен быть положительным целым числом' });
  }
  req.orderId = id;
  next();
});
app.get(ordersPath, async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM print_orders ORDER BY id');
  res.json(rows);
});
app.get(orderPath, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM print_orders WHERE id = $1', [req.orderId]);
  if (!rows.length) return res.status(404).json({ error: 'Заказ не найден' });
  res.json(rows[0]);
});
app.post(ordersPath, async (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const { client, item, copies, urgency } = req.body;
  const { rows: [order] } = await pool.query(
    'INSERT INTO print_orders (client, item, copies, urgency, ready_hours) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [client.trim(), item.trim(), copies, urgency, calcReadyHours(urgency)],
  );
  created.inc({ urgency });
  log('info', 'order_created', { id: order.id, urgency });
  res.status(201).location(ordersPath + '/' + order.id).json(order);
});
app.delete(orderPath, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM print_orders WHERE id = $1', [req.orderId]);
  if (!rowCount) return res.status(404).json({ error: 'Заказ не найден' });
  res.status(204).end();
});
app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Некорректный JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Слишком большой запрос' });
  log('error', 'request_failed', { code: err.code ?? 'unknown' });
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

module.exports = app;
