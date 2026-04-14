const express = require('express');
const { query, validationResult } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Cache duration in seconds
const CACHE_DURATION = 3600; // 1 hour

// Helper function for Redis caching
const getCachedData = async (redis, key) => {
  try {
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Cache get error:', error);
    return null;
  }
};

const setCachedData = async (redis, key, data) => {
  try {
    await redis.setEx(key, CACHE_DURATION, JSON.stringify(data));
  } catch (error) {
    console.error('Cache set error:', error);
  }
};

// GET /api/address/states - Get all Indian states
router.get('/states', async (req, res) => {
  try {
    const redis = req.app.get('redis');
    const cacheKey = 'states:list';
    
    // Try cache first
    let states = await getCachedData(redis, cacheKey);
    
    if (!states) {
      const query = `
        SELECT id, name, code 
        FROM states 
        ORDER BY name ASC
      `;
      
      const result = await db.query(query);
      states = result.rows;
      
      // Cache the result
      await setCachedData(redis, cacheKey, states);
    }

    res.json({
      data: states,
      total: states.length,
      cached: !!states
    });

  } catch (error) {
    console.error('Error fetching states:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch states'
    });
  }
});

// GET /api/address/districts/:state - Get districts by state
router.get('/districts/:state', [
  query('state').notEmpty().withMessage('State parameter required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { state } = req.params;
    const redis = req.app.get('redis');
    const cacheKey = `districts:${state}`;
    
    // Try cache first
    let districts = await getCachedData(redis, cacheKey);
    
    if (!districts) {
      const query = `
        SELECT d.id, d.name, d.code, s.name as state_name
        FROM districts d
        JOIN states s ON d.state_id = s.id
        WHERE s.name ILIKE $1
        ORDER BY d.name ASC
      `;
      
      const result = await db.query(query, [`%${state}%`]);
      districts = result.rows;
      
      // Cache the result
      await setCachedData(redis, cacheKey, districts);
    }

    if (districts.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No districts found for this state'
      });
    }

    res.json({
      state: districts[0].state_name,
      data: districts,
      total: districts.length
    });

  } catch (error) {
    console.error('Error fetching districts:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch districts'
    });
  }
});

// GET /api/address/subdistricts/:state/:district - Get sub-districts
router.get('/subdistricts/:state/:district', async (req, res) => {
  try {
    const { state, district } = req.params;
    const redis = req.app.get('redis');
    const cacheKey = `subdistricts:${state}:${district}`;
    
    // Try cache first
    let subdistricts = await getCachedData(redis, cacheKey);
    
    if (!subdistricts) {
      const query = `
        SELECT sd.id, sd.name, sd.code, d.name as district_name, s.name as state_name
        FROM subdistricts sd
        JOIN districts d ON sd.district_id = d.id
        JOIN states s ON d.state_id = s.id
        WHERE s.name ILIKE $1 AND d.name ILIKE $2
        ORDER BY sd.name ASC
      `;
      
      const result = await db.query(query, [`%${state}%`, `%${district}%`]);
      subdistricts = result.rows;
      
      // Cache the result
      await setCachedData(redis, cacheKey, subdistricts);
    }

    if (subdistricts.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No sub-districts found'
      });
    }

    res.json({
      state: subdistricts[0].state_name,
      district: subdistricts[0].district_name,
      data: subdistricts,
      total: subdistricts.length
    });

  } catch (error) {
    console.error('Error fetching sub-districts:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch sub-districts'
    });
  }
});

// GET /api/address/villages/:state/:district/:subdistrict - Get villages
router.get('/villages/:state/:district/:subdistrict', [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
], async (req, res) => {
  try {
    const { state, district, subdistrict } = req.params;
    const page = req.query.page || 1;
    const limit = req.query.limit || 50;
    const offset = (page - 1) * limit;
    
    const redis = req.app.get('redis');
    const cacheKey = `villages:${state}:${district}:${subdistrict}:${page}:${limit}`;
    
    // Try cache first
    let villages = await getCachedData(redis, cacheKey);
    
    if (!villages) {
      // Get total count first
      const countQuery = `
        SELECT COUNT(*) as total
        FROM villages v
        JOIN subdistricts sd ON v.subdistrict_id = sd.id
        JOIN districts d ON v.district_id = d.id
        JOIN states s ON v.state_id = s.id
        WHERE s.name ILIKE $1 AND d.name ILIKE $2 AND sd.name ILIKE $3
      `;
      
      const countResult = await db.query(countQuery, [
        `%${state}%`, `%${district}%`, `%${subdistrict}%`
      ]);
      const total = parseInt(countResult.rows[0].total);
      
      // Get villages data
      const villagesQuery = `
        SELECT v.id, v.village_name, v.pin_code, v.population,
               sd.name as subdistrict_name, d.name as district_name, s.name as state_name
        FROM villages v
        JOIN subdistricts sd ON v.subdistrict_id = sd.id
        JOIN districts d ON v.district_id = d.id
        JOIN states s ON v.state_id = s.id
        WHERE s.name ILIKE $1 AND d.name ILIKE $2 AND sd.name ILIKE $3
        ORDER BY v.village_name ASC
        LIMIT $4 OFFSET $5
      `;
      
      const villagesResult = await db.query(villagesQuery, [
        `%${state}%`, `%${district}%`, `%${subdistrict}%`, limit, offset
      ]);
      
      villages = {
        data: villagesResult.rows,
        pagination: {
          currentPage: page,
          perPage: limit,
          total: total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      };
      
      // Cache the result
      await setCachedData(redis, cacheKey, villages);
    }

    res.json(villages);

  } catch (error) {
    console.error('Error fetching villages:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch villages'
    });
  }
});

