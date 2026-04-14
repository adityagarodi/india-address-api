const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');

// Validation schemas
const villageQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  state: Joi.string().optional(),
  district: Joi.string().optional()
});

const villageIdSchema = Joi.object({
  id: Joi.number().integer().required()
});

// GET /api/villages - Get all villages with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const { error, value } = villageQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details[0].message
      });
    }

    const { page, limit, state, district } = value;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (state) {
      whereClause += ` AND state_name ILIKE $${paramIndex}`;
      params.push(`%${state}%`);
      paramIndex++;
    }

    if (district) {
      whereClause += ` AND district_name ILIKE $${paramIndex}`;
      params.push(`%${district}%`);
      paramIndex++;
    }

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total 
      FROM villages 
      ${whereClause}
    `;
    const countResult = await db.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);

    // Get villages data
    const villagesQuery = `
      SELECT 
        id, village_name, district_name, state_name, 
        population, households, area_sq_km, pin_code,
        created_at, updated_at
      FROM villages 
      ${whereClause}
      ORDER BY village_name ASC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(limit, offset);

    const villagesResult = await db.query(villagesQuery, params);

    res.json({
      data: villagesResult.rows,
      pagination: {
        current_page: page,
        per_page: limit,
        total: total,
        total_pages: Math.ceil(total / limit),
        has_next: page * limit < total,
        has_prev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching villages:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch villages data'
    });
  }
});

// GET /api/villages/:id - Get specific village details
router.get('/:id', async (req, res) => {
  try {
    const { error, value } = villageIdSchema.validate(req.params);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details[0].message
      });
    }

    const { id } = value;

    const query = `
      SELECT 
        id, village_name, district_name, state_name, 
        population, households, area_sq_km, pin_code,
        latitude, longitude, elevation, literacy_rate,
        male_population, female_population, 
        created_at, updated_at
      FROM villages 
      WHERE id = $1
    `;

    const result = await db.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Village not found'
      });
    }

    res.json({
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching village:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch village data'
    });
  }
});

// POST /api/villages - Create new village (admin functionality)
router.post('/', async (req, res) => {
  try {
    const villageSchema = Joi.object({
      village_name: Joi.string().required().max(255),
      district_name: Joi.string().required().max(255),
      state_name: Joi.string().required().max(255),
      population: Joi.number().integer().min(0).optional(),
      households: Joi.number().integer().min(0).optional(),
      area_sq_km: Joi.number().min(0).optional(),
      pin_code: Joi.string().max(10).optional(),
      latitude: Joi.number().optional(),
      longitude: Joi.number().optional(),
      elevation: Joi.number().optional(),
      literacy_rate: Joi.number().min(0).max(100).optional(),
      male_population: Joi.number().integer().min(0).optional(),
      female_population: Joi.number().integer().min(0).optional()
    });

    const { error, value } = villageSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details[0].message
      });
    }

    const fields = Object.keys(value);
    const placeholders = fields.map((_, index) => `$${index + 1}`).join(', ');
    const values = Object.values(value);

    const query = `
      INSERT INTO villages (${fields.join(', ')})
      VALUES (${placeholders})
      RETURNING *
    `;

    const result = await db.query(query, values);

    res.status(201).json({
      data: result.rows[0],
      message: 'Village created successfully'
    });
  } catch (error) {
    console.error('Error creating village:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to create village'
    });
  }
});

module.exports = router;
