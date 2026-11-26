'use client';

import { createClient } from '@/lib/supabase';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from './useAuth';

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
    stock: number;
  };
}

export interface Cart {
  id: string;
  user_id: string;
  items: CartItem[];
  total_items: number;
  total_amount: number;
}

export function useCart() {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(null);
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();

      // Get or create cart
      let { data: cartData } = await supabase
        .from('CARTS')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!cartData) {
        const { data: newCart, error: createError } = await supabase
          .from('CARTS')
          .insert({ user_id: user.id })
          .select('id')
          .single();

        if (createError) throw createError;
        cartData = newCart;
      }

      // Fetch cart items with product details
      const { data: items, error: itemsError } = await supabase
        .from('CART_ITEMS')
        .select(`
          id,
          product_id,
          quantity,
          created_at,
          product:PRODUCTS!inner (
            id,
            name,
            price,
            image_url,
            stock
          )
        `)
        .eq('cart_id', cartData.id);

      if (itemsError) throw itemsError;

      // Transform the data to match CartItem type (product is an array due to Supabase join)
      const cartItems: CartItem[] = (items || []).map(item => ({
        ...item,
        product: item.product[0],
      }));
      const total_items = cartItems.reduce((sum, item) => sum + item.quantity, 0);
      const total_amount = cartItems.reduce((sum, item) => sum + item.quantity * item.product.price, 0);

      setCart({
        id: cartData.id,
        user_id: user.id,
        items: cartItems,
        total_items,
        total_amount,
      });
      setError(null);
    } catch (err) {
      console.error('Failed to fetch cart:', err);
      setError('Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchCart();
    }
  }, [fetchCart, authLoading]);

  const addItem = async (productId: string, quantity: number = 1) => {
    if (!user) throw new Error('Please log in to add items to cart');

    const supabase = createClient();

    // Get or create cart
    let { data: cartData } = await supabase
      .from('CARTS')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cartData) {
      const { data: newCart, error: createError } = await supabase
        .from('CARTS')
        .insert({ user_id: user.id })
        .select('id')
        .single();

      if (createError) throw createError;
      cartData = newCart;
    }

    // Check if item already exists in cart
    const { data: existingItem } = await supabase
      .from('CART_ITEMS')
      .select('id, quantity')
      .eq('cart_id', cartData.id)
      .eq('product_id', productId)
      .single();

    if (existingItem) {
      // Update quantity
      const { error } = await supabase
        .from('CART_ITEMS')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id);

      if (error) throw error;
    } else {
      // Add new item
      const { error } = await supabase
        .from('CART_ITEMS')
        .insert({
          cart_id: cartData.id,
          product_id: productId,
          quantity,
        });

      if (error) throw error;
    }

    // Record interaction
    await recordInteraction(user.id, productId, 'add_to_cart');

    await fetchCart();
  };

  const removeItem = async (itemId: string) => {
    if (!user) throw new Error('Please log in');

    const supabase = createClient();

    const { error } = await supabase
      .from('CART_ITEMS')
      .delete()
      .eq('id', itemId);

    if (error) throw error;

    await fetchCart();
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    if (!user) throw new Error('Please log in');

    if (quantity <= 0) {
      await removeItem(itemId);
      return;
    }

    const supabase = createClient();

    const { error } = await supabase
      .from('CART_ITEMS')
      .update({ quantity })
      .eq('id', itemId);

    if (error) throw error;

    await fetchCart();
  };

  const clearCart = async () => {
    if (!user || !cart) return;

    const supabase = createClient();

    const { error } = await supabase
      .from('CART_ITEMS')
      .delete()
      .eq('cart_id', cart.id);

    if (error) throw error;

    setCart({ ...cart, items: [], total_items: 0, total_amount: 0 });
  };

  return {
    cart,
    loading: loading || authLoading,
    error,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    refresh: fetchCart,
  };
}

async function recordInteraction(userId: string, productId: string, interactionType: string) {
  try {
    const supabase = createClient();
    await supabase.from('INTERACTIONS').insert({
      user_id: userId,
      product_id: productId,
      interaction_type: interactionType,
    });
  } catch (err) {
    console.error('Failed to record interaction:', err);
  }
}

export function useCartCount() {
  const { cart, loading } = useCart();
  return {
    count: cart?.total_items ?? 0,
    loading,
  };
}