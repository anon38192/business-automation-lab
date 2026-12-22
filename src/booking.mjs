// All names, dates, capacities and messages below are fictional demo data.
export function initial() {
  const clients = [
    { name: 'Клиент А', consent: true, inactiveDays: 90 },
    { name: 'Клиент Б', consent: false, inactiveDays: 120 },
    { name: 'Клиент В', consent: true, inactiveDays: 25 },
    { name: 'Клиент Г', consent: true, inactiveDays: 60 }
  ].map(client => {
    const eligible = client.consent && client.inactiveDays >= 60;
    return {
      ...client,
      eligible,
      text: eligible
        ? 'Здравствуйте! Давно не виделись в нашей студии. Хотите узнать о свободном времени на этой неделе?'
        : ''
    };
  });

  return {
    days: [
      { id: '2027-01-11', label: 'Пн, 11 января', capacity: 8, booked: 1 },
      { id: '2027-01-12', label: 'Вт, 12 января', capacity: 8, booked: 2 },
      { id: '2027-01-13', label: 'Ср, 13 января', capacity: 8, booked: 6 },
      { id: '2027-01-14', label: 'Чт, 14 января', capacity: 6, booked: 1 },
      { id: '2027-01-15', label: 'Пт, 15 января', capacity: 6, booked: 3 },
      { id: '2027-01-16', label: 'Сб, 16 января', capacity: 8, booked: 8 },
      { id: '2027-01-17', label: 'Вс, 17 января', capacity: 4, booked: 0 }
    ],
    clients,
    offer: null,
    log: [],
    sequence: 0
  };
}

// Synchronous mutation is deliberate: the caller persists the returned JSON state.
export function apply(state, action) {
  const log = (kind, text) => state.log.unshift({ kind, text });
  if (!action || typeof action.type !== 'string') {
    log('warn', 'Неизвестное действие. Данные не изменены.');
    return state;
  }
  const day = state.days.find(item => item.id === action.id);

  if (action.type === 'propose') {
    if (state.offer && state.offer.remaining > 0) {
      log('warn', 'Предложение уже есть. Несогласованный черновик можно отменить.');
      return state;
    }
    if (!day || day.capacity <= 0 || day.booked / day.capacity >= 0.5) {
      log('warn', 'Предложение доступно только для дня с загрузкой менее 50%.');
      return state;
    }
    if (![5, 10, 15].includes(action.discount)
      || !Number.isInteger(action.count)
      || action.count < 1
      || action.count > 3
      || action.count > day.capacity - day.booked) {
      log('warn', 'Разрешена скидка 5, 10 или 15% для первых 1–3 записей, в пределах свободных мест.');
      return state;
    }
    state.sequence = (state.sequence || 0) + 1;
    const limitText = action.count === 1 ? 'на первую запись' : `на первые ${action.count} записи`;
    state.offer = {
      id: day.id,
      version: state.sequence,
      discount: action.discount,
      count: action.count,
      remaining: action.count,
      approved: false,
      text: `${day.label}. Скидка ${action.discount}% ${limitText}. Предложение действует только в пределах свободных мест.`
    };
    log('ok', 'Черновик поста готов. Публикации и отправки нет.');
  } else if (action.type === 'discard') {
    if (!state.offer || state.offer.approved) {
      log('warn', 'Отменить можно только несогласованный черновик.');
      return state;
    }
    state.offer = null;
    log('ok', 'Черновик отменён. Можно подготовить новое предложение.');
  } else if (action.type === 'approve') {
    const offer = state.offer;
    if (!offer || offer.remaining <= 0
      || (action.offerId !== undefined && action.offerId !== offer.id)
      || (action.version !== undefined && action.version !== offer.version)) {
      log('warn', 'Предложение отсутствует или устарело. Согласование не выполнено.');
      return state;
    }
    const offerDay = state.days.find(item => item.id === offer.id);
    if (!offerDay || offerDay.capacity - offerDay.booked < offer.remaining
      || offerDay.booked / offerDay.capacity >= 0.5) {
      log('warn', 'Загрузка изменилась. Этот черновик больше нельзя согласовать.');
      return state;
    }
    if (offer.approved) {
      log('warn', 'Этот черновик уже согласован. Повторной отправки нет.');
      return state;
    }
    offer.approved = true;
    log('ok', 'Пост согласован в демо. В Telegram ничего не отправлено.');
  } else if (action.type === 'book') {
    if (!day || day.booked >= day.capacity) {
      log('warn', 'Свободных мест нет или день не найден. Запись не создана.');
      return state;
    }
    day.booked += 1;
    const offer = state.offer;
    if (offer && offer.id === day.id && offer.approved && offer.remaining > 0) {
      offer.remaining -= 1;
      log('ok', `${day.label}: тестовая запись со скидкой ${offer.discount}%. Осталось льготных мест: ${offer.remaining}.`);
    } else {
      log('ok', `${day.label}: тестовая запись без скидки.`);
    }
  } else {
    log('warn', 'Неизвестное действие. Данные не изменены.');
  }
  return state;
}
