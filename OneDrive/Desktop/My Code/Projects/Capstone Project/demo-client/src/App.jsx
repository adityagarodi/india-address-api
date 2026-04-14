import React, { useState } from 'react'
import axios from 'axios'
import { Search, MapPin, Building2, User, Phone, Mail, MessageSquare, Check, X, AlertCircle } from 'lucide-react'

// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.villageapi.com/v1'
const API_KEY = import.meta.env.VITE_API_KEY || 'demo_public_key_for_presentations'

// Axios instance with default headers
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-Key': API_KEY,
    'Content-Type': 'application/json'
  }
})

const DemoApp = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    village: '',
    subDistrict: '',
    district: '',
    state: '',
    country: 'India',
    message: ''
  })
  
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [submitStatus, setSubmitStatus] = useState(null)
  const [selectedVillage, setSelectedVillage] = useState(null)

  // Handle village search
  const handleVillageSearch = async (query) => {
    if (query.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    setIsLoading(true)
    try {
      const response = await api.get('/address/autocomplete', {
        params: { q: query, limit: 10 }
      })
      
      if (response.data.success) {
        const villageSuggestions = response.data.suggestions.filter(
          suggestion => suggestion.type === 'village'
        )
        setSuggestions(villageSuggestions)
        setShowSuggestions(villageSuggestions.length > 0)
      }
    } catch (error) {
      console.error('Search error:', error)
      setSuggestions([])
      setShowSuggestions(false)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle village selection
  const handleVillageSelect = (suggestion) => {
    setSelectedVillage(suggestion)
    const addressParts = suggestion.display.split(', ')
    
    setFormData(prev => ({
      ...prev,
      village: suggestion.name,
      subDistrict: addressParts[1] || '',
      district: addressParts[2] || '',
      state: addressParts[3] || '',
      country: 'India'
    }))
    
    setShowSuggestions(false)
    setSuggestions([])
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    
    try {
      // Mock form submission - in real app, this would send to your backend
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      setSubmitStatus('success')
      // Reset form after successful submission
      setTimeout(() => {
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          village: '',
          subDistrict: '',
          district: '',
          state: '',
          country: 'India',
          message: ''
        })
        setSelectedVillage(null)
        setSubmitStatus(null)
      }, 3000)
    } catch (error) {
      setSubmitStatus('error')
      setTimeout(() => setSubmitStatus(null), 3000)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    if (field === 'village') {
      handleVillageSearch(value)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">India Address API Demo</h1>
                <p className="text-sm text-gray-600">Showcasing address autocomplete functionality</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm text-gray-600">API Status</div>
                <div className="text-xs text-green-600 font-medium">Connected</div>
              </div>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Demo Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h2 className="text-lg font-semibold text-blue-900 mb-2">About This Demo</h2>
              <p className="text-blue-800 text-sm">
                This demonstration showcases the India Address API's autocomplete functionality. 
                Start typing in the Village/Area field to see real-time suggestions with complete 
                hierarchical address data (Village, Sub-District, District, State, Country).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                  600K+ Villages
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                  Real-time Search
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                  Hierarchical Data
                </span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                  Maharashtra Only
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Contact Form with Address Autocomplete</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    className="input pl-10"
                    placeholder="Enter your full name"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="input pl-10"
                    placeholder="your.email@example.com"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="input pl-10"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
              
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Village/Area *
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={formData.village}
                    onChange={(e) => handleInputChange('village', e.target.value)}
                    className="input pl-10"
                    placeholder="Start typing village name..."
                    required
                    autoComplete="off"
                  />
                  
                  {/* Loading indicator */}
                  {isLoading && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    </div>
                  )}
                </div>
                
                {/* Suggestions Dropdown */}
                {showSuggestions && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                    {suggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        onClick={() => handleVillageSelect(suggestion)}
                        className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                      >
                        <div className="font-medium text-gray-900">{suggestion.name}</div>
                        <div className="text-sm text-gray-600">{suggestion.display}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Auto-filled Address Fields */}
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sub-District
                </label>
                <input
                  type="text"
                  value={formData.subDistrict}
                  onChange={(e) => handleInputChange('subDistrict', e.target.value)}
                  className="input bg-gray-50"
                  placeholder="Auto-filled"
                  readOnly
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  District
                </label>
                <input
                  type="text"
                  value={formData.district}
                  onChange={(e) => handleInputChange('district', e.target.value)}
                  className="input bg-gray-50"
                  placeholder="Auto-filled"
                  readOnly
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => handleInputChange('state', e.target.value)}
                  className="input bg-gray-50"
                  placeholder="Auto-filled"
                  readOnly
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Message
              </label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                <textarea
                  value={formData.message}
                  onChange={(e) => handleInputChange('message', e.target.value)}
                  className="input pl-10 resize-none"
                  rows={4}
                  placeholder="Enter your message here..."
                ></textarea>
              </div>
            </div>

            {/* Selected Village Info */}
            {selectedVillage && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Check className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-green-900">Address Selected</h3>
                    <p className="text-green-800 text-sm mt-1">
                      {selectedVillage.display}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Status */}
            {submitStatus && (
              <div className={`rounded-lg p-4 ${
                submitStatus === 'success' 
                  ? 'bg-green-50 border border-green-200' 
                  : 'bg-red-50 border border-red-200'
              }`}>
                <div className="flex items-start space-x-3">
                  {submitStatus === 'success' ? (
                    <Check className="w-5 h-5 text-green-600 mt-0.5" />
                  ) : (
                    <X className="w-5 h-5 text-red-600 mt-0.5" />
                  )}
                  <div>
                    <h3 className={`font-medium ${
                      submitStatus === 'success' ? 'text-green-900' : 'text-red-900'
                    }`}>
                      {submitStatus === 'success' ? 'Form Submitted Successfully!' : 'Submission Failed'}
                    </h3>
                    <p className={`text-sm mt-1 ${
                      submitStatus === 'success' ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {submitStatus === 'success' 
                        ? 'Thank you for your submission. We will get back to you soon.'
                        : 'There was an error submitting the form. Please try again.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={isLoading || !formData.village || !formData.fullName || !formData.email}
                className="btn btn-primary w-full flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  'Submit Form'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* API Information */}
        <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">API Integration Details</h3>
          
          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h4 className="font-medium text-gray-900">Endpoint Used</h4>
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                GET /address/autocomplete
              </code>
            </div>
            
            <div className="border-l-4 border-green-500 pl-4">
              <h4 className="font-medium text-gray-900">Response Format</h4>
              <pre className="text-sm bg-gray-100 p-3 rounded overflow-x-auto">
{`{
  "success": true,
  "query": "Mani",
  "suggestions": [
    {
      "name": "Manibeli",
      "type": "village",
      "display": "Manibeli, Akkalkuwa, Nandurbar, Maharashtra, India",
      "code": "525002"
    }
  ]
}`}
              </pre>
            </div>
            
            <div className="border-l-4 border-purple-500 pl-4">
              <h4 className="font-medium text-gray-900">Integration Benefits</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>Real-time autocomplete with sub-100ms response time</li>
                <li>Complete hierarchical address data in single API call</li>
                <li>Standardized format ready for drop-down menus</li>
                <li>Reduced form friction and improved user experience</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-800 text-white py-8 mt-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <MapPin className="w-5 h-5" />
            <span className="font-semibold">India Address API Demo</span>
          </div>
          <p className="text-gray-400 text-sm">
            This is a demonstration of the India Address Data API. 
            For production use, please register at{' '}
            <a href="https://villageapi.com" className="text-blue-400 hover:text-blue-300">
              villageapi.com
            </a>
          </p>
          <div className="mt-4 text-xs text-gray-500">
            Demo API Key: {API_KEY} | Limited to Maharashtra state data | 100 requests/day
          </div>
        </div>
      </div>
    </div>
  )
}

export default DemoApp
