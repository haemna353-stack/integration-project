export const dynamic = 'force-dynamic';

import { getTopProducts, getInteractionsOverTime, getAIPerfMetrics, getInteractionBreakdown } from '@/hooks/admin/useAdminData';
import { BarChartComponent, LineChartComponent, AreaChartComponent, PieChartComponent } from '@/components/admin/ChartWrapper';

export default async function AdminAnalyticsPage() {
  const [topProducts, interactionsOverTime, aiMetrics, interactionBreakdown] = await Promise.all([
    getTopProducts(10),
    getInteractionsOverTime(30),
    getAIPerfMetrics(),
    getInteractionBreakdown(),
  ]);

  // Top products by views
  const topViewedProducts = [...topProducts].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10);
  const topPurchasedProducts = [...topProducts].sort((a, b) => b.purchaseCount - a.purchaseCount).slice(0, 10);

  const viewChartData = topViewedProducts.map((p) => ({
    name: p.name.length > 20 ? p.name.slice(0, 20) + '...' : p.name,
    views: p.viewCount,
  }));

  const purchaseChartData = topPurchasedProducts.map((p) => ({
    name: p.name.length > 20 ? p.name.slice(0, 20) + '...' : p.name,
    purchases: p.purchaseCount,
  }));

  const interactionChartData = interactionBreakdown.map((i) => ({
    name: i.type,
    count: i.count,
  }));

  const interactionTimeData = interactionsOverTime.map((i) => ({
    name: i.date,
    count: i.count,
  }));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Analytics</h1>
        <p className="mt-1 text-secondary-600">Insights into your store performance and AI recommendations</p>
      </div>

      {/* Top Products Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BarChartComponent
          data={viewChartData}
          dataKey="views"
          title="Top 10 Most Viewed Products"
          color="#3b82f6"
          height={350}
        />
        <BarChartComponent
          data={purchaseChartData}
          dataKey="purchases"
          title="Top 10 Most Purchased Products"
          color="#10b981"
          height={350}
        />
      </div>

      {/* Interactions Over Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LineChartComponent
          data={interactionTimeData}
          lines={[
            { dataKey: 'count', name: 'Total Interactions', color: '#3b82f6' },
          ]}
          title="Interactions Over Time (30 Days)"
          height={350}
        />
        <PieChartComponent
          data={interactionChartData}
          title="Interactions by Type"
          height={350}
        />
      </div>

      {/* AI Performance Metrics */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-secondary-900 mb-6">AI Recommendation Performance</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-primary-50 rounded-xl p-6 border border-primary-100">
            <p className="text-sm font-medium text-primary-700">Precision@10</p>
            <p className="mt-2 text-3xl font-bold text-primary-900">
              {(aiMetrics.precisionAt10 * 100).toFixed(2)}%
            </p>
            <p className="mt-1 text-xs text-primary-600">Of recommended items that are relevant</p>
          </div>
          <div className="bg-green-50 rounded-xl p-6 border border-green-100">
            <p className="text-sm font-medium text-green-700">NDCG@10</p>
            <p className="mt-2 text-3xl font-bold text-green-900">
              {(aiMetrics.ndcgAt10 * 100).toFixed(2)}%
            </p>
            <p className="mt-1 text-xs text-green-600">Ranking quality of recommendations</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-6 border border-purple-100">
            <p className="text-sm font-medium text-purple-700">Catalog Coverage</p>
            <p className="mt-2 text-3xl font-bold text-purple-900">
              {(aiMetrics.coverage * 100).toFixed(2)}%
            </p>
            <p className="mt-1 text-xs text-purple-600">Fraction of catalog recommended</p>
          </div>
          <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-100">
            <p className="text-sm font-medium text-yellow-700">Users Evaluated</p>
            <p className="mt-2 text-3xl font-bold text-yellow-900">
              {aiMetrics.nUsersEvaluated.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-yellow-600">Test users in evaluation set</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-secondary-50 rounded-lg p-4">
            <h3 className="font-medium text-secondary-900 mb-2">Model Configuration</h3>
            <div className="space-y-1 text-sm text-secondary-600">
              <p><span className="font-medium text-secondary-900">Hybrid Alpha:</span> {aiMetrics.alphaUsed}</p>
              <p><span className="font-medium text-secondary-900">Model Type:</span> Hybrid (Content + Collaborative)</p>
              <p><span className="font-medium text-secondary-900">Training Data:</span> Interaction history</p>
            </div>
          </div>
          <div className="bg-secondary-50 rounded-lg p-4">
            <h3 className="font-medium text-secondary-900 mb-2">Metric Definitions</h3>
            <div className="space-y-1 text-sm text-secondary-600">
              <p><span className="font-medium text-secondary-900">Precision@10:</span> % of top-10 recommendations that user interacted with</p>
              <p><span className="font-medium text-secondary-900">NDCG@10:</span> Normalized Discounted Cumulative Gain at rank 10</p>
              <p><span className="font-medium text-secondary-900">Coverage:</span> % of catalog items that appear in any recommendation</p>
            </div>
          </div>
          <div className="bg-secondary-50 rounded-lg p-4">
            <h3 className="font-medium text-secondary-900 mb-2">Recommendations</h3>
            <div className="space-y-1 text-sm text-secondary-600">
              {aiMetrics.precisionAt10 < 0.01 && (
                <p className="text-yellow-700">⚠ Low precision - consider retraining with more data</p>
              )}
              {aiMetrics.coverage < 0.05 && (
                <p className="text-yellow-700">⚠ Low coverage - model recommends narrow item set</p>
              )}
              {aiMetrics.precisionAt10 >= 0.01 && aiMetrics.coverage >= 0.05 && (
                <p className="text-green-700">✓ Metrics within expected range for implicit feedback</p>
              )}
              <p className="text-secondary-500">Next evaluation: Run after collecting more interactions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Top Products Table */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-secondary-900 mb-4">Top Products Detail</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-secondary-600 uppercase tracking-wider">Product</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Views</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Purchases</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-secondary-600 uppercase tracking-wider">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-200">
              {topProducts.slice(0, 20).map((product, index) => (
                <tr key={product.id} className="hover:bg-secondary-50">
                  <td className="px-4 py-3 text-sm text-secondary-900 font-medium">#{index + 1}</td>
                  <td className="px-4 py-3 text-sm text-secondary-900">{product.name}</td>
                  <td className="px-4 py-3 text-right text-sm text-secondary-600">{product.viewCount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-sm text-secondary-600">{product.purchaseCount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-secondary-900">${product.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}