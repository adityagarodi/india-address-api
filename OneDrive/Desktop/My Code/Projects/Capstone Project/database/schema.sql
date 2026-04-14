-- India Address Data API - SaaS Platform Database Schema
-- PostgreSQL Schema for B2B Address Data Service

-- Create database (if needed)
-- CREATE DATABASE address_api_db;

-- Users table for B2B clients
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    company_name VARCHAR(255),
    contact_name VARCHAR(255),
    phone VARCHAR(20),
    
    -- Subscription details
    subscription_tier VARCHAR(20) DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium', 'pro', 'unlimited')),
    subscription_status VARCHAR(20) DEFAULT 'active' CHECK (subscription_status IN ('active', 'inactive', 'suspended', 'cancelled')),
    subscription_expires_at TIMESTAMP,
    
    -- Usage limits
    monthly_request_limit INTEGER DEFAULT 1000,
    current_month_requests INTEGER DEFAULT 0,
    last_reset_date DATE DEFAULT CURRENT_DATE,
    
    -- Metadata
    is_verified BOOLEAN DEFAULT FALSE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- API Keys table
CREATE TABLE IF NOT EXISTS api_keys (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    key_name VARCHAR(100) NOT NULL,
    api_key VARCHAR(64) UNIQUE NOT NULL,
    api_secret VARCHAR(64) NOT NULL,
    
    -- Key permissions and limits
    permissions JSONB DEFAULT '[]', -- Array of allowed endpoints
    rate_limit_per_minute INTEGER DEFAULT 60,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    last_used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Usage tracking table
CREATE TABLE IF NOT EXISTS api_usage (
    id SERIAL PRIMARY KEY,
    api_key_id INTEGER REFERENCES api_keys(id) ON DELETE CASCADE,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    response_status INTEGER NOT NULL,
    response_time_ms INTEGER,
    
    -- Request details
    request_ip INET,
    user_agent TEXT,
    
    -- Timestamp
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- States table for reference
CREATE TABLE IF NOT EXISTS states (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(10) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Districts table for reference
CREATE TABLE IF NOT EXISTS districts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    code VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(name, state_id)
);

-- Sub-districts table (tehsils)
CREATE TABLE IF NOT EXISTS subdistricts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    code VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(name, district_id)
);

-- Main villages table
CREATE TABLE IF NOT EXISTS villages (
    id SERIAL PRIMARY KEY,
    village_name VARCHAR(255) NOT NULL,
    subdistrict_id INTEGER REFERENCES subdistricts(id) ON DELETE CASCADE,
    district_id INTEGER REFERENCES districts(id) ON DELETE CASCADE,
    state_id INTEGER REFERENCES states(id) ON DELETE CASCADE,
    
    -- Denormalized for performance
    district_name VARCHAR(255) NOT NULL,
    state_name VARCHAR(255) NOT NULL,
    subdistrict_name VARCHAR(255),
    
    -- Population and demographics
    population INTEGER DEFAULT 0,
    male_population INTEGER DEFAULT 0,
    female_population INTEGER DEFAULT 0,
    households INTEGER DEFAULT 0,
    literacy_rate DECIMAL(5,2),
    
    -- Geographic information
    area_sq_km DECIMAL(10,2),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    elevation INTEGER,
    pin_code VARCHAR(10),
    
    -- Administrative codes
    village_code VARCHAR(20),
    district_code VARCHAR(20),
    state_code VARCHAR(20),
    
    -- Metadata
    census_year INTEGER DEFAULT 2011,
    data_source VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_villages_name ON villages(village_name);
CREATE INDEX IF NOT EXISTS idx_villages_district ON villages(district_name);
CREATE INDEX IF NOT EXISTS idx_villages_state ON villages(state_name);
CREATE INDEX IF NOT EXISTS idx_villages_population ON villages(population);
CREATE INDEX IF NOT EXISTS idx_villages_pin_code ON villages(pin_code);
CREATE INDEX IF NOT EXISTS idx_villages_composite ON villages(state_name, district_name, village_name);

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_villages_search ON villages USING gin(to_tsvector('english', village_name || ' ' || district_name || ' ' || state_name));

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_villages_updated_at BEFORE UPDATE
    ON villages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_states_updated_at BEFORE UPDATE
    ON states FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_districts_updated_at BEFORE UPDATE
    ON districts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for common queries
CREATE OR REPLACE VIEW village_summary AS
SELECT 
    state_name,
    district_name,
    COUNT(*) as village_count,
    SUM(population) as total_population,
    SUM(households) as total_households,
    AVG(population) as avg_population,
    AVG(literacy_rate) as avg_literacy_rate
FROM villages
GROUP BY state_name, district_name
ORDER BY state_name, district_name;

CREATE OR REPLACE VIEW state_summary AS
SELECT 
    state_name,
    COUNT(*) as village_count,
    COUNT(DISTINCT district_name) as district_count,
    SUM(population) as total_population,
    SUM(households) as total_households,
    AVG(population) as avg_population,
    AVG(literacy_rate) as avg_literacy_rate
FROM villages
GROUP BY state_name
ORDER BY state_name;

-- Insert sample states (can be updated later)
INSERT INTO states (name, code) VALUES 
('Andhra Pradesh', 'AP'),
('Arunachal Pradesh', 'AR'),
('Assam', 'AS'),
('Bihar', 'BR'),
('Chhattisgarh', 'CT'),
('Goa', 'GA'),
('Gujarat', 'GJ'),
('Haryana', 'HR'),
('Himachal Pradesh', 'HP'),
('Jharkhand', 'JH'),
('Karnataka', 'KA'),
('Kerala', 'KL'),
('Madhya Pradesh', 'MP'),
('Maharashtra', 'MH'),
('Manipur', 'MN'),
('Meghalaya', 'ML'),
('Mizoram', 'MZ'),
('Nagaland', 'NL'),
('Odisha', 'OR'),
('Punjab', 'PB'),
('Rajasthan', 'RJ'),
('Sikkim', 'SK'),
('Tamil Nadu', 'TN'),
('Telangana', 'TG'),
('Tripura', 'TR'),
('Uttar Pradesh', 'UP'),
('Uttarakhand', 'UK'),
('West Bengal', 'WB'),
('Andaman and Nicobar Islands', 'AN'),
('Chandigarh', 'CH'),
('Dadra and Nagar Haveli', 'DN'),
('Daman and Diu', 'DD'),
('Lakshadweep', 'LD'),
('Delhi', 'DL'),
('Puducherry', 'PY')
ON CONFLICT (name) DO NOTHING;

-- Grant permissions (adjust as needed)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO villages_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO villages_user;
