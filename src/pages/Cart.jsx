import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../supabaseClient'

export default function Cart() {
  const { items, removeFromCart, clearCart, total } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCheckout() {
    setError('')
    if (items.length === 0) {
      setError('سبد خرید خالی است')
      return
    }

    setLoading(true)

    // برای هر آیتم یک سفارش بساز
    const ordersToCreate = items.map((item) => ({
      user_id: user.id,
      plan_id: item.plan.id,
      status: 'pending_payment',
    }))

    const { data, error } = await supabase
      .from('orders')
      .insert(ordersToCreate)
      .select()

    setLoading(false)

    if (error) {
      setError('خطا در ثبت سفارش: ' + error.message)
      return
    }

    // سبد را خالی کن
    clearCart()

    // برو به صفحه پرداخت (اولین سفارش را نشان می‌دهیم)
    if (data && data.length > 0) {
      navigate(`/pay/${data[0].id}`)
    }
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-3xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">سبد خرید</h1>
          <Link to="/" className="text-sky-400 hover:text-sky-300 text-sm">
            ← بازگشت به فروشگاه
          </Link>
        </header>

        {items.length === 0 ? (
          <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center">
            <p className="text-slate-400 mb-4">سبد خرید شما خالی است.</p>
            <Link
              to="/"
              className="inline-block bg-sky-600 hover:bg-sky-500 text-white px-5 py-2 rounded-lg transition"
            >
              مشاهده بسته‌ها
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {items.map((item) => (
                <div
                  key={item.plan.id}
                  className="bg-slate-800/60 rounded-xl p-4 border border-slate-700 flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-white font-medium">{item.plan.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">
                      {item.plan.duration_days} روز — {item.plan.traffic_gb} گیگ
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sky-400 font-bold">
                      {item.plan.price_toman.toLocaleString('fa-IR')} تومان
                    </span>
                    <button
                      onClick={() => removeFromCart(item.plan.id)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-800/60 rounded-xl p-6 border border-slate-700">
              {error && (
                <div className="bg-red-500/20 border border-red-500/40 text-red-300 text-sm rounded-lg p-3 mb-4">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between mb-4">
                <span className="text-slate-300">مبلغ قابل پرداخت:</span>
                <span className="text-2xl font-bold text-sky-400">
                  {total.toLocaleString('fa-IR')} تومان
                </span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={loading}
                className="w-full bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium rounded-lg py-3 transition"
              >
                {loading ? 'در حال ثبت سفارش...' : 'ثبت سفارش و ادامه پرداخت'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}