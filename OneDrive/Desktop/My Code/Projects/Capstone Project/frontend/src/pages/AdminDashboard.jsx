import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { Users, Key, TrendingUp, Clock, MapPin, Settings, Search, Filter, Download, Eye, CheckCircle, XCircle, AlertCircle, UserCheck, UserX } from 'lucide-react'
import toast from 'react-hot-toast'

// Mock API functions - replace with actual API calls
const fetchAdminStats = async () => {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        totalVillages: 623456,
        activeUsers: 1247,
        todayRequests: 45678,
        avgResponseTime: 47,
        totalRevenue: 28450,
        userDistribution: [
          { tier: 'Free', count: 856, color: '#6b7280' },
          { tier: 'Premium', count: 312, color: '#3b82f6' },
          { tier: 'Pro', count: 67, color: '#8b5cf6' },
          { tier: 'Unlimited', count: 12, color: '#10b981' }
        ],
        requestTrends: [
          { date: '2024-01-09', requests: 42134, errors: 23 },
          { date: '2024-01-10', requests: 45678, errors: 18 },
          { date: '2024-01-11', requests: 48923, errors: 31 },
          { date: '2024-01-12', requests: 41256, errors: 15 },
          { date: '2024-01-13', requests: 52341, errors: 28 },
          { date: '2024-01-14', requests: 49876, errors: 22 },
          { date: '2024-01-15', requests: 56789, errors: 19 }
        ],
        responseTimeTrends: [
          { time: '00:00', p50: 42, p95: 89, p99: 156 },
          { time: '06:00', p50: 45, p95: 92, p99: 167 },
          { time: '12:00', p50: 48, p95: 98, p99: 178 },
          { time: '18:00', p50: 44, p95: 87, p99: 154 },
          { time: '23:00', p50: 41, p95: 82, p99: 145 }
        ],
        topStates: [
          { state: 'Maharashtra', villageCount: 45678, requestCount: 12345 },
          { state: 'Uttar Pradesh', villageCount: 38976, requestCount: 9876 },
          { state: 'Madhya Pradesh', villageCount: 34567, requestCount: 8765 },
          { state: 'Rajasthan', villageCount: 32145, requestCount: 7654 },
          { state: 'Tamil Nadu', villageCount: 29876, requestCount: 6543 }
        ]
      })
    }, 500)
  })
}

const fetchUsers = async (filters = {}) => {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        users: [
          {
            id: 1,
            email: 'contact@acme.com',
            companyName: 'Acme Corporation',
            contactName: 'John Doe',
            phone: '+91 98765 43210',
            subscriptionTier: 'PREMIUM',
            subscriptionStatus: 'ACTIVE',
            registrationDate: '2024-01-01',
            lastActiveDate: '2024-01-15',
            totalRequests: 45678,
            currentMonthRequests: 1234,
            apiKeys: 3,
            statesAccess: ['Maharashtra', 'Gujarat', 'Karnataka']
          },
          {
            id: 2,
            email: 'info@techstart.com',
            companyName: 'TechStart Solutions',
            contactName: 'Jane Smith',
            phone: '+91 98765 54321',
            subscriptionTier: 'PRO',
            subscriptionStatus: 'ACTIVE',
            registrationDate: '2024-01-05',
            lastActiveDate: '2024-01-14',
            totalRequests: 98765,
            currentMonthRequests: 3456,
            apiKeys: 5,
            statesAccess: ['All States']
          },
          {
            id: 3,
            email: 'admin@logistics.co',
            companyName: 'Logistics Co',
            contactName: 'Bob Johnson',
            phone: '+91 98765 65432',
            subscriptionTier: 'FREE',
            subscriptionStatus: 'PENDING_APPROVAL',
            registrationDate: '2024-01-10',
            lastActiveDate: null,
            totalRequests: 0,
            currentMonthRequests: 0,
            apiKeys: 0,
            statesAccess: []
          }
        ],
        total: 3
      })
    }, 500)
  })
}

