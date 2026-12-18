const LEVELS = Object.freeze({ standard: 72, urgent: 24, express: 4 });

function calcReadyHours(urgency) {
  if (typeof urgency !== 'string' || !Object.hasOwn(LEVELS, urgency)) {
    throw new Error('Неизвестный уровень срочности');
  }
  return LEVELS[urgency];
}

function validate(body = {}) {
  const { client, item, copies, urgency } = body ?? {};
  const errors = [];
  if (typeof client !== 'string' || client.trim().length < 2) {
    errors.push('client: укажите клиента (от 2 символов)');
  }
  if (typeof item !== 'string' || item.trim().length < 2) {
    errors.push('item: укажите изделие (от 2 символов)');
  }
  if (!Number.isInteger(copies) || copies < 1 || copies > 2147483647) {
    errors.push('copies: целое число от 1 до 2147483647');
  }
  if (typeof urgency !== 'string' || !Object.hasOwn(LEVELS, urgency)) {
    errors.push('urgency: допустимы ' + Object.keys(LEVELS).join(', '));
  }
  return errors;
}

module.exports = { calcReadyHours, validate };
