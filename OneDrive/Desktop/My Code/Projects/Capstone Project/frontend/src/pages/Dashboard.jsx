import React from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Users, Key, TrendingUp, Settings, LogOut, Plus } from 'lucide-react'

const Dashboard = () => {
  // Mock data - in real app, this would come from API
  const user = {
    companyName: 'Acme Corporation',
    subscriptionTier: 'premium',
    email: 'contact@acme.com'
  }

  const stats = {
    totalRequests: 45678,
    thisMonth: 1234,
    remainingRequests: 8766,
    apiKeys: 3,
    avgResponseTime: 45
  }

  const subscriptionTiers = {
    free: { limit: 1000, price: '₹0', color: 'bg-gray-100 text-gray-700' },
    premium: { limit: 10000, price: '₹3,999', color: 'bg-blue-100 text-blue-700' },
    pro: { limit: 100000, price: '₹15,999', color: 'bg-purple-100 text-purple-700' },
    unlimited: { limit: Infinity, price: '₹79,999', color: 'bg-green-100 text-green-700' }
  }

  const currentTier = subscriptionTiers[user.subscriptionTier] || subscriptionTiers.free

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back, {user.companyName}</p>
        </div>
        
        <div className="flex gap-2 mt-4 md:mt-0">
          <Link to="/api-keys" className="btn btn-secondary flex items-center gap-2">
            <Key className="w-4 h-4" />
            Manage API Keys
          </Link>
          <Link to="/settings" className="btn btn-secondary flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </Link>
        </div>
      </div>

      {/* Subscription Status */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Subscription Status</h2>
            <div className="flex items-center gap-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${currentTier.color}`}>
                {user.subscriptionTier.charAt(0).toUpperCase() + user.subscriptionTier.slice(1)} Plan
              </span>
              <span className="text-gray-600">
                {user.subscriptionTier === 'unlimited' ? 'Unlimited requests' : 
                 `${stats.remainingRequests.toLocaleString()} of ${stats.totalRequests.toLocaleString()} requests remaining`}
              </span>
            </div>
            {currentTier.price && (
              <div className="text-sm text-gray-500 mt-1">
                {currentTier.price}/month
              </div>
            )}
          </div>
          
          <button className="btn btn-primary mt-4 md:mt-0">
            Upgrade Plan
          </button>
        </div>
        
        {/* Usage Progress Bar */}
        {user.subscriptionTier !== 'unlimited' && (
          <div className="mt-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Monthly Usage</span>
              <span>{Math.round((stats.thisMonth / currentTier.limit) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min((stats.thisMonth / currentTier.limit) * 100, 100)}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-6 h-6 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.totalRequests.toLocaleString()}</div>
          <div className="text-sm text-gray-600">Total Requests</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.thisMonth.toLocaleString()}</div>
          <div className="text-sm text-gray-600">This Month</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Key className="w-6 h-6 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.apiKeys}</div>
          <div className="text-sm text-gray-600">API Keys</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.avgResponseTime}ms</div>
          <div className="text-sm text-gray-600">Avg Response</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link to="/api-keys/new" className="btn btn-primary w-full flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />
              Create New API Key
            </Link>
            <Link to="/docs" className="btn btn-secondary w-full">
              View API Documentation
            </Link>
            <Link to="/usage" className="btn btn-secondary w-full">
              View Usage Analytics
            </Link>
          </div>
        </div>
        
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">API requests today</span>
              <span className="font-medium text-gray-900">142</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Last API call</span>
              <span className="font-medium text-gray-900">2 mins ago</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">Most used endpoint</span>
              <span className="font-medium text-gray-900">/api/address/states</span>
            </div>
          </div>
        </div>
      </div>

      {/* API Endpoints */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Available API Endpoints</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/states</code>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/districts/:state</code>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/subdistricts/:state/:district</code>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/villages/:state/:district/:subdistrict</code>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/search</code>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">GET /api/address/autocomplete</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
