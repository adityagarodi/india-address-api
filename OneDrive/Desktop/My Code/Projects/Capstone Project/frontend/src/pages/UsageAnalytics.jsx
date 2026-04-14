import React, { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { Calendar, Download, TrendingUp, BarChart3, Clock, MapPin } from 'lucide-react'

// Mock data - replace with actual API calls
const usageData = {
  daily: [
    { date: '2024-01-09', requests: 145, errors: 2, avgResponseTime: 45 },
    { date: '2024-01-10', requests: 189, errors: 1, avgResponseTime: 42 },
    { date: '2024-01-11', requests: 234, errors: 3, avgResponseTime: 48 },
    { date: '2024-01-12', requests: 178, errors: 0, avgResponseTime: 41 },
    { date: '2024-01-13', requests: 267, errors: 2, avgResponseTime: 44 },
    { date: '2024-01-14', requests: 298, errors: 1, avgResponseTime: 46 },
    { date: '2024-01-15', requests: 312, errors: 0, avgResponseTime: 43 }
  ],
  endpoints: [
    { name: '/api/address/states', requests: 1234, percentage: 35 },
    { name: '/api/address/districts', requests: 890, percentage: 25 },
    { name: '/api/address/search', requests: 756, percentage: 22 },
    { name: '/api/address/villages', requests: 567, percentage: 16 },
    { name: '/api/address/autocomplete', requests: 234, percentage: 12 }
  ],
  hourly: [
    { hour: '00:00', requests: 12 },
    { hour: '06:00', requests: 45 },
    { hour: '12:00', requests: 156 },
    { hour: '18:00', requests: 189 },
    { hour: '23:00', requests: 23 }
  ]
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

const UsageAnalytics = () => {
  const [timeRange, setTimeRange] = useState('7d')
  const [selectedChart, setSelectedChart] = useState('overview')

  const exportData = () => {
    // Mock export functionality
    const csv = [
      ['Date', 'Requests', 'Errors', 'Avg Response Time'],
      ...usageData.daily.map(row => [row.date, row.requests, row.errors, row.avgResponseTime])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'usage-analytics.csv'
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const formatNumber = (num) => {
    return num.toLocaleString()
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Usage Analytics</h1>
          <p className="text-gray-600 mt-1">Monitor your API usage and performance metrics</p>
        </div>
        
        <div className="flex gap-2 mt-4 md:mt-0">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="input"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          
          <button
            onClick={exportData}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-6 h-6 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatNumber(usageData.daily.reduce((sum, day) => sum + day.requests, 0))}
          </div>
          <div className="text-sm text-gray-600">Total Requests</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatNumber(Math.round(usageData.daily.reduce((sum, day) => sum + day.requests, 0) / usageData.daily.length))}
          </div>
          <div className="text-sm text-gray-600">Daily Average</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {Math.round(usageData.daily.reduce((sum, day) => sum + day.avgResponseTime, 0) / usageData.daily.length)}ms
          </div>
          <div className="text-sm text-gray-600">Avg Response</div>
        </div>
        
        <div className="card text-center">
          <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-6 h-6 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {usageData.daily.reduce((sum, day) => sum + day.errors, 0)}
          </div>
          <div className="text-sm text-gray-600">Total Errors</div>
        </div>
      </div>

      {/* Chart Tabs */}
      <div className="flex border-b border-gray-200">
        {['overview', 'endpoints', 'performance'].map((chart) => (
          <button
            key={chart}
            onClick={() => setSelectedChart(chart)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              selectedChart === chart
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {chart.charAt(0).toUpperCase() + chart.slice(1)}
          </button>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Daily Usage Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Usage Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={usageData.daily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tickFormatter={formatDate}
              />
              <YAxis />
              <Tooltip 
                labelFormatter={formatDate}
                formatter={(value, name) => [
                  name === 'requests' ? formatNumber(value) : value,
                  name === 'requests' ? 'Requests' : name === 'errors' ? 'Errors' : 'Avg Response (ms)'
                ]}
              />
              <Legend />
              <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} />
              <Line type="monotone" dataKey="errors" stroke="#ef4444" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Hourly Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Hourly Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={usageData.hourly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip formatter={(value) => [formatNumber(value), 'Requests']} />
              <Bar dataKey="requests" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Endpoint Usage */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Endpoint Usage</h3>
        <div className="grid lg:grid-cols-2 gap-6">
          <div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={usageData.endpoints}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="requests"
                >
                  {usageData.endpoints.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [formatNumber(value), 'Requests']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Top Endpoints</h4>
            {usageData.endpoints.map((endpoint, index) => (
              <div key={endpoint.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  ></div>
                  <span className="text-sm text-gray-600">{endpoint.name}</span>
                </div>
                <div className="text-right">
                  <div className="font-medium text-gray-900">{formatNumber(endpoint.requests)}</div>
                  <div className="text-xs text-gray-500">{endpoint.percentage}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h3>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">99.8%</div>
            <div className="text-sm text-gray-600">Success Rate</div>
            <div className="text-xs text-gray-500 mt-1">Last 7 days</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">43ms</div>
            <div className="text-sm text-gray-600">Average Response</div>
            <div className="text-xs text-gray-500 mt-1">P50 latency</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">125ms</div>
            <div className="text-sm text-gray-600">95th Percentile</div>
            <div className="text-xs text-gray-500 mt-1">P95 latency</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UsageAnalytics
