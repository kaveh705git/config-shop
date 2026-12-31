import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../contexts/AuthContext'

export default function Admin() {
  const { isAdmin } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [processingId, setProcessingId] = useState(null)
  const [receiptUrls, setReceiptUrls] = useState({})

  useEffect(() => {
    if (isAdmin) fetchOrders()
  }, [isAdmin])

  async function fetchOrders() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('orders')
      .select('*, plans(*)')
      .in('status', ['pending_review', 'pending_payment'])
      .order('created_at', { ascending: false })

    if (error) {
      setError('خطا در دریافت سفارش‌ها: ' + error.message)
      setLoading(false)
      return
    }

    const ordersWithEmail = await Promise.all(
      (data || []).map(async (order) => {
        const { data: email } = await supabase.rpc('get_order_user_email', {
          order_user_id: order.user_id,
        })
        return { ...order, user_email: email || 'نامشخص' }
      })
    )

    setOrders(ordersWithEmail)

    const urls = {}
    for (const order of ordersWithEmail) {
      if (order.receipt_url) {
        const { data: signed } = await supabase.storage
          .from('receipts')
          .createSignedUrl(order.receipt_url, 3600)
        if (signed?.signedUrl) urls[order.id] = signed.signedUrl
      }
    }
    setReceiptUrls(urls)

    setLoading(false)
  }

  async function approveOrder(orderId) {
    setProcessingId(orderId)
    setError('')

    const { error } = await supabase.rpc('approve_order_and_assign_config', {
      order_id: orderId,
    })

    if (error) {
      setError('خطا در تأیید: ' + error.message)
    } else {
      await fetchOrders()
    }
    setProcessingId(null)
  }

  async function rejectOrder(orderId) {
    setProcessingId(orderId)
    setError('')

    const { error } = await supabase
      .from('orders')
      .update({ status: 'rejected' })
      .eq('id', orderId)

    if (error) {
      setError('خطا در رد: ' + error.message)
    } else {
      await fetchOrders()
    }
    setProcessingId(null)
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center max-w-md">
          <p className="text-red-400 mb-4">شما به این صفحه دسترسی ندارید.</p>
          <Link to="/" className="text-sky-400 hover:text-sky-300">
            بازگشت به فروشگاه
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">پنل مدیر</h1>
          <Link to="/" className="text-sky-400 hover:text-sky-300 text-sm">
            ← بازگشت به فروشگاه
          </Link>
        </header>

        {error && (
          <div className="bg-red-500/20 border border-red-500/40 text-red-300 text-sm rounded-lg p-3 mb-4">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center text-slate-400 py-20">در حال بارگذاری...</div>
        ) : orders.length === 0 ? (
          <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center text-slate-400">
            هیچ سفارشی در انتظار بررسی نیست.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-slate-800/60 rounded-xl p-5 border border-slate-700"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div className="space-y-1 text-sm">
                    <p className="text-white font-medium">
                      {order.plans?.name || 'بسته ناشناخته'}
                    </p>
                    <p className="text-slate-400">
                      کاربر: {order.user_email}
                    </p>
                    <p className="text-slate-400">
                      مبلغ: {order.plans?.price_toman?.toLocaleString('fa-IR')} تومان
                    </p>
                    <p className="text-slate-500 text-xs">
                      تاریخ: {new Date(order.created_at).toLocaleString('fa-IR')}
                    </p>
                    <p className="text-xs">
                      وضعیت:{' '}
                      <span className="text-amber-400">
                        {order.status === 'pending_review'
                          ? 'در انتظار بررسی'
                          : 'در انتظار پرداخت'}
                      </span>
                    </p>
                  </div>

                  {receiptUrls[order.id] && (
                    <a
                      href={receiptUrls[order.id]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <img
                        src={receiptUrls[order.id]}
                        alt="رسید"
                        className="w-32 h-32 object-cover rounded-lg border border-slate-600 hover:border-sky-500 transition"
                      />
                    </a>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => approveOrder(order.id)}
                    disabled={processingId === order.id}
                    className="bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition"
                  >
                    {processingId === order.id ? '...' : '✓ تأیید'}
                  </button>
                  <button
                    onClick={() => rejectOrder(order.id)}
                    disabled={processingId === order.id}
                    className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition"
                  >
                    ✗ رد
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}