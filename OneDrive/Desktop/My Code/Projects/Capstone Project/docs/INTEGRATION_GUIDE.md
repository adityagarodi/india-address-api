# India Address Data API - Integration Guide

## Quick Start

### 1. Get Your API Key
1. Register at [villageapi.com](https://villageapi.com)
2. Choose your subscription plan
3. Generate API keys from your dashboard
4. Copy your API key and secret

### 2. Make Your First Request

```bash
curl -X GET "https://api.villageapi.com/v1/address/states" \
  -H "X-API-Key: your_api_key" \
  -H "X-API-Secret: your_api_secret"
```

### 3. Expected Response

```json
{
  "success": true,
  "count": 36,
  "data": [
    {
      "id": "state_123",
      "name": "Maharashtra",
      "code": "MH"
    }
  ],
  "meta": {
    "requestId": "req_1234567890",
    "responseTime": 47,
    "rateLimit": {
      "remaining": 4850,
      "limit": 5000,
      "reset": "2024-01-15T00:00:00Z"
    }
  }
}
```

## Authentication

All API requests require authentication using API key and secret:

```http
X-API-Key: your_api_key
X-API-Secret: your_api_secret
```

**Note:** API secret is only required for write operations (POST, PUT, DELETE).

## Core Endpoints

### Get All States
```http
GET /api/v1/address/states
```

**Response:** Array of all Indian states and union territories.

### Get Districts by State
```http
GET /api/v1/address/districts/{stateId}
```

**Response:** Array of districts within the specified state.

### Get Sub-Districts by District
```http
GET /api/v1/address/subdistricts/{districtId}
```

**Response:** Array of sub-districts (tehsils) within the specified district.

### Get Villages by Sub-District
```http
GET /api/v1/address/villages/{subDistrictId}?page=1&limit=50
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (1-100, default: 50)

### Search Addresses
```http
GET /api/v1/address/search?q={query}&type={type}&limit={limit}
```

**Query Parameters:**
- `q` (required): Search query (min 2 characters)
- `type` (optional): Filter by type (state, district, subdistrict, village, all)
- `limit` (optional): Maximum results (1-20, default: 10)

### Autocomplete Suggestions
```http
GET /api/v1/address/autocomplete?q={query}&limit={limit}
```

**Query Parameters:**
- `q` (required): Partial search query (min 2 characters)
- `limit` (optional): Maximum suggestions (1-10, default: 5)

## Integration Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const apiClient = axios.create({
  baseURL: 'https://api.villageapi.com/v1',
  headers: {
    'X-API-Key': 'your_api_key',
    'X-API-Secret': 'your_api_secret'
  }
});

// Get all states
async function getStates() {
  try {
    const response = await apiClient.get('/address/states');
    return response.data.data;
  } catch (error) {
    console.error('Error:', error.response.data);
    throw error;
  }
}

// Search villages
async function searchVillages(query) {
  try {
    const response = await apiClient.get('/address/search', {
      params: { q: query, limit: 10 }
    });
    return response.data.results.villages;
  } catch (error) {
    console.error('Error:', error.response.data);
    throw error;
  }
}
```

### Python

```python
import requests

class IndiaAddressAPI:
    def __init__(self, api_key, api_secret):
        self.base_url = 'https://api.villageapi.com/v1'
        self.headers = {
            'X-API-Key': api_key,
            'X-API-Secret': api_secret,
            'Content-Type': 'application/json'
        }
    
    def get_states(self):
        """Get all Indian states"""
        response = requests.get(
            f'{self.base_url}/address/states',
            headers=self.headers
        )
        response.raise_for_status()
        return response.json()['data']
    
    def search_villages(self, query, limit=10):
        """Search villages by name"""
        response = requests.get(
            f'{self.base_url}/address/search',
            headers=self.headers,
            params={'q': query, 'limit': limit}
        )
        response.raise_for_status()
        return response.json()['results']['villages']
    
    def autocomplete(self, query, limit=5):
        """Get autocomplete suggestions"""
        response = requests.get(
            f'{self.base_url}/address/autocomplete',
            headers=self.headers,
            params={'q': query, 'limit': limit}
        )
        response.raise_for_status()
        return response.json()['suggestions']

# Usage
api = IndiaAddressAPI('your_api_key', 'your_api_secret')
states = api.get_states()
villages = api.search_villages('Delhi')
suggestions = api.autocomplete('Mum')
```

### PHP

```php
<?php

class IndiaAddressAPI {
    private $baseUrl;
    private $apiKey;
    private $apiSecret;
    
    public function __construct($apiKey, $apiSecret) {
        $this->baseUrl = 'https://api.villageapi.com/v1';
        $this->apiKey = $apiKey;
        $this->apiSecret = $apiSecret;
    }
    
    private function makeRequest($endpoint, $params = []) {
        $url = $this->baseUrl . $endpoint;
        if (!empty($params)) {
            $url .= '?' . http_build_query($params);
        }
        
        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'X-API-Key: ' . $this->apiKey,
            'X-API-Secret: ' . $this->apiSecret,
            'Content-Type: application/json'
        ]);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        
        if ($httpCode !== 200) {
            throw new Exception("API request failed with HTTP code: $httpCode");
        }
        
        return json_decode($response, true);
    }
    
    public function getStates() {
        $result = $this->makeRequest('/address/states');
        return $result['data'];
    }
    
    public function searchVillages($query, $limit = 10) {
        $result = $this->makeRequest('/address/search', [
            'q' => $query,
            'limit' => $limit
        ]);
        return $result['results']['villages'];
    }
    
    public function autocomplete($query, $limit = 5) {
        $result = $this->makeRequest('/address/autocomplete', [
            'q' => $query,
            'limit' => $limit
        ]);
        return $result['suggestions'];
    }
}

// Usage
$api = new IndiaAddressAPI('your_api_key', 'your_api_secret');
$states = $api->getStates();
$villages = $api->searchVillages('Delhi');
$suggestions = $api->autocomplete('Mum');
?>
```

## Frontend Integration

### React Hook

```javascript
import { useState, useEffect } from 'react';
import axios from 'axios';

const useAddressAPI = (apiKey, apiSecret) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const apiClient = axios.create({
    baseURL: 'https://api.villageapi.com/v1',
    headers: {
      'X-API-Key': apiKey,
      'X-API-Secret': apiSecret
    }
  });

  const getStates = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/address/states');
      return response.data.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch states');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const searchVillages = async (query, limit = 10) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/address/search', {
        params: { q: query, limit }
      });
      return response.data.results.villages;
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const autocomplete = async (query, limit = 5) => {
    try {
      const response = await apiClient.get('/address/autocomplete', {
        params: { q: query, limit }
      });
      return response.data.suggestions;
    } catch (err) {
      setError(err.response?.data?.message || 'Autocomplete failed');
      throw err;
    }
  };

  return { getStates, searchVillages, autocomplete, loading, error };
};

// Usage in component
const AddressForm = () => {
  const { getStates, searchVillages, autocomplete, loading, error } = useAddressAPI('your_api_key', 'your_api_secret');
  
  const [states, setStates] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [query, setQuery] = useState('');
  
  useEffect(() => {
    getStates().then(setStates).catch(console.error);
  }, []);
  
  useEffect(() => {
    if (query.length >= 2) {
      autocomplete(query).then(setSuggestions).catch(console.error);
    } else {
      setSuggestions([]);
    }
  }, [query]);
  
  return (
    <div>
      {/* Your form implementation */}
    </div>
  );
};
```

### Vue.js Component

```vue
<template>
  <div>
    <input 
      v-model="query" 
      @input="handleInput"
      placeholder="Start typing village name..."
    />
    <ul v-if="suggestions.length > 0">
      <li v-for="suggestion in suggestions" :key="suggestion.name">
        {{ suggestion.display }}
      </li>
    </ul>
  </div>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
      query: '',
      suggestions: [],
      loading: false,
      error: null
    };
  },
  methods: {
    async handleInput() {
      if (this.query.length >= 2) {
        this.loading = true;
        try {
          const response = await axios.get('https://api.villageapi.com/v1/address/autocomplete', {
            params: { q: this.query, limit: 5 },
            headers: {
              'X-API-Key': 'your_api_key',
              'X-API-Secret': 'your_api_secret'
            }
          });
          this.suggestions = response.data.suggestions;
        } catch (error) {
          this.error = error.response?.data?.message || 'Search failed';
        } finally {
          this.loading = false;
        }
      } else {
        this.suggestions = [];
      }
    }
  }
};
</script>
```

## Error Handling

### Common Error Codes

| Code | Error | Description | Solution |
|------|-------|-------------|----------|
| 400 | `INVALID_QUERY` | Invalid request parameters | Check query parameters and format |
| 401 | `INVALID_API_KEY` | Missing or invalid API key | Verify API key and secret |
| 403 | `ACCESS_DENIED` | Insufficient permissions | Check subscription tier |
| 404 | `NOT_FOUND` | Resource not found | Verify endpoint and parameters |
| 429 | `RATE_LIMITED` | Rate limit exceeded | Wait and retry or upgrade plan |
| 500 | `INTERNAL_ERROR` | Server error | Contact support |

### Error Response Format

```json
{
  "success": false,
  "error": "INVALID_API_KEY",
  "message": "API key missing or invalid",
  "meta": {
    "requestId": "req_1234567890",
    "responseTime": 12,
    "rateLimit": {
      "remaining": 0,
      "limit": 5000,
      "reset": "2024-01-15T00:00:00Z"
    }
  }
}
```

## Rate Limiting

### Rate Limits by Plan

| Plan | Requests/Minute | Requests/Day |
|------|------------------|--------------|
| Free | 60 | 5,000 |
| Premium | 500 | 50,000 |
| Pro | 2,000 | 300,000 |
| Unlimited | 5,000 | 1,000,000 |

### Rate Limit Headers

All responses include rate limiting headers:

```http
X-RateLimit-Limit: 5000
X-RateLimit-Remaining: 4850
X-RateLimit-Reset: 1705276800
```

## Best Practices

### 1. Caching
- Cache state and district data (changes rarely)
- Implement client-side caching for autocomplete
- Use appropriate cache headers

### 2. Error Handling
- Always check the `success` field
- Handle rate limiting gracefully
- Implement retry logic with exponential backoff

### 3. Performance
- Use autocomplete for better UX
- Implement debouncing for search inputs
- Paginate large result sets

### 4. Security
- Store API keys securely (environment variables)
- Never expose API secrets in frontend code
- Use HTTPS for all API calls

## SDKs and Libraries

### Official SDKs

We provide official SDKs for popular languages:

- [Node.js SDK](https://github.com/villageapi/node-sdk)
- [Python SDK](https://github.com/villageapi/python-sdk)
- [PHP SDK](https://github.com/villageapi/php-sdk)

### Third-Party Libraries

Community-maintained libraries are also available:

- [Ruby Gem](https://rubygems.org/gems/india-address-api)
- [Go Package](https://pkg.go.dev/github.com/villageapi/go-sdk)
- [Java Library](https://mvnrepository.com/artifact/com.villageapi/java-sdk)

## Support

### Documentation
- [API Reference](https://docs.villageapi.com)
- [Integration Examples](https://github.com/villageapi/examples)
- [Status Page](https://status.villageapi.com)

### Contact Support
- Email: support@villageapi.com
- Slack: [Join our community](https://villageapi.com/slack)
- Twitter: [@villageapi](https://twitter.com/villageapi)

### Community
- [GitHub Discussions](https://github.com/villageapi/discussions)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/india-address-api)
- [Developer Forum](https://forum.villageapi.com)

---

**Ready to integrate?** [Get your API key](https://villageapi.com/register) and start building!
