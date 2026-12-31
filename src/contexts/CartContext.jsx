import { createContext, useContext, useState, useEffect } from 'react'

const CartContext = createContext({})

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cart')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items))
  }, [items])

  function addToCart(plan) {
    setItems((prev) => {
      const exists = prev.find((i) => i.plan.id === plan.id)
      if (exists) return prev
      return [...prev, { plan, quantity: 1 }]
    })
  }

  function removeFromCart(planId) {
    setItems((prev) => prev.filter((i) => i.plan.id !== planId))
  }

  function clearCart() {
    setItems([])
  }

  const total = items.reduce((sum, i) => sum + i.plan.price_toman * i.quantity, 0)
  const count = items.length

  return (
    <CartContext.Provider
      value={{ items, addToCart, removeFromCart, clearCart, total, count }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}