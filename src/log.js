function log(level, event, details = {}) {
  console.log(JSON.stringify({ time: new Date().toISOString(), level, event, ...details }));
}

module.exports = { log };
