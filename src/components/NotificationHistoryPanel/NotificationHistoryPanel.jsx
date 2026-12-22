import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Chip, CircularProgress, Typography } from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendOutlinedIcon from '@mui/icons-material/SendOutlined';
import {
  getNotificationsByOrder,
  getNotificationsByCustomer,
  isCustomerVisibleNotification,
  isNotificationServiceUnavailable,
  normalizeNotification,
  sendNotification,
} from '../../services/notificationApi';
import './NotificationHistoryPanel.css';

const statusColor = {
  PENDING: 'warning',
  SENT: 'success',
  FAILED: 'error',
  CANCELLED: 'default',
};
const customerVisibleTypes = new Set(['ORDER_CONFIRMED', 'ORDER_CANCELLED', 'PAYMENT_FAILED', 'DELIVERY_OTP']);

const notificationPreview = (notification) => {
  const type = String(notification.notificationType || '').toUpperCase();
  const summaries = {
    ORDER_CONFIRMED: 'Your order is confirmed. We are preparing it.',
    ORDER_CANCELLED: 'Your order has been cancelled. See your email for refund details, if applicable.',
    PAYMENT_FAILED: 'We could not confirm your payment. You can retry payment from your order.',
    DELIVERY_OTP: String(notification.message || '').trim() || 'Your delivery verification code is ready.',
  };
  if (summaries[type]) return summaries[type];
  const message = String(notification.message || '').trim();
  // Notification history can contain the full HTML email body. Never display
  // that markup as customer-facing text; keep a short fallback instead.
  if (/<(?:!doctype|html|body|table|tr|td|p|div)\b/i.test(message)) return 'There is an update for your order.';
  return message || 'There is an update for your order.';
};

const formatDate = (value, formatDateTime) => {
  if (!value) return 'Not sent yet';
  if (formatDateTime) return formatDateTime(value, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const NotificationHistoryPanel = ({ orderId, order, customerId, formatDateTime }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState('');
  const [error, setError] = useState('');
  const loadInFlight = useRef(false);

  const sortedNotifications = useMemo(
    () => [...notifications].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
    [notifications]
  );
  const orderItemNames = (order?.items || []).map((item) => String(item.title || item.productName || '').trim().toLowerCase()).filter(Boolean);
  const visibleNotification = (notification) => {
    const text = `${notification.subject} ${notification.message}`.toLowerCase();
    const mentionsOtherProduct = orderItemNames.length > 0 && /\b(pickle|mango|lemon|raisin|almond|cashew|pistachio|chicken|fish|vegetable)s?\b/.test(text)
      && !orderItemNames.some((name) => text.includes(name));
    return mentionsOtherProduct ? { ...notification, subject: 'Order update', message: 'Updates for this order will appear here.' } : notification;
  };

  const load = useCallback(async (silent = false) => {
    if (!orderId || loadInFlight.current) return;
    loadInFlight.current = true;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const ownsOrder = customerId && order?.customerId && String(customerId) === String(order.customerId);
      const response = ownsOrder
        ? await getNotificationsByCustomer(customerId, 0, 100)
        : await getNotificationsByOrder(orderId, 0, 20);
      const rows = Array.isArray(response) ? response : response?.content || [];
      const backend = rows.map(normalizeNotification)
        .filter((notification) => String(notification.orderId) === String(orderId))
        .filter((notification) => customerVisibleTypes.has(notification.notificationType) && isCustomerVisibleNotification(notification));
      setNotifications(backend);
    } catch (apiError) {
      setError(isNotificationServiceUnavailable(apiError)
        ? 'We couldn’t load order updates just now. Your order and payment status are not affected.'
        : 'Order updates could not be loaded. Please try again.');
    } finally {
      loadInFlight.current = false;
      if (!silent) setLoading(false);
    }
  }, [orderId, customerId, order]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    if (!orderId) return undefined;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') load(true);
    };
    const timer = window.setInterval(refreshWhenVisible, 12000);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [load, orderId]);

  const handleSend = async (notificationId) => {
    setSendingId(notificationId);
    setError('');
    try {
      const updated = normalizeNotification(await sendNotification(notificationId));
      setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setSendingId('');
    }
  };

  return (
    <Box className="notification-history-card">
      <Box className="notification-history-header">
        <Box className="notification-history-title">
          <NotificationsNoneOutlinedIcon />
          <Typography>Notifications</Typography>
        </Box>
        <Button size="small" startIcon={<RefreshIcon />} disabled={loading || !orderId} onClick={load}>Refresh</Button>
      </Box>

      {loading && <Box className="notification-loading"><CircularProgress size={18} /><Typography>Loading notifications...</Typography></Box>}
      {error && <Box className="notification-unavailable" role="status"><Typography>{error}</Typography><Button size="small" disabled={loading} onClick={load}>Try again</Button></Box>}
      {!loading && !error && !sortedNotifications.length && <Typography className="notification-empty">No notifications found for this order.</Typography>}

      <Box className="notification-list">
        {sortedNotifications.map((savedNotification) => {
          const notification = visibleNotification(savedNotification);
          return (
          <Box className="notification-row" key={notification.id}>
            <Box className="notification-row-main">
              <Box className="notification-row-top">
                <Typography className="notification-subject">{notification.subject}</Typography>
                <Chip size="small" color={statusColor[notification.status] || 'default'} label={notification.status} />
              </Box>
              <Typography className="notification-message">{notificationPreview(notification)}</Typography>
              <Typography className="notification-meta">{notification.channel} {notification.recipient ? `to ${notification.recipient}` : 'to customer'} - {formatDate(notification.sentAt || notification.createdAt, formatDateTime)}</Typography>
            </Box>
            {notification.status === 'PENDING' && (
              <Button
                size="small"
                variant="outlined"
                startIcon={sendingId === notification.id ? <CircularProgress size={14} /> : <SendOutlinedIcon />}
                disabled={Boolean(sendingId)}
                onClick={() => handleSend(notification.id)}
              >
                Send
              </Button>
            )}
          </Box>
        );})}
      </Box>
    </Box>
  );
};

export default NotificationHistoryPanel;
