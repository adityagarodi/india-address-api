const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const router = express.Router();
const prisma = new PrismaClient();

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

// Format village data for dropdown usage
const formatVillageForDropdown = (village) => ({
  value: village.id,
  label: village.name,
  fullAddress: `${village.name}, ${village.subDistrict.name}, ${village.district.name}, ${village.state.name}, India`,
  hierarchy: {
    village: village.name,
    subDistrict: village.subDistrict.name,
    district: village.district.name,
    state: village.state.name,
    country: 'India'
  }
});

// GET /api/v1/address/states - Get all Indian states
router.get('/states', async (req, res) => {
  try {
    const redis = req.app.get('redis');
    const cacheKey = 'states:list';
    
    // Try cache first
    let states = await getCachedData(redis, cacheKey);
    
    if (!states) {
      const statesData = await prisma.state.findMany({
        select: {
          id: true,
          name: true,
          code: true
        },
        orderBy: {
          name: 'asc'
        }
      });
      
      states = statesData;
      
      // Cache the result
      await setCachedData(redis, cacheKey, states);
    }

    res.json({
      success: true,
      count: states.length,
      data: states
    });

  } catch (error) {
    console.error('Error fetching states:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch states'
    });
  }
});

// GET /api/v1/address/districts/:stateId - Get districts by state
router.get('/districts/:stateId', [
  query('stateId').notEmpty().withMessage('State ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_QUERY',
        message: 'State ID is required',
        details: errors.array()
      });
    }

    const { stateId } = req.params;
    const redis = req.app.get('redis');
    const cacheKey = `districts:${stateId}`;
    
    // Try cache first
    let districts = await getCachedData(redis, cacheKey);
    
    if (!districts) {
      const districtsData = await prisma.district.findMany({
        where: {
          stateId: stateId
        },
        select: {
          id: true,
          name: true,
          code: true,
          state: {
            select: {
              name: true
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      });
      
      districts = districtsData;
      
      // Cache the result
      await setCachedData(redis, cacheKey, districts);
    }

    if (districts.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'No districts found for this state'
      });
    }

    res.json({
      success: true,
      count: districts.length,
      data: districts
    });

  } catch (error) {
    console.error('Error fetching districts:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch districts'
    });
  }
});

// GET /api/v1/address/subdistricts/:districtId - Get sub-districts by district
router.get('/subdistricts/:districtId', async (req, res) => {
  try {
    const { districtId } = req.params;
    const redis = req.app.get('redis');
    const cacheKey = `subdistricts:${districtId}`;
    
    // Try cache first
    let subdistricts = await getCachedData(redis, cacheKey);
    
    if (!subdistricts) {
      const subdistrictsData = await prisma.subDistrict.findMany({
        where: {
          districtId: districtId
        },
        select: {
          id: true,
          name: true,
          code: true,
          district: {
            select: {
              name: true,
              state: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: {
          name: 'asc'
        }
      });
      
      subdistricts = subdistrictsData;
      
      // Cache the result
      await setCachedData(redis, cacheKey, subdistricts);
    }

    if (subdistricts.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'NOT_FOUND',
        message: 'No sub-districts found'
      });
    }

    res.json({
      success: true,
      count: subdistricts.length,
      data: subdistricts
    });

  } catch (error) {
    console.error('Error fetching sub-districts:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch sub-districts'
    });
  }
});

