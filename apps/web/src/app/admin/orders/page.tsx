'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { DataTable } from '@/components/admin/DataTable';
import { Search, Filter, ChevronDown } from 'lucide-react';

interface Order {
  id: string;
  user_id: string;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  created_at: string;
  user?: { email: string; full_name: string | null };
  items?: Array<{ quantity: number; unit_price: number; product: { name: string } }>;
}

const statusOptions = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const fetchOrders = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from('ORDERS')
      .select(`
        *,
        user: USERS (email, full_name),
        items: ORDER_ITEMS (
          quantity,
          unit_price,
          product: PRODUCTS (name)
        )
      `)
      .order('created_at', { ascending: false });
    
    setOrders(data || []);
    setLoading(false);
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('ORDERS')
      .update({ status: newStatus })
      .eq('id', orderId);
    
    if (error) {
      alert('Error: ' + error.message);
    } else {
      setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus as Order['status'] } : o));
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch = order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: 'id',
      header: 'Order ID',
      render: (row: Order) => <span className="font-mono text-xs">{row.id.slice(0, 8)}...</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row: Order) => (
        <div>
          <p className="font-medium">{row.user?.full_name || 'Guest'}</p>
          <p className="text-xs text-secondary-500">{row.user?.email}</p>
        </div>
      ),
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (row: Order) => `$${row.total_amount.toFixed(2)}`,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row: Order) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
          className={`px-2 py-1 text-xs font-medium rounded-full border-0 focus:ring-2 focus:ring-primary-500 ${
            row.status === 'delivered' ? 'bg-green-100 text-green-800' :
            row.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
            row.status === 'confirmed' ? 'bg-yellow-100 text-yellow-800' :
            row.status === 'cancelled' ? 'bg-red-100 text-red-800' :
            'bg-gray-100 text-gray-800'
          }`}
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'created_at',
      header: 'Date',
      sortable: true,
      render: (row: Order) => new Date(row.created_at).toLocaleDateString(),
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'shipped': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Orders</h1>
          <p className="mt-1 text-secondary-600">Manage customer orders</p>
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-secondary-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="relative max-w-md w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-8 py-2 text-sm border border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 appearance-none bg-white"
            >
              <option value="all">All Statuses</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-400 pointer-events-none" />
          </div>
        </div>
        <DataTable<Order>
          data={filteredOrders}
          columns={columns}
          keyField="id"
          searchable={false}
          emptyMessage="No orders found"
        />
      </div>

      {/* Order Detail Modal */}
      {expandedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setExpandedOrder(null)}
        >
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-secondary-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-secondary-900">Order Details</h2>
              <button onClick={() => setExpandedOrder(null)} className="text-secondary-400 hover:text-secondary-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              {(() => {
                const order = orders.find(o => o.id === expandedOrder);
                if (!order) return null;
                return (
                  <>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div>
                        <p className="text-sm text-secondary-500">Order ID</p>
                        <p className="font-mono text-sm">{expandedOrder}</p>
                      </div>
                      <div>
                        <p className="text-sm text-secondary-500">Status</p>
                        <span className={`inline-flex px-2 py-1 text-sm font-medium rounded-full ${getStatusColor(order.status || '')}`}>
                          {order.status?.charAt(0).toUpperCase() + order.status?.slice(1)}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm text-secondary-500">Customer</p>
                        <p>{order.user?.full_name || 'Guest'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-secondary-500">Email</p>
                        <p>{order.user?.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-secondary-500">Date</p>
                        <p>{new Date(order.created_at || '').toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-sm text-secondary-500">Total</p>
                        <p className="font-semibold text-lg">${order.total_amount.toFixed(2)}</p>
                      </div>
                    </div>
                  </>
                );
              })()}

              <h3 className="text-lg font-semibold text-secondary-900 mb-4">Items</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-secondary-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Product</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Qty</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Price</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-secondary-200">
                    {orders.find(o => o.id === expandedOrder)?.items?.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 text-sm text-secondary-900">{item.product?.name}</td>
                        <td className="px-4 py-3 text-right text-sm text-secondary-900">{item.quantity}</td>
                        <td className="px-4 py-3 text-right text-sm text-secondary-900">${item.unit_price.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right text-sm font-medium text-secondary-900">${(item.quantity * item.unit_price).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}