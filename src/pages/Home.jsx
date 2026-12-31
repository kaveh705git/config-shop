import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { supabase } from '../supabaseClient'

export default function Home() {
  const { user, isAdmin, signOut } = useAuth()
  const { addToCart, count } = useCart()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPlans()
  }, [])

  async function fetchPlans() {
    setLoading(true)
    const { data, error } = await supabase
      .from('plans')
      .select('*')
      .eq('is_active', true)
      .order('price_toman', { ascending: true })

    if (!error && data) setPlans(data)
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto">
        {/* هدر */}
        <header className="flex flex-wrap items-center justify-between gap-3 mb-10">
          <h1 className="text-3xl font-bold text-white">فروشگاه کانفیگ</h1>

          <div className="flex flex-wrap items-center gap-3">
            {user && (
              <Link
                to="/cart"
                className="relative bg-slate-800 hover:bg-slate-700 text-white text-sm px-4 py-2 rounded-lg transition border border-slate-700"
              >
                🛒 سبد خرید
                {count > 0 && (
                  <span className="absolute -top-2 -right-2 bg-sky-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {count}
                  </span>
                )}
              </Link>
            )}

            {user && (
              <Link
                to="/account"
                className="bg-slate-800 hover:bg-slate-700 text-white text-sm px-4 py-2 rounded-lg transition border border-slate-700"
              >
                👤 حساب من
              </Link>
            )}

            {user ? (
              <>
                {isAdmin && (
                  <>
                    <span className="bg-amber-500/20 text-amber-300 text-xs px-3 py-1 rounded-full">
                      مدیر
                    </span>
                    <Link
                      to="/admin"
                      className="bg-amber-600 hover:bg-amber-500 text-white text-sm px-4 py-2 rounded-lg transition"
                    >
                      پنل مدیر
                    </Link>
                  </>
                )}
                <span className="text-slate-300 text-sm hidden sm:block">
                  {user.email}
                </span>
                <button
                  onClick={signOut}
                  className="bg-red-600 hover:bg-red-500 text-white text-sm px-4 py-2 rounded-lg transition"
                >
                  خروج
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="bg-sky-600 hover:bg-sky-500 text-white text-sm px-4 py-2 rounded-lg transition"
                >
                  ورود
                </Link>
                <Link
                  to="/register"
                  className="bg-slate-700 hover:bg-slate-600 text-white text-sm px-4 py-2 rounded-lg transition"
                >
                  ثبت‌نام
                </Link>
              </>
            )}
          </div>
        </header>

        {/* بخش معرفی */}
        <section className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            اشتراک پرسرعت، امن و پایدار
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            کانفیگ‌های اختصاصی با کیفیت بالا، تحویل فوری پس از تأیید پرداخت و پشتیبانی کامل.
          </p>
        </section>

        {/* لیست بسته‌ها */}
        {loading ? (
          <div className="text-center text-slate-400 py-20">
            در حال بارگذاری بسته‌ها...
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center text-slate-400 py-20">
            هنوز بسته‌ای ثبت نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="bg-slate-800/60 backdrop-blur rounded-2xl p-6 border border-slate-700 hover:border-sky-500/50 transition flex flex-col"
              >
                <h3 className="text-xl font-bold text-white mb-2">
                  {plan.name}
                </h3>
                {plan.description && (
                  <p className="text-slate-400 text-sm mb-4">
                    {plan.description}
                  </p>
                )}

                <div className="text-3xl font-bold text-sky-400 mb-4">
                  {plan.price_toman.toLocaleString('fa-IR')}
                  <span className="text-sm text-slate-400 font-normal mr-1">
                    تومان
                  </span>
                </div>

                <ul className="space-y-2 text-slate-300 text-sm mb-6 flex-1">
                  <li>⏱ مدت: {plan.duration_days} روز</li>
                  <li>📊 حجم: {plan.traffic_gb} گیگابایت</li>
                </ul>

                <button
                  disabled={!user}
                  onClick={() => addToCart(plan)}
                  className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium rounded-lg py-2.5 transition"
                >
                  {user ? 'افزودن به سبد خرید' : 'برای خرید وارد شوید'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}