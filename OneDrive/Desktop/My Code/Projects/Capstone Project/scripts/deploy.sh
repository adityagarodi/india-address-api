#!/bin/bash

# India Address API Deployment Script
# This script handles the complete deployment process

set -e

echo "=== India Address API Deployment Script ==="
echo "Starting deployment process..."

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "Installing Vercel CLI..."
    npm install -g vercel
fi

# Check if Prisma CLI is installed
if ! command -v prisma &> /dev/null; then
    echo "Installing Prisma CLI..."
    npm install -g prisma
fi

# Set environment variables
echo "Setting up environment variables..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "Please update .env file with your actual values before proceeding."
    echo "After updating, run this script again."
    exit 1
fi

# Install dependencies
echo "Installing dependencies..."
npm install

# Generate Prisma client
echo "Generating Prisma client..."
npx prisma generate

# Deploy database schema
echo "Deploying database schema..."
npx prisma db push

# Seed database with initial data
echo "Seeding database with initial data..."
if [ -f scripts/seed.js ]; then
    node scripts/seed.js
fi

# Deploy to Vercel
echo "Deploying to Vercel..."
vercel --prod

echo "=== Deployment Complete ==="
echo "Your API is now live!"
echo ""
echo "Next steps:"
echo "1. Test your API endpoints"
echo "2. Set up custom domains"
echo "3. Configure monitoring"
echo "4. Test the demo client"
echo ""
echo "API URL: https://api.villageapi.com"
echo "Frontend URL: https://villageapi.com"
echo "Admin URL: https://admin.villageapi.com"
echo "Demo URL: https://demo.villageapi.com"
