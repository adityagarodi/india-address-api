import React from 'react'
import { Link } from 'react-router-dom'
import { Database, Search, MapPin, BarChart3, TrendingUp, Users, Building2, Key, Clock, Shield, Zap } from 'lucide-react'

const HomePage = () => {
  const features = [
    {
      icon: Database,
      title: 'Comprehensive Coverage',
      description: 'Access complete hierarchical data for all Indian states, districts, sub-districts, and over 600,000 villages.',
      highlight: '600K+ Villages'
    },
    {
      icon: Zap,
      title: 'Lightning Fast API',
      description: 'Sub-100ms response times with Redis caching and optimized database queries for the best performance.',
      highlight: '<100ms Response'
    },
    {
      icon: Key,
      title: 'Simple Integration',
      description: 'RESTful API with clear documentation. Just add your API key and start accessing address data instantly.',
      highlight: 'Easy Setup'
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      description: 'Bank-grade security with API key authentication, rate limiting, and encrypted data transmission.',
      highlight: 'Secure & Reliable'
    }
  ]
  
  const stats = [
    { icon: MapPin, label: 'Geographic Coverage', value: '600,000+ Villages' },
    { icon: Database, label: 'Administrative Units', value: '36 States & UTs' },
    { icon: Clock, label: 'API Performance', value: '<100ms Response' },
    { icon: Users, label: 'Data Points', value: '50+ Fields' }
  ]

  const pricingTiers = [
    {
      name: 'Free',
      price: '₹0',
      requests: '1,000',
      features: ['Basic API access', 'Standard endpoints', 'Community support'],
      color: 'bg-gray-100 border-gray-300',
      buttonColor: 'btn-secondary',
      popular: false
    },
    {
      name: 'Premium',
      price: '₹3,999',
      requests: '10,000',
      features: ['Advanced search', 'Analytics dashboard', 'Email support', 'Priority access'],
      color: 'bg-blue-50 border-blue-300',
      buttonColor: 'btn-primary',
      popular: true
    },
    {
      name: 'Pro',
      price: '₹15,999',
      requests: '100,000',
      features: ['Custom integrations', 'Phone support', 'Advanced analytics', 'SLA guarantee'],
      color: 'bg-purple-50 border-purple-300',
      buttonColor: 'btn-primary',
      popular: false
    },
    {
      name: 'Unlimited',
      price: '₹79,999',
      requests: 'Unlimited',
      features: ['Full API access', 'Dedicated support', 'Custom features', 'White-label options'],
      color: 'bg-green-50 border-green-300',
      buttonColor: 'btn-primary',
      popular: false
    }
  ]

  const useCases = [
    {
      icon: Building2,
      title: 'E-commerce Platforms',
      description: 'Standardized address forms with autocomplete for better user experience and reduced checkout friction.'
    },
    {
      icon: MapPin,
      title: 'Logistics & Delivery',
      description: 'Accurate address validation and routing information for efficient delivery management.'
    },
    {
      icon: Database,
      title: 'Financial Services',
      description: 'KYC verification and address validation for banking, insurance, and fintech applications.'
    },
    {
      icon: Users,
      title: 'Government Services',
      description: 'Citizen services and welfare programs with accurate address data across India.'
    }
  ]
  
  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 text-center space-y-12 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl">
              <Database className="w-10 h-10 text-white" />
            </div>
          </div>
          
          <div className="space-y-6">
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 leading-tight">
              India Address Data API
              <span className="block text-3xl md:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
                Enterprise-Grade Solution
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Production-grade SaaS platform providing comprehensive REST API for India's complete 
              village-level geographical data. Built with cutting-edge technology stack for maximum performance and reliability.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>600,000+ Villages</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>36 States & UTs</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Sub-100ms Response</span>
              </div>
            </div>
            
            <div className="mt-8 text-center">
              <p className="text-lg font-medium text-gray-700 mb-2">Created by Aditya Garodi</p>
              <p className="text-sm text-gray-500">Full-stack developer specializing in modern web applications and APIs</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
              <Link to="/register" className="btn btn-primary text-lg px-8 py-4 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200">
                Start Free Trial
              </Link>
              <Link to="/docs" className="btn btn-secondary text-lg px-8 py-4 border-2 border-gray-300 hover:border-gray-400 transform hover:scale-105 transition-all duration-200">
                View Documentation
              </Link>
            </div>
          </div>
        </div>
      </section>
      
      {/* Stats Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Platform Statistics</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Comprehensive data coverage and performance metrics for enterprise-grade applications.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map(({ icon: Icon, label, value }, index) => (
              <div key={label} className="group bg-white rounded-2xl shadow-lg border border-gray-200 p-8 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                      <Icon className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <div className="text-3xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {value}
                      </div>
                      <div className="text-sm font-medium text-gray-600">{label}</div>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <span className="text-2xl font-bold text-green-600">#{index + 1}</span>
                    </div>
                  </div>
                </div>
                
                <div className="text-center text-gray-600">
                  <p className="text-sm leading-relaxed">
                    {index === 0 && "Complete geographical coverage across all Indian states and union territories"}
                    {index === 1 && "Comprehensive administrative divisions with hierarchical structure"}
                    {index === 2 && "Optimized for high-performance applications with sub-100ms response times"}
                    {index === 3 && "Rich data points with 50+ fields for comprehensive address validation"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="bg-gradient-to-b from-gray-50 to-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Enterprise-Grade Features</h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Built with cutting-edge technology stack and designed for mission-critical applications requiring reliable address data.
            </p>
          </div>
        
          <div className="grid md:grid-cols-2 gap-8">
            {features.map(({ icon: Icon, title, description, highlight }, index) => (
              <div key={title} className="group bg-white rounded-2xl shadow-xl border border-gray-200 p-8 hover:shadow-2xl transition-all duration-300 hover:border-blue-300">
                <div className="flex items-start space-x-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1 min-h-[120px]">
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {title}
                      </h3>
                      <span className="px-3 py-1 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 text-sm font-semibold rounded-full">
                        {highlight}
                      </span>
                    </div>
                    <p className="text-lg text-gray-700 leading-relaxed mt-4">{description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="bg-gradient-to-br from-indigo-50 to-blue-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Industry Applications</h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Trusted by leading enterprises across sectors for mission-critical address validation and geolocation services.
            </p>
          </div>
        
          <div className="grid md:grid-cols-2 gap-8">
            {useCases.map(({ icon: Icon, title, description }, index) => (
              <div key={title} className="group bg-white rounded-2xl shadow-xl border border-gray-200 p-8 hover:shadow-2xl transition-all duration-300 hover:border-blue-300">
                <div className="flex items-start space-x-6">
                  <div className="w-20 h-20 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                    <Icon className="w-10 h-10 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                        {title}
                      </h3>
                      <div className="px-3 py-1 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 text-sm font-medium rounded-full">
                        Enterprise Solution
                      </div>
                    </div>
                    <p className="text-lg text-gray-700 leading-relaxed">{description}</p>
                    <div className="mt-4 flex items-center gap-2 text-sm text-blue-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span>Production Ready</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="bg-gradient-to-br from-gray-50 to-white py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Flexible Pricing Plans</h2>
            <p className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Enterprise-grade solutions with transparent pricing. Scale from free tier to unlimited access as your business grows.
            </p>
          </div>
        
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {pricingTiers.map((tier, index) => (
              <div key={tier.name} className={`group relative bg-white rounded-3xl shadow-2xl border-2 p-8 hover:shadow-3xl transition-all duration-300 ${tier.popular ? 'ring-4 ring-blue-500 border-blue-500' : 'border-gray-200'}`}>
                {tier.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
                    <span className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                      MOST POPULAR
                    </span>
                  </div>
                )}
                
                <div className="text-center">
                  <div className="mb-6">
                    <div className="text-5xl font-bold text-gray-900 leading-tight">
                      {tier.price}
                      <span className="text-2xl font-normal text-gray-600">/month</span>
                    </div>
                    <div className="text-lg text-gray-600">{tier.requests} requests/month</div>
                  </div>
                </div>
                
                <ul className="space-y-4 mb-8 text-left min-h-[200px]">
                  {tier.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start text-gray-700">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3 flex-shrink-0 mt-1">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 8 8">
                          <path d="M2.5 4.5L3 5l2.5-2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                        </svg>
                      </div>
                      <span className="text-sm font-medium">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <div className="mt-auto pt-8">
                  <Link 
                    to="/register" 
                    className={`block w-full py-4 px-6 text-center font-semibold rounded-xl transition-all duration-200 ${
                      tier.popular 
                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 shadow-lg transform hover:scale-105' 
                        : 'bg-gray-100 text-gray-900 hover:bg-gray-200 border-2 border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {tier.name === 'Free' ? 'Get Started Free' : 'Start Free Trial'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div> 
      </section>
      
      {/* CTA Section */}
      <section className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 py-24 overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-10">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-600/20 to-transparent"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Ready to Transform Your Address Data Management?
            </h2>
            <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-4xl mx-auto leading-relaxed">
              Join thousands of enterprises leveraging our enterprise-grade API for reliable, 
              high-performance address validation across India.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Link 
                to="/register" 
                className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-blue-600 bg-white rounded-xl hover:bg-gray-50 transition-all duration-300 transform hover:scale-105 shadow-2xl"
              >
                <span className="relative z-10">Start Free Trial</span>
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link 
                to="/docs" 
                className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white border-2 border-white/30 rounded-xl hover:bg-white/20 hover:border-white/50 transition-all duration-300 transform hover:scale-105"
              >
                <span className="relative z-10">View Documentation</span>
                <div className="absolute inset-0 rounded-xl bg-white/10 backdrop-blur-sm group-hover:bg-white/20 transition-all duration-300"></div>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage