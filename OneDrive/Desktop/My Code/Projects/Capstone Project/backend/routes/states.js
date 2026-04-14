const express = require('express');
const router = express.Router();
const db = require('../config/database');

// GET /api/states - Get all states
router.get('/', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT state_name, 
             COUNT(*) as village_count,
             SUM(population) as total_population,
             SUM(households) as total_households
      FROM villages 
      GROUP BY state_name
      ORDER BY state_name ASC
    `;

    const result = await db.query(query);

    res.json({
      data: result.rows,
      total_states: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching states:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch states data'
    });
  }
});

// GET /api/states/:state/districts - Get districts by state
router.get('/:state/districts', async (req, res) => {
  try {
    const { state } = req.params;

    const query = `
      SELECT DISTINCT district_name,
             COUNT(*) as village_count,
             SUM(population) as total_population,
             SUM(households) as total_households
      FROM villages 
      WHERE state_name ILIKE $1
      GROUP BY district_name
      ORDER BY district_name ASC
    `;

    const result = await db.query(query, [`%${state}%`]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No districts found for this state'
      });
    }

    res.json({
      state: state,
      data: result.rows,
      total_districts: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching districts:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch districts data'
    });
  }
});

// GET /api/states/:state/statistics - Get state statistics
router.get('/:state/statistics', async (req, res) => {
  try {
    const { state } = req.params;

    const query = `
      SELECT 
        COUNT(*) as total_villages,
        SUM(population) as total_population,
        SUM(households) as total_households,
        SUM(area_sq_km) as total_area,
        AVG(population) as avg_population_per_village,
        AVG(households) as avg_households_per_village,
        AVG(literacy_rate) as avg_literacy_rate,
        MAX(population) as max_population,
        MIN(population) as min_population
      FROM villages 
      WHERE state_name ILIKE $1
    `;

    const result = await db.query(query, [`%${state}%`]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'State not found'
      });
    }

    res.json({
      state: state,
      statistics: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching state statistics:', error);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch state statistics'
    });
  }
});

module.exports = router;
