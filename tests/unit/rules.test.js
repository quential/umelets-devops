const { calcReadyHours, validate } = require('../../src/rules');

test('обычный заказ готов через 72 часа', () => expect(calcReadyHours('standard')).toBe(72));
test('срочный заказ готов через 24 часа', () => expect(calcReadyHours('urgent')).toBe(24));
test('неизвестную срочность нельзя рассчитать', () => {
  expect(() => calcReadyHours('toString')).toThrow('Неизвестный уровень срочности');
  expect(() => calcReadyHours(['urgent'])).toThrow('Неизвестный уровень срочности');
});
test('корректный заказ проходит валидацию', () => {
  expect(validate({ client: 'Демо-клиент', item: 'Буклеты', copies: 20, urgency: 'urgent' })).toEqual([]);
});
test('отсутствующие поля и недопустимый тираж отклоняются', () => {
  expect(validate(null)).toHaveLength(4);
  expect(validate({ client: 'Демо-клиент', item: 'Буклеты', copies: 2147483648, urgency: 'urgent' }))
    .toHaveLength(1);
});

test('экспресс-заказ готов через 4 часа', () => {
  expect(calcReadyHours('express')).toBe(4);
  expect(validate({ client: 'Демо-клиент', item: 'Баннеры', copies: 4, urgency: 'express' })).toEqual([]);
});
