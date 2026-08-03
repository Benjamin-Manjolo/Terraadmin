import { useState, useEffect } from 'react';
import { statsAPI } from '../services/api';
import {
  FileText,
  Users,
  Shield,
  AlertTriangle,
  TrendingUp,
  BookOpen,
  CheckCircle,
  Clock,
} from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [overviewRes, contentRes, reportRes] = await Promise.all([
        statsAPI.overview(),
        statsAPI.content(),
        statsAPI.reports(),
      ]);
      setStats({
        ...overviewRes.data,
        contentStats: contentRes.data,
        reportStats: reportRes.data,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Content',
      value: stats?.totalContent || 0,
      icon: FileText,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Published',
      value: stats?.publishedContent || 0,
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Drafts',
      value: stats?.draftContent || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
    },
    {
      label: 'Pending Reports',
      value: stats?.pendingReports || 0,
      icon: Shield,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your TetezaChiweto platform</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-lg ${card.bg}`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Content by category */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Content by Category</h2>
          <div className="space-y-3">
            {stats?.contentStats?.byCategory &&
              Object.entries(stats.contentStats.byCategory).map(([category, count]) => (
                <div key={category} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-700 capitalize">
                      {category === 'guide' ? 'Guide' : category === 'business_ideas' ? 'Business Ideas' : category === 'value_added' ? 'Value Added' : category}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{count}</span>
                </div>
              ))}
            {(!stats?.contentStats?.byCategory || Object.keys(stats.contentStats.byCategory).length === 0) && (
              <p className="text-sm text-gray-400">No content yet</p>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Content by Status</h2>
          <div className="space-y-3">
            {stats?.contentStats?.byStatus &&
              Object.entries(stats.contentStats.byStatus).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {status === 'published' ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : status === 'draft' ? (
                      <Clock className="w-4 h-4 text-yellow-500" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-gray-400" />
                    )}
                    <span className="text-sm text-gray-700 capitalize">{status}</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{count}</span>
                </div>
              ))}
            {(!stats?.contentStats?.byStatus || Object.keys(stats.contentStats.byStatus).length === 0) && (
              <p className="text-sm text-gray-400">No content yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Report stats */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Report Status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {stats?.reportStats?.byStatus &&
            Object.entries(stats.reportStats.byStatus).map(([status, count]) => (
              <div key={status} className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{count}</p>
                <p className="text-sm text-gray-500 capitalize">{status}</p>
              </div>
            ))}
          {(!stats?.reportStats?.byStatus || Object.keys(stats.reportStats.byStatus).length === 0) && (
            <p className="text-sm text-gray-400 col-span-full">No reports yet</p>
          )}
        </div>
      </div>
    </div>
  );
}