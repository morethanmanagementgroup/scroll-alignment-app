'use client'
import { useEffect } from 'react'
import { cart } from '@/lib/commerce/cart'
export default function ClearCart() { useEffect(() => { cart.clear() }, []); return null }
