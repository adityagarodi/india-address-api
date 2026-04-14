const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');

// Validation schema for search
const searchSchema = Joi.object({
  q: Joi.string().required().min(2).max(255),
  type: Joi.string().valid('village', 'district', 'state', 'all').default('all'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20)
});

// GET /api/search - Search villages, districts, or states
router.get('/', async (req, res) => {
  try {
    const { error, value } = searchSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details[0].message
      });
    }

    const { q, type, page, limit } = value;
    const offset = (page - 1) * limit;
    const searchTerm = `%${q.toLowerCase()}%`;

    let results = {};

    // Search villages
    if (type === 'village' || type === 'all') {
      const villageQuery = `
        SELECT 
          id, village_name, district_name, state_name, 
          population, households
        FROM villages 
        WHERE village_name ILIKE $1
        ORDER BY population DESC, village_name ASC
        LIMIT $2 OFFSET $3
      `;

      const villageCountQuery = `
        SELECT COUNT(*) as total
        FROM villages 
        WHERE village_name ILIKE $1
      `;

      const [villagesResult, villagesCount] = await Promise.all([
        db.query(villageQuery, [searchTerm, limit, offset]),
        db.query(villageCountQuery, [searchTerm])
      ]);

      results.villages = {
        data: villagesResult.rows,
        total: parseInt(villagesCount.rows[0].total),
        page,
        limit
      };
    }

    // Search districts
    if (type === 'district' || type === 'all') {
      const districtQuery = `
        SELECT DISTINCT 
          district_name, state_name,
          COUNT(*) as village_count,
          SUM(population) as total_population
        FROM villages 
        WHERE district_name ILIKE $1
        GROUP BY district_name, state_name
        ORDER BY total_population DESC
        LIMIT $2 OFFSET $3
      `;

      const districtCountQuery = `
        SELECT COUNT(DISTINCT district_name) as total
        FROM villages 
        WHERE district_name ILIKE $1
      `;

      const [districtsResult, districtsCount] = await Promise.all([
        db.query(districtQuery, [searchTerm, limit, offset]),
        db.query(districtCountQuery, [searchTerm])
      ]);

      results.districts = {
        data: districtsResult.rows,
        total: parseInt(districtsCount.rows[0].total),
        page,
        limit
      };
    }

    // Search states
    if (type === 'state' || type === 'all') {
      const stateQuery = `
        SELECT DISTINCT 
          state_name,
          COUNT(*) as village_count,
          SUM(population) as total_population
        FROM villages 
        WHERE state_name ILIKE $1
        GROUP BY state_name
        ORDER BY total_population DESC
      `;

      const statesResult = await db.query(stateQuery, [searchTerm]);

      results.states = {
        data: statesResult.rows,
        total: statesResult.rows.length
      };
    }

    res.json({
      query: q,
      type,
      results
    });
  } catch (error) {
    console.error('Error searching:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to perform search'
    });
  }
});

// GET /api/search/suggestions - Get search suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 2) {
      return res.json({ suggestions: [] });
    }

    const searchTerm = `%${q.toLowerCase()}%`;
    const limit = 10;

    // Get village name suggestions
    const villageQuery = `
      SELECT DISTINCT village_name as name, 'village' as type, state_name
      FROM villages 
      WHERE village_name ILIKE $1
      LIMIT $2
    `;

    // Get district name suggestions
    const districtQuery = `
      SELECT DISTINCT district_name as name, 'district' as type, state_name
      FROM villages 
      WHERE district_name ILIKE $1
      LIMIT $2
    `;

    // Get state name suggestions
    const stateQuery = `
      SELECT DISTINCT state_name as name, 'state' as type, NULL as state_name
      FROM villages 
      WHERE state_name ILIKE $1
      LIMIT $2
    `;

    const [villages, districts, states] = await Promise.all([
      db.query(villageQuery, [searchTerm, limit]),
      db.query(districtQuery, [searchTerm, limit]),
      db.query(stateQuery, [searchTerm, limit])
    ]);

    const suggestions = [
      ...villages.rows,
      ...districts.rows,
      ...states.rows
    ].slice(0, 15); // Limit total suggestions

    res.json({ suggestions });
  } catch (error) {
    console.error('Error getting suggestions:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to get suggestions'
    });
  }
});

module.exports = router;
