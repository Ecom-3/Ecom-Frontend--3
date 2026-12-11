import { Alert, Box, Chip, CircularProgress, Typography } from '@mui/material';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const statusColor = (status) => ({ DELIVERED: 'success', PAID: 'success', SUCCESS: 'success', CANCELLED: 'error', FAILED: 'error', CREATED: 'info', PENDING: 'warning' }[String(status || '').toUpperCase()] || 'default');

export default function AdminCustomerDetails({ customer, orders = [], addresses = [], reviews = [], loading = false, error = '', addressError = '', reviewsError = '' }) {
  const totalSpend = orders.reduce((sum, order) => sum + (Number(order.totalAmount ?? order.total) || 0), 0);
  const delivered = orders.filter((order) => String(order.status).toUpperCase() === 'DELIVERED').length;
  const pending = orders.filter((order) => ['CREATED', 'CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(String(order.status).toUpperCase())).length;

  return <Box sx={{ gridColumn: '1 / -1', display: 'grid', gap: 2 }}>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
      {[
        ['Customer ID', customer.id], ['Full name', customer.name], ['Username', customer.username],
        ['Email', customer.email], ['Phone', customer.phone], ['Registered', dateLabel(customer.createdAt)],
      ].map(([label, value]) => <Box key={label} sx={{ p: 1.25, border: '1px solid #e2e8f0', borderRadius: 1.5 }}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{value || 'Not available'}</Typography></Box>)}
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 1 }}>
      {[
        ['Total orders', loading ? '…' : error ? 'Unavailable' : orders.length],
        ['Total spend', loading ? '…' : error ? 'Unavailable' : money(totalSpend)],
        ['Delivered', loading ? '…' : error ? 'Unavailable' : delivered],
        ['In progress', loading ? '…' : error ? 'Unavailable' : pending],
      ].map(([label, value]) => <Box key={label} sx={{ p: 1.25, bgcolor: '#f5faf7', border: '1px solid #e1eee7', borderRadius: 1.5 }}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography fontSize={18} fontWeight={800}>{value}</Typography></Box>)}
    </Box>
    <Box>
      <Typography fontWeight={800} mb={1}>Saved addresses</Typography>
      {addressError && <Alert severity="warning">Saved addresses could not be loaded: {addressError}</Alert>}
      {!addressError && !addresses.length && <Typography color="text.secondary">No saved addresses.</Typography>}
      {!!addresses.length && <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>{addresses.map((address) => <Box key={address.id} sx={{ p: 1.25, border: '1px solid #e2e8f0', borderRadius: 1.5 }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: .5 }}><Typography fontWeight={750}>{address.type || 'Address'}</Typography>{address.defaultAddress && <Chip size="small" color="success" label="Default" />}</Box><Typography variant="body2">{[address.houseNumber, address.floor, address.street, address.landmark, address.address, address.city, address.state, address.pincode].filter(Boolean).join(', ') || 'Address details unavailable'}</Typography><Typography variant="caption" color="text.secondary">Phone: {address.phone || 'Not available'}</Typography></Box>)}</Box>}
    </Box>
    <Box>
      <Typography fontWeight={800} mb={1}>Reviews</Typography>
      {reviewsError && <Alert severity="warning">Reviews could not be loaded: {reviewsError}</Alert>}
      {!reviewsError && !reviews.length && <Typography color="text.secondary">No reviews submitted.</Typography>}
      {!!reviews.length && reviews.map((review) => <Box key={review.id} sx={{ p: 1.2, mb: .8, border: '1px solid #e2e8f0', borderRadius: 1.5 }}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}><Typography fontWeight={750}>{review.productName || 'Product review'}</Typography><Chip size="small" label={`${review.rating || 0}/5`} /><Chip size="small" color={statusColor(review.status)} label={review.status || 'Unknown'} /><Typography variant="caption" color="text.secondary">{dateLabel(review.createdAt)}</Typography></Box><Typography variant="body2" sx={{ mt: .7, whiteSpace: 'pre-wrap' }}>{review.comment || 'No written comment.'}</Typography></Box>)}
    </Box>
    <Box>
      <Typography fontWeight={800} mb={1}>Order history</Typography>
      {loading && <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}><CircularProgress size={18} /><Typography color="text.secondary">Loading customer orders…</Typography></Box>}
      {error && <Alert severity="warning">Order history could not be loaded: {error}</Alert>}
      {!loading && !error && !orders.length && <Typography color="text.secondary">This customer has no orders.</Typography>}
      {!loading && !error && orders.map((order) => <Box key={order.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: '1.1fr 1fr .8fr .8fr' }, alignItems: 'center', gap: 1, p: 1.1, borderBottom: '1px solid #e8eeeb' }}>
        <Box><Typography fontWeight={700}>{order.orderNumber || order.id}</Typography><Typography variant="caption" color="text.secondary">{dateLabel(order.createdAt)} · {order.items?.length || 0} items</Typography></Box>
        <Typography variant="body2">{money(order.totalAmount ?? order.total)}</Typography>
        <Chip size="small" label={order.status || 'Unknown'} color={statusColor(order.status)} />
        <Chip size="small" variant="outlined" label={`Payment: ${order.paymentStatus || 'Unknown'}`} color={statusColor(order.paymentStatus)} />
      </Box>)}
    </Box>
  </Box>;
}
