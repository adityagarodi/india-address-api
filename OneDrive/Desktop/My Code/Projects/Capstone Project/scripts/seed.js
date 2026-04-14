const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Create India country
  const india = await prisma.country.upsert({
    where: { name: 'India' },
    update: {},
    create: {
      name: 'India',
      code: 'IN',
      isoCode: 'IND'
    }
  });

  console.log('Created/updated country:', india.name);

  // Create sample states
  const states = [
    { name: 'Maharashtra', code: 'MH', mddsCode: '27' },
    { name: 'Uttar Pradesh', code: 'UP', mddsCode: '09' },
    { name: 'Madhya Pradesh', code: 'MP', mddsCode: '23' },
    { name: 'Rajasthan', code: 'RJ', mddsCode: '08' },
    { name: 'Tamil Nadu', code: 'TN', mddsCode: '33' }
  ];

  for (const stateData of states) {
    const state = await prisma.state.upsert({
      where: { 
        name_countryId: {
          name: stateData.name,
          countryId: india.id
        }
      },
      update: stateData,
      create: {
        ...stateData,
        countryId: india.id
      }
    });
    console.log('Created/updated state:', state.name);
  }

  // Create sample districts for Maharashtra
  const maharashtra = await prisma.state.findUnique({
    where: { name: 'Maharashtra' }
  });

  if (maharashtra) {
    const districts = [
      { name: 'Nandurbar', code: '497', mddsCode: '497' },
      { name: 'Mumbai', code: '519', mddsCode: '519' },
      { name: 'Pune', code: '515', mddsCode: '515' },
      { name: 'Nagpur', code: '505', mddsCode: '505' }
    ];

    for (const districtData of districts) {
      const district = await prisma.district.upsert({
        where: {
          name_stateId: {
            name: districtData.name,
            stateId: maharashtra.id
          }
        },
        update: districtData,
        create: {
          ...districtData,
          stateId: maharashtra.id
        }
      });
      console.log('Created/updated district:', district.name);
    }

    // Create sample sub-districts for Nandurbar
    const nandurbar = await prisma.district.findUnique({
      where: { 
        name_stateId: {
          name: 'Nandurbar',
          stateId: maharashtra.id
        }
      }
    });

    if (nandurbar) {
      const subdistricts = [
        { name: 'Akkalkuwa', code: '03950', mddsCode: '03950' },
        { name: 'Shahada', code: '03951', mddsCode: '03951' },
        { name: 'Nandurbar', code: '03952', mddsCode: '03952' }
      ];

      for (const subdistrictData of subdistricts) {
        const subdistrict = await prisma.subDistrict.upsert({
          where: {
            name_districtId: {
              name: subdistrictData.name,
              districtId: nandurbar.id
            }
          },
          update: subdistrictData,
          create: {
            ...subdistrictData,
            districtId: nandurbar.id,
            stateId: maharashtra.id
          }
        });
        console.log('Created/updated sub-district:', subdistrict.name);
      }

      // Create sample villages for Akkalkuwa
      const akkalkuwa = await prisma.subDistrict.findUnique({
        where: {
          name_districtId: {
            name: 'Akkalkuwa',
            districtId: nandurbar.id
          }
        }
      });

      if (akkalkuwa) {
        const villages = [
          { name: 'Manibeli', code: '525002', mddsCode: '525002', population: 1234, households: 245 },
          { name: 'Dhankhedi', code: '525003', mddsCode: '525003', population: 856, households: 167 },
          { name: 'Chimalkhadi', code: '525004', mddsCode: '525004', population: 2341, households: 456 },
          { name: 'Sinduri', code: '525005', mddsCode: '525005', population: 567, households: 123 }
        ];

        for (const villageData of villages) {
          const village = await prisma.village.upsert({
            where: {
              name_subDistrictId: {
                name: villageData.name,
                subDistrictId: akkalkuwa.id
              }
            },
            update: villageData,
            create: {
              ...villageData,
              subDistrictId: akkalkuwa.id,
              districtId: nandurbar.id,
              stateId: maharashtra.id
            }
          });
          console.log('Created/updated village:', village.name);
        }
      }
    }
  }

  // Create admin user
  const adminPasswordHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@villageapi.com' },
    update: {},
    create: {
      email: 'admin@villageapi.com',
      passwordHash: adminPasswordHash,
      companyName: 'Village API',
      contactName: 'System Administrator',
      subscriptionTier: 'UNLIMITED',
      subscriptionStatus: 'ACTIVE',
      isVerified: true,
      isAdmin: true
    }
  });
  console.log('Created admin user:', admin.email);

  // Create demo API key for testing
  const demoApiKey = `ak_demo_${Math.random().toString(36).substring(2, 15)}`;
  const demoApiSecretHash = await bcrypt.hash('demo_secret_key', 12);
  
  await prisma.apiKey.upsert({
    where: { key: demoApiKey },
    update: {},
    create: {
      userId: admin.id,
      name: 'Demo API Key',
      key: demoApiKey,
      secretHash: demoApiSecretHash,
      permissions: ['read'],
      rateLimitPerMinute: 100,
      isActive: true
    }
  });
  console.log('Created demo API key:', demoApiKey);

  // Create sample B2B users
  const sampleUsers = [
    {
      email: 'contact@acme.com',
      companyName: 'Acme Corporation',
      contactName: 'John Doe',
      subscriptionTier: 'PREMIUM',
      subscriptionStatus: 'ACTIVE'
    },
    {
      email: 'info@techstart.com',
      companyName: 'TechStart Solutions',
      contactName: 'Jane Smith',
      subscriptionTier: 'PRO',
      subscriptionStatus: 'ACTIVE'
    },
    {
      email: 'admin@logistics.co',
      companyName: 'Logistics Co',
      contactName: 'Bob Johnson',
      subscriptionTier: 'FREE',
      subscriptionStatus: 'PENDING_APPROVAL'
    }
  ];

  for (const userData of sampleUsers) {
    const passwordHash = await bcrypt.hash('password123', 12);
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: userData,
      create: {
        ...userData,
        passwordHash,
        isVerified: true,
        isAdmin: false
      }
    });
    console.log('Created sample user:', user.email);

    // Grant access to Maharashtra state for active users
    if (userData.subscriptionStatus === 'ACTIVE') {
      await prisma.userState.upsert({
        where: {
          userId_stateId: {
            userId: user.id,
            stateId: maharashtra.id
          }
        },
        update: {},
        create: {
          userId: user.id,
          stateId: maharashtra.id
        }
      });
    }
  }

  console.log('Database seeding completed successfully!');
  console.log('');
  console.log('Demo credentials:');
  console.log('Admin Email: admin@villageapi.com');
  console.log('Admin Password: admin123');
  console.log('Demo API Key:', demoApiKey);
  console.log('Demo API Secret: demo_secret_key');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
