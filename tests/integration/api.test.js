const request = require('supertest');

if (process.env.NODE_ENV !== 'test' || !process.env.DB_NAME?.endsWith('_test')) {
  throw new Error('Для интеграционных тестов задайте отдельную базу с суффиксом _test');
}
const app = require('../../src/app');
const { pool, init } = require('../../src/db');
const path = '/api/print-orders';
const order = { client: 'Демо-клиент', item: 'Буклеты', copies: 50, urgency: 'urgent' };

beforeAll(init);
beforeEach(() => pool.query('TRUNCATE print_orders RESTART IDENTITY'));
afterAll(() => pool.end());

test('корень содержит название сервиса, /health проверяет базу', async () => {
  expect((await request(app).get('/').expect(200)).text).toContain('УМЕЛЕЦ.Принт');
  await request(app).get('/health').expect(200, { status: 'ok', db: 'up' });
});
test('API записывает срочный заказ и возвращает его по id и в списке', async () => {
  const response = await request(app).post(path).send(order).expect(201);
  expect(response.body.ready_hours).toBe(24);
  await request(app).get(response.headers.location).expect(200, response.body);
  await request(app).get(path).expect(200, [response.body]);
});
test('API возвращает 400 для некорректного тела, JSON и идентификатора', async () => {
  await request(app).post(path).send({ ...order, copies: 0 }).expect(400);
  await request(app).post(path).set('Content-Type', 'application/json').send('{').expect(400);
  await request(app).delete(path + '/bogus').expect(400);
});
test('API возвращает 204 при удалении и 404 для отсутствующего заказа', async () => {
  const { body } = await request(app).post(path).send(order).expect(201);
  await request(app).delete(path + '/' + body.id).expect(204);
  await request(app).get(path + '/' + body.id).expect(404);
  await request(app).delete(path + '/' + body.id).expect(404);
});
test('эндпоинт метрик публикует HTTP и бизнес-счётчики', async () => {
  await request(app).post(path).send(order).expect(201);
  const { text } = await request(app).get('/metrics').expect(200);
  expect(text).toContain('http_requests_total');
  expect(text).toContain('http_request_duration_seconds_bucket');
  expect(text).toContain('print_orders_created_total{urgency="urgent"}');
});
