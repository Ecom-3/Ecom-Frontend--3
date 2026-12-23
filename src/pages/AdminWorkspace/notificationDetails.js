const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function friendly(value) {
  return String(value ?? '')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function notificationDetailFields(notification = {}) {
  const status = String(notification.status || '').toUpperCase();
  const recipient = notification.recipient || notification.recipientAddress || notification.email || notification.phone;
  const fields = [
    ['Title', notification.subject || notification.title || 'Untitled'],
    ['Message', notification.message || 'No message was provided.'],
  ];

  if (recipient && !UUID_PATTERN.test(String(recipient).trim())) {
    fields.push(['Sent to', recipient]);
  }
  if (notification.orderNumber) fields.push(['Order', notification.orderNumber]);
  if (notification.recipientCount) fields.push(['Recipients', `${notification.recipientCount} customers`]);
  if (notification.deliverySummary) fields.push(['Delivery summary', notification.deliverySummary]);
  fields.push(
    ['Notification type', friendly(notification.notificationType || notification.type || 'Unavailable')],
    ['Delivery status', friendly(status || 'Unavailable')],
    ['Channel', friendly(notification.channel || 'Unavailable')],
  );

  if (status === 'FAILED') {
    const reason = String(notification.failureReason || notification.errorMessage || '').trim();
    fields.push([
      'Failure reason',
      reason && reason !== '?' ? reason : 'The send failed, but no reason was recorded. Check the notification service logs for this notification.',
    ]);
  }
  return fields;
}
