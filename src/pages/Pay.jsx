import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../contexts/AuthContext'

export default function Pay() {
  const { orderId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [order, setOrder] = useState(null)
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchOrder()
  }, [orderId])

  async function fetchOrder() {
    setLoading(true)

    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderError || !orderData) {
      setError('سفارش یافت نشد')
      setLoading(false)
      return
    }

    if (orderData.user_id !== user.id) {
      setError('این سفارش متعلق به شما نیست')
      setLoading(false)
      return
    }

    setOrder(orderData)

    const { data: planData } = await supabase
      .from('plans')
      .select('*')
      .eq('id', orderData.plan_id)
      .single()

    if (planData) setPlan(planData)
    setLoading(false)
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')

    // اعتبارسنجی ساده
    if (!file.type.startsWith('image/')) {
      setError('لطفاً فقط تصویر رسید آپلود کنید')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم فایل نباید بیشتر از ۵ مگابایت باشد')
      return
    }

    setUploading(true)

    // مسیر فایل: receipts/{user_id}/{order_id}.{ext}
    const ext = file.name.split('.').pop()
    const filePath = `${user.id}/${orderId}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, file, { upsert: true })

    if (uploadError) {
      setError('خطا در آپلود: ' + uploadError.message)
      setUploading(false)
      return
    }

    // به‌روزرسانی سفارش
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        receipt_url: filePath,
        status: 'pending_review',
      })
      .eq('id', orderId)

    if (updateError) {
      setError('خطا در ثبت وضعیت: ' + updateError.message)
      setUploading(false)
      return
    }

    setUploading(false)
    setSuccess(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        در حال بارگذاری...
      </div>
    )
  }

  if (error && !order) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center max-w-md">
          <p className="text-red-400 mb-4">{error}</p>
          <Link to="/" className="text-sky-400 hover:text-sky-300">
            بازگشت به فروشگاه
          </Link>
        </div>
      </div>
    )
  }

  // اگر قبلاً رسید آپلود شده
  if (order.status === 'pending_review' || success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center max-w-md">
          <div className="text-5xl mb-4">⏳</div>
          <h1 className="text-xl font-bold text-white mb-2">
            رسید شما در حال بررسی است
          </h1>
          <p className="text-slate-400 text-sm mb-6">
            پس از تأیید مدیر، کانفیگ شما در حساب کاربری‌تان قابل مشاهده خواهد بود.
          </p>
          <button
            onClick={() => navigate('/')}
            className="bg-sky-600 hover:bg-sky-500 text-white px-5 py-2 rounded-lg transition"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    )
  }

  // اگر قبلاً تحویل شده
  if (order.status === 'delivered') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-slate-800/60 rounded-xl p-8 border border-slate-700 text-center max-w-md">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-xl font-bold text-white mb-2">
            این سفارش قبلاً تحویل شده است
          </h1>
          <button
            onClick={() => navigate('/')}
            className="mt-4 bg-sky-600 hover:bg-sky-500 text-white px-5 py-2 rounded-lg transition"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">پرداخت سفارش</h1>
          <Link to="/cart" className="text-sky-400 hover:text-sky-300 text-sm">
            ← بازگشت به سبد
          </Link>
        </header>

        {/* خلاصه سفارش */}
        <div className="bg-slate-800/60 rounded-xl p-6 border border-slate-700 mb-6">
          <h2 className="text-white font-bold mb-4">خلاصه سفارش</h2>
          {plan && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">بسته:</span>
                <span className="text-white">{plan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">مدت:</span>
                <span className="text-white">{plan.duration_days} روز</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">حجم:</span>
                <span className="text-white">{plan.traffic_gb} گیگابایت</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-medium">مبلغ قابل پرداخت:</span>
                <span className="text-sky-400 font-bold text-lg">
                  {plan.price_toman.toLocaleString('fa-IR')} تومان
                </span>
              </div>
            </div>
          )}
        </div>

        {/* اطلاعات کارت‌به‌کارت */}
        <div className="bg-slate-800/60 rounded-xl p-6 border border-slate-700 mb-6">
          <h2 className="text-white font-bold mb-4">پرداخت کارت‌به‌کارت</h2>
          <p className="text-slate-400 text-sm mb-4">
            لطفاً مبلغ را به کارت زیر واریز کنید و سپس تصویر رسید را بارگذاری نمایید:
          </p>

          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700 mb-2">
            <p className="text-slate-400 text-xs mb-1">شماره کارت</p>
            <p className="text-white text-lg font-mono tracking-wider" dir="ltr">
              6037-9977-1234-5678
            </p>
          </div>
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-xs mb-1">به نام</p>
            <p className="text-white">نام صاحب کارت شما</p>
          </div>
          <p className="text-amber-400 text-xs mt-3">
            ⚠️ این اطلاعات نمونه است — در مرحله ۷ آن‌ها را با اطلاعات واقعی جایگزین می‌کنیم.
          </p>
        </div>

        {/* آپلود رسید */}
        <div className="bg-slate-800/60 rounded-xl p-6 border border-slate-700">
          <h2 className="text-white font-bold mb-4">بارگذاری رسید پرداخت</h2>

          {error && (
            <div className="bg-red-500/20 border border-red-500/40 text-red-300 text-sm rounded-lg p-3 mb-4">
              {error}
            </div>
          )}

          <label className="block">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
              id="receipt-input"
            />
            <label
              htmlFor="receipt-input"
              className={`block w-full border-2 border-dashed border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-sky-500 transition ${
                uploading ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <div className="text-4xl mb-2">📷</div>
              <p className="text-slate-300 font-medium">
                {uploading ? 'در حال آپلود...' : 'کلیک کنید و تصویر رسید را انتخاب کنید'}
              </p>
              <p className="text-slate-500 text-xs mt-2">
                فرمت‌های مجاز: JPG, PNG — حداکثر ۵ مگابایت
              </p>
            </label>
          </label>
        </div>
      </div>
    </div>
  )
}