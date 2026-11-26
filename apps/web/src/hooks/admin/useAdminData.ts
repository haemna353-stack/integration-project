'use server';

import { createAdminClient } from '@/lib/supabase-server';
import fs from 'fs/promises';
import path from 'path';
export interface KPIs {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
}

export interface TopProduct {
  id: string;
  name: string;
  viewCount: number;
  purchaseCount: number;
  revenue: number;
}

export interface InteractionBreakdown {
  type: string;
  count: number;
}

export interface AIPerfMetrics {
  precisionAt10: number;
  ndcgAt10: number;
  coverage: number;
  nUsersEvaluated: number;
  alphaUsed: number;
}

export interface RecentOrder {
  id: string;
  user_id: string;
  total_amount: number;
  status: string;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

export async function getKPIs(): Promise<KPIs> {
  const supabase = createAdminClient();
  
  const [usersRes, productsRes, ordersRes] = await Promise.all([
    supabase.from('USERS').select('id', { count: 'exact', head: true }),
    supabase.from('PRODUCTS').select('id', { count: 'exact', head: true }),
    supabase.from('ORDERS').select('total_amount', { count: 'exact', head: false }),
  ]);

  let totalRevenue = 0;
  if (ordersRes.data) {
    totalRevenue = ordersRes.data.reduce((sum, order) => sum + (order.total_amount || 0), 0);
  }

  return {
    totalUsers: usersRes.count || 0,
    totalProducts: productsRes.count || 0,
    totalOrders: ordersRes.count || 0,
    totalRevenue,
  };
}

export async function getTopProducts(limit: number = 10): Promise<TopProduct[]> {
  const supabase = createAdminClient();
  
  // Get products with interaction counts
  const { data: products } = await supabase
    .from('PRODUCTS')
    .select('id, name, price');
  
  if (!products) return [];
  
  // Get interaction counts per product
  const { data: interactions } = await supabase
    .from('INTERACTIONS')
    .select('product_id, interaction_type');
  
  // Get order items for purchase counts
  const { data: orderItems } = await supabase
    .from('ORDER_ITEMS')
    .select('product_id, quantity, unit_price');
  
  const viewCounts = new Map<string, number>();
  const purchaseCounts = new Map<string, number>();
  const revenueMap = new Map<string, number>();
  
  if (interactions) {
    interactions.forEach((i) => {
      if (i.interaction_type === 'view') {
        viewCounts.set(i.product_id, (viewCounts.get(i.product_id) || 0) + 1);
      }
    });
  }
  
  if (orderItems) {
    orderItems.forEach((oi) => {
      purchaseCounts.set(oi.product_id, (purchaseCounts.get(oi.product_id) || 0) + oi.quantity);
      revenueMap.set(oi.product_id, (revenueMap.get(oi.product_id) || 0) + oi.quantity * oi.unit_price);
    });
  }
  
  const topProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    viewCount: viewCounts.get(p.id) || 0,
    purchaseCount: purchaseCounts.get(p.id) || 0,
    revenue: revenueMap.get(p.id) || 0,
  }));
  
  // Sort by view count + purchase count
  topProducts.sort((a, b) => (b.viewCount + b.purchaseCount) - (a.viewCount + a.purchaseCount));
  
  return topProducts.slice(0, limit);
}