// GET /api/address/search - Search with autocomplete
router.get('/search', [
  query('q').isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('type').optional().isIn(['state', 'district', 'subdistrict', 'village', 'all']),
  query('limit').optional().isInt({ min: 1, max: 20 }).toInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { q, type = 'all', limit = 10 } = req.query;
    const searchTerm = `%${q.toLowerCase()}%`;
    const redis = req.app.get('redis');
    const cacheKey = `search:${q}:${type}:${limit}`;
    
    // Try cache first
    let results = await getCachedData(redis, cacheKey);
    
    if (!results) {
      results = { query: q, type, results: {} };
      
      // Search states
      if (type === 'all' || type === 'state') {
        const stateQuery = `
          SELECT id, name as state_name, 'state' as type
          FROM states 
          WHERE name ILIKE $1
          ORDER BY name ASC
          LIMIT $2
        `;
        const stateResult = await db.query(stateQuery, [searchTerm, limit]);
        results.results.states = stateResult.rows;
      }
      
      // Search districts
      if (type === 'all' || type === 'district') {
        const districtQuery = `
          SELECT d.id, d.name as district_name, s.name as state_name, 'district' as type
          FROM districts d
          JOIN states s ON d.state_id = s.id
          WHERE d.name ILIKE $1
          ORDER BY d.name ASC
          LIMIT $2
        `;
        const districtResult = await db.query(districtQuery, [searchTerm, limit]);
        results.results.districts = districtResult.rows;
      }
      
      // Search sub-districts
      if (type === 'all' || type === 'subdistrict') {
        const subdistrictQuery = `
          SELECT sd.id, sd.name as subdistrict_name, d.name as district_name, 
                 s.name as state_name, 'subdistrict' as type
          FROM subdistricts sd
          JOIN districts d ON sd.district_id = d.id
          JOIN states s ON d.state_id = s.id
          WHERE sd.name ILIKE $1
          ORDER BY sd.name ASC
          LIMIT $2
        `;
        const subdistrictResult = await db.query(subdistrictQuery, [searchTerm, limit]);
        results.results.subdistricts = subdistrictResult.rows;
      }
      
      // Search villages
      if (type === 'all' || type === 'village') {
        const villageQuery = `
          SELECT v.id, v.village_name, v.pin_code, v.population,
                 sd.name as subdistrict_name, d.name as district_name, 
                 s.name as state_name, 'village' as type
          FROM villages v
          JOIN subdistricts sd ON v.subdistrict_id = sd.id
          JOIN districts d ON v.district_id = d.id
          JOIN states s ON v.state_id = s.id
          WHERE v.village_name ILIKE $1
          ORDER BY v.village_name ASC
          LIMIT $2
        `;
        const villageResult = await db.query(villageQuery, [searchTerm, limit]);
        results.results.villages = villageResult.rows;
      }
      
      // Cache the result
      await setCachedData(redis, cacheKey, results);
    }

    res.json(results);

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      error: 'Search Error',
      message: 'Search failed'
    });
  }
});

// GET /api/address/autocomplete - Autocomplete suggestions
router.get('/autocomplete', [
  query('q').isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('limit').optional().isInt({ min: 1, max: 10 }).toInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation Error',
        details: errors.array()
      });
    }

    const { q, limit = 5 } = req.query;
    const searchTerm = `%${q.toLowerCase()}%`;
    
    // Get suggestions from all levels
    const suggestions = [];
    
    // States
    const stateQuery = `
      SELECT name, 'state' as type, state_name as parent
      FROM states 
      WHERE name ILIKE $1
      ORDER BY name ASC
      LIMIT $2
    `;
    const stateResult = await db.query(stateQuery, [searchTerm, Math.ceil(limit/4)]);
    suggestions.push(...stateResult.rows.map(row => ({
      ...row,
      display: `${row.name} (State)`
    })));
    
    // Districts
    const districtQuery = `
      SELECT d.name, 'district' as type, s.name as state_name as parent
      FROM districts d
      JOIN states s ON d.state_id = s.id
      WHERE d.name ILIKE $1
      ORDER BY d.name ASC
      LIMIT $2
    `;
    const districtResult = await db.query(districtQuery, [searchTerm, Math.ceil(limit/4)]);
    suggestions.push(...districtResult.rows.map(row => ({
      ...row,
      display: `${row.name}, ${row.state_name} (District)`
    })));
    
    // Villages
    const villageQuery = `
      SELECT v.village_name as name, 'village' as type, 
             CONCAT(d.name, ', ', s.name) as parent
      FROM villages v
      JOIN districts d ON v.district_id = d.id
      JOIN states s ON v.state_id = s.id
      WHERE v.village_name ILIKE $1
      ORDER BY v.village_name ASC
      LIMIT $2
    `;
    const villageResult = await db.query(villageQuery, [searchTerm, Math.ceil(limit/2)]);
    suggestions.push(...villageResult.rows.map(row => ({
      ...row,
      display: `${row.name}, ${row.parent} (Village)`
    })));
    
    // Sort by relevance (exact matches first)
    suggestions.sort((a, b) => {
      const aExact = a.name.toLowerCase() === q.toLowerCase();
      const bExact = b.name.toLowerCase() === q.toLowerCase();
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return a.name.localeCompare(b.name);
    });
    
    res.json({
      query: q,
      suggestions: suggestions.slice(0, limit)
    });

  } catch (error) {
    console.error('Autocomplete error:', error);
    res.status(500).json({
      error: 'Autocomplete Error',
      message: 'Failed to get suggestions'
    });
  }
});

module.exports = router;