// GET /api/v1/address/villages/:subDistrictId - Get villages by sub-district
router.get('/villages/:subDistrictId', [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
], async (req, res) => {
  try {
    const { subDistrictId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    
    const redis = req.app.get('redis');
    const cacheKey = `villages:${subDistrictId}:${page}:${limit}`;
    
    // Try cache first
    let villages = await getCachedData(redis, cacheKey);
    
    if (!villages) {
      // Get total count first
      const totalCount = await prisma.village.count({
        where: {
          subDistrictId: subDistrictId
        }
      });
      
      // Get villages data
      const villagesData = await prisma.village.findMany({
        where: {
          subDistrictId: subDistrictId
        },
        select: {
          id: true,
          name: true,
          code: true,
          population: true,
          households: true,
          pinCode: true,
          subDistrict: {
            select: {
              name: true,
              district: {
                select: {
                  name: true,
                  state: {
                    select: {
                      name: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: {
          name: 'asc'
        },
        skip,
        take: limit
      });
      
      villages = {
        data: villagesData.map(formatVillageForDropdown),
        pagination: {
          currentPage: page,
          perPage: limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        }
      };
      
      // Cache the result
      await setCachedData(redis, cacheKey, villages);
    }

    res.json({
      success: true,
      ...villages
    });

  } catch (error) {
    console.error('Error fetching villages:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to fetch villages'
    });
  }
});

// GET /api/v1/address/search - Search with autocomplete
router.get('/search', [
  query('q').isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('type').optional().isIn(['state', 'district', 'subdistrict', 'village', 'all']),
  query('limit').optional().isInt({ min: 1, max: 20 }).toInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_QUERY',
        message: 'Search query must be at least 2 characters',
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
        const stateResults = await prisma.state.findMany({
          where: {
            name: {
              contains: q,
              mode: 'insensitive'
            }
          },
          select: {
            id: true,
            name: true,
            code: true
          },
          orderBy: {
            name: 'asc'
          },
          take: limit
        });
        results.results.states = stateResults;
      }
      
      // Search districts
      if (type === 'all' || type === 'district') {
        const districtResults = await prisma.district.findMany({
          where: {
            name: {
              contains: q,
              mode: 'insensitive'
            }
          },
          select: {
            id: true,
            name: true,
            code: true,
            state: {
              select: {
                name: true
              }
            }
          },
          orderBy: {
            name: 'asc'
          },
          take: limit
        });
        results.results.districts = districtResults;
      }
      
      // Search sub-districts
      if (type === 'all' || type === 'subdistrict') {
        const subdistrictResults = await prisma.subDistrict.findMany({
          where: {
            name: {
              contains: q,
              mode: 'insensitive'
            }
          },
          select: {
            id: true,
            name: true,
            code: true,
            district: {
              select: {
                name: true,
                state: {
                  select: {
                    name: true
                  }
                }
              }
            }
          },
          orderBy: {
            name: 'asc'
          },
          take: limit
        });
        results.results.subdistricts = subdistrictResults;
      }
      
      // Search villages
      if (type === 'all' || type === 'village') {
        const villageResults = await prisma.village.findMany({
          where: {
            name: {
              contains: q,
              mode: 'insensitive'
            }
          },
          select: {
            id: true,
            name: true,
            code: true,
            population: true,
            pinCode: true,
            subDistrict: {
              select: {
                name: true,
                district: {
                  select: {
                    name: true,
                    state: {
                      select: {
                        name: true
                      }
                    }
                  }
                }
              }
            }
          },
          orderBy: {
            name: 'asc'
          },
          take: limit
        });
        results.results.villages = villageResults.map(formatVillageForDropdown);
      }
      
      // Cache the result
      await setCachedData(redis, cacheKey, results);
    }

    res.json({
      success: true,
      ...results
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Search failed'
    });
  }
});

// GET /api/v1/address/autocomplete - Autocomplete suggestions
router.get('/autocomplete', [
  query('q').isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('limit').optional().isInt({ min: 1, max: 10 }).toInt()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_QUERY',
        message: 'Search query must be at least 2 characters',
        details: errors.array()
      });
    }

    const { q, limit = 5 } = req.query;
    const searchTerm = `%${q.toLowerCase()}%`;
    
    // Get suggestions from all levels
    const suggestions = [];
    
    // States
    const stateResults = await prisma.state.findMany({
      where: {
        name: {
          contains: q,
          mode: 'insensitive'
        }
      },
      select: {
        name: true,
        code: true
      },
      orderBy: {
        name: 'asc'
      },
      take: Math.ceil(limit/4)
    });
    
    suggestions.push(...stateResults.map(row => ({
      ...row,
      type: 'state',
      display: `${row.name} (State)`
    })));
    
    // Districts
    const districtResults = await prisma.district.findMany({
      where: {
        name: {
          contains: q,
          mode: 'insensitive'
        }
      },
      select: {
        name: true,
        code: true,
        state: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      },
      take: Math.ceil(limit/4)
    });
    
    suggestions.push(...districtResults.map(row => ({
      ...row,
      type: 'district',
      display: `${row.name}, ${row.state.name} (District)`
    })));
    
    // Villages
    const villageResults = await prisma.village.findMany({
      where: {
        name: {
          contains: q,
          mode: 'insensitive'
        }
      },
      select: {
        name: true,
        code: true,
        subDistrict: {
          select: {
            district: {
              select: {
                name: true,
                state: {
                  select: {
                    name: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        name: 'asc'
      },
      take: Math.ceil(limit/2)
    });
    
    suggestions.push(...villageResults.map(row => ({
      ...row,
      type: 'village',
      display: `${row.name}, ${row.subDistrict.district.name}, ${row.subDistrict.district.state.name} (Village)`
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
      success: true,
      query: q,
      suggestions: suggestions.slice(0, limit)
    });

  } catch (error) {
    console.error('Autocomplete error:', error);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to get suggestions'
    });
  }
});

module.exports = router;