export async function getInteractionBreakdown(): Promise<InteractionBreakdown[]> {
  const supabase = createAdminClient();
  
  const { data: interactions } = await supabase
    .from('INTERACTIONS')
    .select('interaction_type');
  
  if (!interactions) return [];
  
  const counts = new Map<string, number>();
  interactions.forEach((i) => {
    counts.set(i.interaction_type, (counts.get(i.interaction_type) || 0) + 1);
  });
  
  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getAIPerfMetrics(): Promise<AIPerfMetrics> {
  // Read from evaluation metrics file
  try {
    const metricsPath = path.join(process.cwd(), 'data-pipeline/models/evaluation/metrics.json');
    const content = await fs.readFile(metricsPath, 'utf-8');
    const metrics = JSON.parse(content);
    
    const hybrid = metrics.hybrid || {};
    
    return {
      precisionAt10: hybrid['precision@10'] || 0,
      ndcgAt10: hybrid['ndcg@10'] || 0,
      coverage: hybrid['coverage'] || 0,
      nUsersEvaluated: hybrid['n_users_evaluated'] || 0,
      alphaUsed: metrics.alpha_used || 0,
    };
  } catch {
    return {
      precisionAt10: 0,
      ndcgAt10: 0,
      coverage: 0,
      nUsersEvaluated: 0,
      alphaUsed: 0,
    };
  }
}

export async function getRecentOrders(limit: number = 10): Promise<RecentOrder[]> {
  const supabase = createAdminClient();
  
  const { data: orders } = await supabase
    .from('ORDERS')
    .select(`
      id,
      user_id,
      total_amount,
      status,
      created_at,
      USERS:user_id (email, full_name)
    `)
    .order('created_at', { ascending: false })
    .limit(limit);
  
  if (!orders) return [];
  
  return orders.map((o: { id: string; user_id: string; total_amount: number; status: string; created_at: string; USERS?: Array<{ email?: string; full_name?: string }> }) => ({
    id: o.id,
    user_id: o.user_id,
    total_amount: o.total_amount,
    status: o.status,
    created_at: o.created_at,
    user_email: o.USERS?.[0]?.email,
    user_name: o.USERS?.[0]?.full_name,
  }));
}

export async function updateOrderStatus(orderId: string, status: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient();
  
  const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return { success: false, error: 'Invalid status' };
  }
  
  const { error } = await supabase
    .from('ORDERS')
    .update({ status })
    .eq('id', orderId);
  
  if (error) {
    return { success: false, error: error.message };
  }
  
  return { success: true };
}

export async function toggleUserRole(userId: string): Promise<{ success: boolean; error?: string; newRole?: string }> {
  const supabase = createAdminClient();
  
  // Get current role
  const { data: user, error: fetchError } = await supabase
    .from('USERS')
    .select('role')
    .eq('id', userId)
    .single();
  
  if (fetchError || !user) {
    return { success: false, error: fetchError?.message || 'User not found' };
  }
  
  const newRole = user.role === 'admin' ? 'client' : 'admin';
  
  const { error } = await supabase
    .from('USERS')
    .update({ role: newRole })
    .eq('id', userId);
  
  if (error) {
    return { success: false, error: error.message };
  }
  
  return { success: true, newRole };
}

export async function createProduct(product: {
  name: string;
  description: string;
  price: number;
  category_id: string;
  stock: number;
  image_url?: string;
}): Promise<{ success: boolean; error?: string; product?: { id: string; name: string; description: string | null; price: number; category_id: string; image_url: string | null; stock: number; created_at: string } }> {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from('PRODUCTS')
    .insert({
      ...product,
      created_at: new Date().toISOString(),
    })
    .select()
    .single();
  
  if (error) {
    return { success: false, error: error.message };
  }
  
  return { success: true, product: data };
}

export async function updateProduct(productId: string, updates: {
  name?: string;
  description?: string;
  price?: number;
  category_id?: string;
  stock?: number;
  image_url?: string;
}): Promise<{ success: boolean; error?: string; product?: { id: string; name: string; description: string | null; price: number; category_id: string; image_url: string | null; stock: number; created_at: string } }> {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from('PRODUCTS')
    .update(updates)
    .eq('id', productId)
    .select()
    .single();
  
  if (error) {
    return { success: false, error: error.message };
  }
  
  return { success: true, product: data };
}

export async function deleteProduct(productId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient();
  
  const { error } = await supabase
    .from('PRODUCTS')
    .delete()
    .eq('id', productId);
  
  if (error) {
    return { success: false, error: error.message };
  }
  
  return { success: true };
}

export async function getCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = createAdminClient();
  
  const { data } = await supabase
    .from('CATEGORIES')
    .select('id, name')
    .order('name');
  
  return data || [];
}

export async function getInteractionsOverTime(days: number = 30): Promise<Array<{ date: string; count: number }>> {
  const supabase = createAdminClient();
  
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);
  
  const { data: interactions } = await supabase
    .from('INTERACTIONS')
    .select('created_at')
    .gte('created_at', startDate.toISOString());
  
  if (!interactions) return [];
  
  const counts = new Map<string, number>();
  interactions.forEach((i) => {
    const date = new Date(i.created_at).toISOString().split('T')[0];
    counts.set(date, (counts.get(date) || 0) + 1);
  });
  
  // Fill missing dates with 0
  const result: Array<{ date: string; count: number }> = [];
  const current = new Date(startDate);
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  
  while (current <= end) {
    const dateStr = current.toISOString().split('T')[0];
    result.push({ date: dateStr, count: counts.get(dateStr) || 0 });
    current.setDate(current.getDate() + 1);
  }
  
  return result;
}