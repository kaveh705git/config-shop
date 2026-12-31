import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../contexts/AuthContext'

export default function Account() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchOrders()
  }, [user])

  async function fetchOrders() {
    setLoading(true)
    const { data, error } = await supabase
      .from('orders')
      .select('*, plans(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (!error && data) setOrders(data)
    setLoading(false)
  }

  async function fetchConfigForOrder(orderId) {
    // کانفیگ را از طریق RPC یا join نمی‌توانیم مستقیم بخوانیم
    // چون configs RLS ندارد برای کاربر. پس یک RPC می‌سازیم.
    const { data, error } = await supabase.rpc('get_my_config', {
      order_id_param: orderId,
    })
    if (error || !data) return null
    return data
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">حساب کاربری من</h1>
          <Link to="/" className="text-sky-400 hover:text-sky-300 text-sm">
            ← بازگشت به فروشگاه
          </Link>
        </header>

        {loading ? (
          <div className="text-center text-slate-400 py-20">در حال بارگذاری...</div>
        ) : orders.length === 0 ? (
          <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center text-slate-400">
            هنوز سفارشی ثبت نکرده‌اید.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} fetchConfig={fetchConfigForOrder} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function OrderCard({ order, fetchConfig }) {
  const [config, setConfig] = useState(null)
  const [loadingConfig, setLoadingConfig] = useState(false)

  useEffect(() => {
    if (order.status === 'delivered') {
      loadConfig()
    }
  }, [order.status])

  async function loadConfig() {
    setLoadingConfig(true)
    const c = await fetchConfig(order.id)
    setConfig(c)
    setLoadingConfig(false)
  }

  const statusLabels = {
    pending_payment: 'در انتظار پرداخت',
    pending_review: 'در انتظار بررسی رسید',
    verified: 'تأیید شده — در حال تخصیص',
    delivered: 'تحویل شده',
    rejected: 'رد شده',
  }

  return (
    <div className="bg-slate-800/60 rounded-xl p-5 border border-slate-700">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-white font-medium">{order.plans?.name}</h3>
          <p className="text-slate-400 text-sm">
            {order.plans?.duration_days} روز — {order.plans?.traffic_gb} گیگ
          </p>
          <p className="text-slate-500 text-xs mt-1">
            تاریخ: {new Date(order.created_at).toLocaleString('fa-IR')}
          </p>
        </div>
        <span className={`text-xs px-3 py-1 rounded-full ${
          order.status === 'delivered' ? 'bg-green-500/20 text-green-300' :
          order.status === 'rejected' ? 'bg-red-500/20 text-red-300' :
          'bg-amber-500/20 text-amber-300'
        }`}>
          {statusLabels[order.status] || order.status}
        </span>
      </div>

      {order.status === 'delivered' && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          {loadingConfig ? (
            <p className="text-slate-400 text-sm">در حال بارگذاری کانفیگ...</p>
          ) : config ? (
            <div>
              <p className="text-slate-400 text-sm mb-2">کانفیگ شما:</p>
              <div className="bg-slate-900 rounded-lg p-3 border border-slate-700">
                <code className="text-green-300 text-xs break-all" dir="ltr">
                  {config}
                </code>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(config)
                }}
                className="mt-2 bg-sky-600 hover:bg-sky-500 text-white text-xs px-3 py-1.5 rounded-lg transition"
              >
                📋 کپی کانفیگ
              </button>
            </div>
          ) : (
            <p className="text-red-400 text-sm">کانفیگ یافت نشد</p>
          )}
        </div>
      )}
    </div>
  )
}