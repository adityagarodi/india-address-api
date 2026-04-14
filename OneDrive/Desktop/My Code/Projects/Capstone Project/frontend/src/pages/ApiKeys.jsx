import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { Link } from 'react-router-dom'
import { Key, Plus, Eye, EyeOff, Copy, Trash2, Edit, Check } from 'lucide-react'
import toast from 'react-hot-toast'

// Mock API functions - replace with actual API calls
const fetchApiKeys = async () => {
  // Simulate API call
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        data: [
          {
            id: 1,
            name: 'Production API Key',
            apiKey: 'ak_live_1234567890abcdef',
            apiSecret: 'sk_live_1234567890abcdef',
            permissions: ['read'],
            rateLimitPerMinute: 100,
            isActive: true,
            lastUsedAt: '2024-01-15T10:30:00Z',
            createdAt: '2024-01-01T00:00:00Z'
          },
          {
            id: 2,
            name: 'Development API Key',
            apiKey: 'ak_test_0987654321fedcba',
            apiSecret: 'sk_test_0987654321fedcba',
            permissions: ['read'],
            rateLimitPerMinute: 60,
            isActive: true,
            lastUsedAt: '2024-01-15T09:15:00Z',
            createdAt: '2024-01-05T00:00:00Z'
          }
        ]
      })
    }, 500)
  })
}

const createApiKey = async (keyData) => {
  // Simulate API call
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        id: Date.now(),
        ...keyData,
        apiKey: `ak_${Math.random().toString(36).substring(2, 15)}`,
        apiSecret: `sk_${Math.random().toString(36).substring(2, 15)}`,
        isActive: true,
        createdAt: new Date().toISOString(),
        lastUsedAt: null
      })
    }, 500)
  })
}

const deleteApiKey = async (keyId) => {
  // Simulate API call
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ success: true })
    }, 500)
  })
}

const ApiKeys = () => {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showSecrets, setShowSecrets] = useState({})
  const [formData, setFormData] = useState({
    name: '',
    permissions: ['read'],
    rateLimitPerMinute: 60
  })

  const queryClient = useQueryClient()

  const { data: apiKeysData, isLoading } = useQuery(
    'apiKeys',
    fetchApiKeys
  )

  const createMutation = useMutation(createApiKey, {
    onSuccess: () => {
      queryClient.invalidateQueries('apiKeys')
      setShowCreateForm(false)
      setFormData({
        name: '',
        permissions: ['read'],
        rateLimitPerMinute: 60
      })
      toast.success('API key created successfully')
    },
    onError: () => {
      toast.error('Failed to create API key')
    }
  })

  const deleteMutation = useMutation(deleteApiKey, {
    onSuccess: () => {
      queryClient.invalidateQueries('apiKeys')
      toast.success('API key deleted successfully')
    },
    onError: () => {
      toast.error('Failed to delete API key')
    }
  })

  const handleCreateKey = (e) => {
    e.preventDefault()
    createMutation.mutate(formData)
  }

  const handleDeleteKey = (keyId) => {
    if (window.confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
      deleteMutation.mutate(keyId)
    }
  }

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text)
    toast.success(`${type} copied to clipboard`)
  }

  const toggleSecretVisibility = (keyId) => {
    setShowSecrets(prev => ({
      ...prev,
      [keyId]: !prev[keyId]
    }))
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleDateString()
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 w-64 bg-gray-200 rounded mb-6"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-200 rounded-lg h-32"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">API Keys</h1>
          <p className="text-gray-600 mt-1">Manage your API keys for accessing the address data service</p>
        </div>
        
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn btn-primary flex items-center gap-2 mt-4 md:mt-0"
        >
          <Plus className="w-4 h-4" />
          Create New Key
        </button>
      </div>

      {/* Create API Key Form */}
      {showCreateForm && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New API Key</h3>
          
          <form onSubmit={handleCreateKey} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Key Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="input"
                placeholder="e.g., Production API Key"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rate Limit (requests per minute)
              </label>
              <select
                value={formData.rateLimitPerMinute}
                onChange={(e) => setFormData(prev => ({ ...prev, rateLimitPerMinute: parseInt(e.target.value) }))}
                className="input"
              >
                <option value={30}>30 requests/min</option>
                <option value={60}>60 requests/min</option>
                <option value={100}>100 requests/min</option>
                <option value={200}>200 requests/min</option>
                <option value={500}>500 requests/min</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Permissions
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.permissions.includes('read')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFormData(prev => ({ ...prev, permissions: [...prev.permissions, 'read'] }))
                      } else {
                        setFormData(prev => ({ ...prev, permissions: prev.permissions.filter(p => p !== 'read') }))
                      }
                    }}
                    className="mr-2"
                  />
                  <span>Read access (view address data)</span>
                </label>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={createMutation.isLoading}
                className="btn btn-primary"
              >
                {createMutation.isLoading ? 'Creating...' : 'Create API Key'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* API Keys List */}
      <div className="space-y-4">
        {apiKeysData?.data?.map((apiKey) => (
          <div key={apiKey.id} className="card">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{apiKey.name}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    apiKey.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {apiKey.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">API Key:</span>
                    <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                      {showSecrets[apiKey.id] ? apiKey.apiKey : 'ak_****************'}
                    </code>
                    <button
                      onClick={() => toggleSecretVisibility(apiKey.id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      {showSecrets[apiKey.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => copyToClipboard(apiKey.apiKey, 'API Key')}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">API Secret:</span>
                    <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                      {showSecrets[apiKey.id] ? apiKey.apiSecret : 'sk_****************'}
                    </code>
                    <button
                      onClick={() => copyToClipboard(apiKey.apiSecret, 'API Secret')}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                  <span>Rate Limit: {apiKey.rateLimitPerMinute}/min</span>
                  <span>Created: {formatDate(apiKey.createdAt)}</span>
                  <span>Last Used: {formatDate(apiKey.lastUsedAt)}</span>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button className="btn btn-secondary flex items-center gap-1">
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteKey(apiKey.id)}
                  disabled={deleteMutation.isLoading}
                  className="btn btn-secondary flex items-center gap-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">How to use your API keys</h3>
        <div className="space-y-2 text-sm text-blue-800">
          <p>Include your API key and secret in the request headers:</p>
          <code className="block bg-blue-100 p-2 rounded">
            X-API-Key: your_api_key_here<br />
            X-API-Secret: your_api_secret_here
          </code>
          <p>Keep your API keys secure and never share them publicly.</p>
        </div>
      </div>
    </div>
  )
}

export default ApiKeys
