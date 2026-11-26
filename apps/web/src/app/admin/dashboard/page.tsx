export const dynamic = 'force-dynamic';

import { getKPIs, getRecentOrders, getInteractionBreakdown } from '@/hooks/admin/useAdminData';
import { KPICard } from '@/components/admin/KPICard';
import { DataTable } from '@/components/admin/DataTable';
import { PieChartComponent } from '@/components/admin/ChartWrapper';
import Link from 'next/link';

export default async function AdminDashboard() {
  const [kpis, recentOrders, interactionBreakdown] = await Promise.all([
    getKPIs(),
    getRecentOrders(5),
    getInteractionBreakdown(),
  ]);

  const statCards = [
    {
      name: 'Total Users',
      value: kpis.totalUsers.toLocaleString(),
      icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
      color: 'bg-blue-100 text-blue-600',
      href: '/admin/users',
    },
    {
      name: 'Total Products',
      value: kpis.totalProducts.toLocaleString(),
      icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
      color: 'bg-green-100 text-green-600',
      href: '/admin/products',
    },
    {
      name: 'Total Orders',
      value: kpis.totalOrders.toLocaleString(),
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
      color: 'bg-purple-100 text-purple-600',
      href: '/admin/orders',
    },
    {
      name: 'Total Revenue',
      value: `$${kpis.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2-.895-2-3-2zm8 11c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm-8 0c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z',
      color: 'bg-yellow-100 text-yellow-600',
      href: '/admin/analytics',
    },
  ];

  const orderColumns = [
    { key: 'id', header: 'Order ID', render: (row: any) => <span className="font-mono text-xs">{row.id.slice(0, 8)}...</span> },
    { key: 'user_name', header: 'Customer', render: (row: any) => row.user_name || row.user_email || 'Unknown' },
    { key: 'total_amount', header: 'Amount', render: (row: any) => `$${row.total_amount.toFixed(2)}` },
    { key: 'status', header: 'Status', render: (row: any) => (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
        row.status === 'delivered' ? 'bg-green-100 text-green-800' :
        row.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
        row.status === 'confirmed' ? 'bg-yellow-100 text-yellow-800' :
        row.status === 'cancelled' ? 'bg-red-100 text-red-800' :
        'bg-gray-100 text-gray-800'
      }`}>
        {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
      </span>
    )},
    { key: 'created_at', header: 'Date', render: (row: any) => new Date(row.created_at).toLocaleDateString() },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Admin Dashboard</h1>
        <p className="mt-1 text-secondary-600">Overview of your ShopSense AI platform</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Link key={stat.name} href={stat.href} className="block">
            <KPICard
              name={stat.name}
              value={stat.value}
              icon={stat.icon}
              color={stat.color}
            />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900">Recent Orders</h2>
            <Link href="/admin/orders" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
              View all
            </Link>
          </div>
          <DataTable
            data={recentOrders}
            columns={orderColumns}
            keyField="id"
            searchable={false}
            emptyMessage="No recent orders"
          />
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Interactions by Type</h2>
          {interactionBreakdown.length > 0 ? (
            <PieChartComponent
              data={interactionBreakdown.map((i) => ({ name: i.type, count: i.count }))}
              title=""
              height={280}
            />
          ) : (
            <div className="text-center py-8 text-secondary-500">
              <p>No interaction data available</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/admin/products" className="btn-outline">
              Manage Products
            </Link>
            <Link href="/admin/orders" className="btn-outline">
              Manage Orders
            </Link>
            <Link href="/admin/users" className="btn-outline">
              Manage Users
            </Link>
            <Link href="/admin/analytics" className="btn-outline">
              View Analytics
            </Link>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">System Status</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-secondary-600">Recommender Service</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span className="text-sm text-green-600">Connected</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-600">Database</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span className="text-sm text-green-600">Connected</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-600">Authentication</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span className="text-sm text-green-600">Active</span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary-600">API Rate Limit</span>
              <span className="flex items-center space-x-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                <span className="text-sm text-green-600">Normal</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}