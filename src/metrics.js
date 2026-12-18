const { Registry, Counter, Histogram, collectDefaultMetrics } = require('prom-client');

const register = new Registry();
const registers = [register];
const labelNames = ['method', 'route', 'status'];
collectDefaultMetrics({ register });

const httpRequests = new Counter({
  name: 'http_requests_total',
  help: 'Completed HTTP requests',
  labelNames,
  registers,
});
const httpDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP response latency in seconds',
  labelNames,
  registers,
  buckets: [0.005, 0.01, 0.05, 0.1, 0.3, 1, 3],
});
const created = new Counter({
  name: 'print_orders_created_total',
  help: 'Print orders stored successfully',
  labelNames: ['urgency'],
  registers,
});

module.exports = { register, httpRequests, httpDuration, created };