const updateUserStatus = async (userId, status) => {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ success: true })
    }, 500)
  })
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview')
  const [selectedUsers, setSelectedUsers] = useState([])
  const [filters, setFilters] = useState({
    status: '',
    tier: '',
    search: ''
  })

  const queryClient = useQueryClient()

  const { data: stats, isLoading: statsLoading } = useQuery('adminStats', fetchAdminStats, {
    refetchInterval: 30000 // Refresh every 30 seconds
  })

  const { data: usersData, isLoading: usersLoading } = useQuery(
    ['users', filters],
    () => fetchUsers(filters),
    {
      refetchInterval: 60000 // Refresh every minute
    }
  )

  const approveUserMutation = useMutation(updateUserStatus, {
    onSuccess: () => {
      queryClient.invalidateQueries('users')
      toast.success('User approved successfully')
    },
    onError: () => {
      toast.error('Failed to approve user')
    }
  })

  const suspendUserMutation = useMutation(updateUserStatus, {
    onSuccess: () => {
      queryClient.invalidateQueries('users')
      toast.success('User suspended successfully')
    },
    onError: () => {
      toast.error('Failed to suspend user')
    }
  })

  const handleUserAction = (userId, action) => {
    if (action === 'approve') {
      approveUserMutation.mutate({ userId, status: 'ACTIVE' })
    } else if (action === 'suspend') {
      suspendUserMutation.mutate({ userId, status: 'SUSPENDED' })
    }
  }

  const formatNumber = (num) => {
    return num?.toLocaleString() || '0'
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleDateString()
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700'
      case 'PENDING_APPROVAL': return 'bg-yellow-100 text-yellow-700'
      case 'SUSPENDED': return 'bg-red-100 text-red-700'
      case 'CANCELLED': return 'bg-gray-100 text-gray-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getTierColor = (tier) => {
    switch (tier) {
      case 'FREE': return 'bg-gray-100 text-gray-700'
      case 'PREMIUM': return 'bg-blue-100 text-blue-700'
      case 'PRO': return 'bg-purple-100 text-purple-700'
      case 'UNLIMITED': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  if (statsLoading || usersLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 w-64 bg-gray-200 rounded mb-6"></div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-gray-200 rounded-lg h-24"></div>
            ))}
          </div>
          <div className="bg-gray-200 rounded-lg h-96"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage users, monitor performance, and analyze usage</p>
        </div>
        
        <div className="flex gap-2 mt-4 md:mt-0">
          <button className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export Data
          </button>
          <button className="btn btn-secondary flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {['overview', 'users', 'analytics', 'data'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{formatNumber(stats?.totalVillages)}</div>
              <div className="text-sm text-gray-600">Total Villages</div>
            </div>
            
            <div className="card text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <UserCheck className="w-6 h-6 text-green-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{formatNumber(stats?.activeUsers)}</div>
              <div className="text-sm text-gray-600">Active Users</div>
            </div>
            
            <div className="card text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{formatNumber(stats?.todayRequests)}</div>
              <div className="text-sm text-gray-600">Today's Requests</div>
            </div>
            
            <div className="card text-center">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats?.avgResponseTime}ms</div>
              <div className="text-sm text-gray-600">Avg Response Time</div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* User Distribution */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">User Distribution by Plan</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats?.userDistribution || []}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {stats?.userDistribution?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Request Trends */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">API Request Trends</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stats?.requestTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} />
                  <Line type="monotone" dataKey="errors" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top States */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top States by Usage</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-900">State</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-900">Villages</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-900">API Requests</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.topStates?.map((state, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="py-3 px-4 font-medium text-gray-900">{state.state}</td>
                      <td className="text-right py-3 px-4 text-gray-600">{formatNumber(state.villageCount)}</td>
                      <td className="text-right py-3 px-4 text-gray-600">{formatNumber(state.requestCount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="card">
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    className="input pl-10"
                    placeholder="Search users..."
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="input"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PENDING_APPROVAL">Pending Approval</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Plan</label>
                <select
                  value={filters.tier}
                  onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value }))}
                  className="input"
                >
                  <option value="">All Plans</option>
                  <option value="FREE">Free</option>
                  <option value="PREMIUM">Premium</option>
                  <option value="PRO">Pro</option>
                  <option value="UNLIMITED">Unlimited</option>
                </select>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="card">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers(usersData?.users?.map(u => u.id) || [])
                          } else {
                            setSelectedUsers([])
                          }
                        }}
                      />
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Company</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Contact</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Email</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Plan</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-900">Requests</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">API Keys</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">States Access</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {usersData?.users?.map((user) => (
                    <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedUsers.includes(user.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUsers(prev => [...prev, user.id])
                            } else {
                              setSelectedUsers(prev => prev.filter(id => id !== user.id))
                            }
                          }}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <div className="font-medium text-gray-900">{user.companyName}</div>
                          <div className="text-sm text-gray-500">ID: {user.id}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{user.contactName}</div>
                          <div className="text-gray-500">{user.phone}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{user.email}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTierColor(user.subscriptionTier)}`}>
                          {user.subscriptionTier}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(user.subscriptionStatus)}`}>
                          {user.subscriptionStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{formatNumber(user.totalRequests)}</div>
                          <div className="text-gray-500">{formatNumber(user.currentMonthRequests)} this month</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{user.apiKeys}</td>
                      <td className="py-3 px-4">
                        <div className="text-sm text-gray-600">
                          {user.statesAccess.length === 0 ? 'None' : 
                           user.statesAccess.length === 36 ? 'All States' : 
                           `${user.statesAccess.length} states`}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button className="text-blue-600 hover:text-blue-700">
                            <Eye className="w-4 h-4" />
                          </button>
                          {user.subscriptionStatus === 'PENDING_APPROVAL' && (
                            <button
                              onClick={() => handleUserAction(user.id, 'approve')}
                              className="text-green-600 hover:text-green-700"
                              disabled={approveUserMutation.isLoading}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {user.subscriptionStatus === 'ACTIVE' && (
                            <button
                              onClick={() => handleUserAction(user.id, 'suspend')}
                              className="text-red-600 hover:text-red-700"
                              disabled={suspendUserMutation.isLoading}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Response Time Trends */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Time Trends</h3>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={stats?.responseTimeTrends || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="p50" stroke="#10b981" strokeWidth={2} name="P50" />
                <Line type="monotone" dataKey="p95" stroke="#f59e0b" strokeWidth={2} name="P95" />
                <Line type="monotone" dataKey="p99" stroke="#ef4444" strokeWidth={2} name="P99" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Performance Metrics */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="card text-center">
              <div className="text-2xl font-bold text-green-600">99.8%</div>
              <div className="text-sm text-gray-600">Success Rate</div>
              <div className="text-xs text-gray-500 mt-1">Last 7 days</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-blue-600">43ms</div>
              <div className="text-sm text-gray-600">P50 Response</div>
              <div className="text-xs text-gray-500 mt-1">Current hour</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-orange-600">125ms</div>
              <div className="text-sm text-gray-600">P95 Response</div>
              <div className="text-xs text-gray-500 mt-1">Current hour</div>
            </div>
          </div>
        </div>
      )}

      {/* Data Tab */}
      {activeTab === 'data' && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Browser</h3>
            <p className="text-gray-600 mb-4">Explore and verify imported village data</p>
            
            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                <select className="input">
                  <option>All States</option>
                  <option>Maharashtra</option>
                  <option>Uttar Pradesh</option>
                  <option>Madhya Pradesh</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                <select className="input">
                  <option>All Districts</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sub-District</label>
                <select className="input">
                  <option>All Sub-Districts</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Page Size</label>
                <select className="input">
                  <option>500</option>
                  <option>5,000</option>
                  <option>10,000</option>
                </select>
              </div>
            </div>
            
            <div className="mt-4">
              <button className="btn btn-primary">Search</button>
            </div>
          </div>

          {/* Results Table */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-medium text-gray-900">Results</h4>
              <div className="text-sm text-gray-600">
                Showing 1-500 of 623,456 records
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-4 font-medium text-gray-900">State</th>
                    <th className="text-left py-2 px-4 font-medium text-gray-900">District</th>
                    <th className="text-left py-2 px-4 font-medium text-gray-900">Sub-District</th>
                    <th className="text-left py-2 px-4 font-medium text-gray-900">Village Name</th>
                    <th className="text-left py-2 px-4 font-medium text-gray-900">Village Code</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Mock data rows */}
                  {[...Array(10)].map((_, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="py-2 px-4">Maharashtra</td>
                      <td className="py-2 px-4">Nandurbar</td>
                      <td className="py-2 px-4">Akkalkuwa</td>
                      <td className="py-2 px-4">Manibeli</td>
                      <td className="py-2 px-4">525002</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-600">
                Page 1 of 1,247
              </div>
              <div className="flex gap-2">
                <button className="btn btn-secondary">Previous</button>
                <button className="btn btn-secondary">Next</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
