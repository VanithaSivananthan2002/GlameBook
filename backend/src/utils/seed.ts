import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { Artist } from '../models/Artist';
import { BridalPackage } from '../models/BridalPackage';
import { Saree } from '../models/Saree';
import { Service } from '../models/Service';
import { User } from '../models/User';

function loadSeedImageDataUri(filename: string): string {
  const filePath = path.join(__dirname, 'seedImages', filename);
  const base64 = fs.readFileSync(filePath).toString('base64');
  return `data:image/jpeg;base64,${base64}`;
}

async function seed(): Promise<void> {
  await connectDatabase(env.mongodbUri);
  console.log('Connected to MongoDB for seeding...');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@glambook.lk';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      name: 'GlamBook Admin',
      email: adminEmail,
      passwordHash,
      phone: '+94770000001',
      role: 'admin',
      city: 'Colombo',
      address: '42 Galle Road, Colombo 03',
    });
    console.log(`Admin account created: ${adminEmail}`);
  }

  const serviceDefinitions = [
    {
      name: 'Kandyan & Indian Saree Draping',
      category: 'Saree Draping' as const,
      description:
        'Professional traditional Kandyan (Osariya) or Indian saree draping tailored for weddings, homecomings, and festive occasions.',
      imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
      basePrice: 4500,
      durationMinutes: 60,
      locationOptions: ['studio', 'home_visit'] as ('studio' | 'home_visit')[],
    },
    {
      name: 'Saree Pleating & Ironing',
      category: 'Saree Pleating' as const,
      description:
        'Combined delicate steam ironing, crisp box pleating, and pallu folding for silk, Kanchipuram, and organza sarees in one appointment.',
      imageUrl: loadSeedImageDataUri('saree-ironing.jpg'),
      basePrice: 3800,
      durationMinutes: 60,
      locationOptions: ['studio', 'home_visit'] as ('studio' | 'home_visit')[],
    },
    {
      name: 'Bridal & Festive Mehndi Art',
      category: 'Mehndi' as const,
      description:
        'Organic henna application featuring intricate bridal motifs, mandala patterns, or contemporary Arabic designs.',
      imageUrl: loadSeedImageDataUri('mehndi.jpg'),
      basePrice: 6500,
      durationMinutes: 120,
      locationOptions: ['studio', 'home_visit'] as ('studio' | 'home_visit')[],
    },
    {
      name: 'Soft Glam & Party Makeup',
      category: 'Simple Makeup' as const,
      description:
        'Luminous skin-first party makeup, hairstyling, and lash placement ideal for engagements, receptions, and evening galas.',
      imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
      basePrice: 8500,
      durationMinutes: 90,
      locationOptions: ['studio', 'home_visit'] as ('studio' | 'home_visit')[],
    },
    {
      name: 'Luxury HD & Airbrush Bridal Makeup',
      category: 'Bridal Makeup' as const,
      description:
        'Complete luxury bridal transformation including skin prep, HD/airbrush makeup, bridal hair styling, veil/jewelry setting, and touch-up kit.',
      imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80',
      basePrice: 35000,
      durationMinutes: 180,
      locationOptions: ['studio', 'home_visit'] as ('studio' | 'home_visit')[],
    },
  ];

  const servicesMap: Record<string, string> = {};
  for (const svc of serviceDefinitions) {
    const existing = await Service.findOne({ category: svc.category, name: svc.name });
    if (existing) {
      servicesMap[svc.category] = existing._id.toString();
    } else {
      const created = await Service.create(svc);
      servicesMap[svc.category] = created._id.toString();
    }
  }
  console.log('Beauty services seeded.');

  // Seed Bridal Packages
  const packageCount = await BridalPackage.countDocuments();
  if (packageCount === 0) {
    await BridalPackage.insertMany([
      {
        name: 'Package 1: Bridal Makeup',
        tierNumber: 1,
        description:
          'Signature HD bridal makeup, bespoke hairstyling, jewelry placement, and morning touch-up essentials.',
        imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80',
        includedServiceIds: [servicesMap['Bridal Makeup']],
        includesSareeRental: false,
        allowedSareeCategories: [],
        customizableAddOnServiceIds: [
          servicesMap['Saree Draping'],
          servicesMap['Saree Pleating'],
          servicesMap['Mehndi'],
        ],
        basePrice: 35000,
        discountAmount: 2000,
        highlights: ['HD/Airbrush Finish', 'Bridal Hair Styling', 'Jewelry Setting'],
      },
      {
        name: 'Package 2: Saree Rental + Bridal Makeup',
        tierNumber: 2,
        description:
          'Pair a curated luxury bridal saree rental (up to 3 days) with our signature HD Bridal Makeup service.',
        imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
        includedServiceIds: [servicesMap['Bridal Makeup']],
        includesSareeRental: true,
        allowedSareeCategories: ['Bridal Sarees', 'Kanchipuram Sarees', 'Reception Sarees'],
        customizableAddOnServiceIds: [
          servicesMap['Saree Draping'],
          servicesMap['Saree Pleating'],
          servicesMap['Mehndi'],
        ],
        basePrice: 48000,
        discountAmount: 4500,
        highlights: ['Luxury Bridal Saree Rental', 'HD Bridal Makeup', 'Complimentary Steam Finish'],
      },
      {
        name: 'Package 3: Saree Rental + Makeup + Saree Draping',
        tierNumber: 3,
        description:
          'Complete wedding morning readiness: Bridal Saree Rental, Bridal Makeup, and expert Kandyan or Indian Saree Draping.',
        imageUrl: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&q=80',
        includedServiceIds: [
          servicesMap['Bridal Makeup'],
          servicesMap['Saree Draping'],
          servicesMap['Saree Pleating'],
        ],
        includesSareeRental: true,
        allowedSareeCategories: ['Bridal Sarees', 'Kanchipuram Sarees'],
        customizableAddOnServiceIds: [servicesMap['Mehndi'], servicesMap['Simple Makeup']],
        basePrice: 54000,
        discountAmount: 6000,
        highlights: ['Bridal Saree Rental', 'HD Bridal Makeup', 'Pre-Pleating & Draping'],
      },
      {
        name: 'Package 4: Saree Rental + Makeup + Mehndi + Saree Draping',
        tierNumber: 4,
        description:
          'Our all-inclusive royal bridal suite covering Mehndi art, Bridal Saree Rental, Bridal Makeup, Pleating & Draping.',
        imageUrl: loadSeedImageDataUri('mehndi.jpg'),
        includedServiceIds: [
          servicesMap['Bridal Makeup'],
          servicesMap['Mehndi'],
          servicesMap['Saree Draping'],
          servicesMap['Saree Pleating'],
        ],
        includesSareeRental: true,
        allowedSareeCategories: ['Bridal Sarees', 'Kanchipuram Sarees', 'Reception Sarees'],
        customizableAddOnServiceIds: [servicesMap['Simple Makeup'], servicesMap['Saree Pleating']],
        basePrice: 62000,
        discountAmount: 8500,
        highlights: ['All-Inclusive Bridal Suite', 'Full Bridal Mehndi', 'Saree Rental & Draping'],
      },
    ]);
    console.log('Bridal packages seeded.');
  }

  // Seed Sample Saree Inventory
  const sareeCount = await Saree.countDocuments();
  if (sareeCount === 0) {
    await Saree.insertMany([
      {
        sareeCode: 'SAR-101',
        name: 'Royal Crimson Kanchipuram Zari Bridal Saree',
        category: 'Bridal Sarees',
        description:
          'Handwoven pure mulberry silk Kanchipuram bridal saree with intricate gold temple border and rich pallu.',
        images: [
          { url: loadSeedImageDataUri('royal-crimson-saree.jpg') },
        ],
        colour: 'Crimson Red & Gold',
        material: 'Pure Kanchipuram Silk',
        design: 'Temple Zari Weave',
        sizeOrLength: '6.2 meters with unstitched brocade blouse',
        rentalPricePerDay: 6500,
        securityDeposit: 15000,
        status: 'available',
      },
      {
        sareeCode: 'SAR-102',
        name: 'Ivory & Champagne Kandyan Bridal Osariya',
        category: 'Kanchipuram Sarees',
        description:
          'Regal ivory silk saree woven with champagne gold motifs, curated for traditional Kandyan Poruwa ceremonies.',
        images: [
          { url: loadSeedImageDataUri('ivory-champagne-saree.jpg') },
        ],
        colour: 'Ivory & Champagne',
        material: 'Banarasi Silk Blend',
        design: 'Floral Zari Brocade',
        sizeOrLength: '6.5 meters',
        rentalPricePerDay: 7000,
        securityDeposit: 18000,
        status: 'available',
      },
      {
        sareeCode: 'SAR-103',
        name: 'Dusty Rose Sequin Reception Saree',
        category: 'Reception Sarees',
        description:
          'Lightweight designer georgette reception saree embellished with hand-sewn pearl and rose gold sequin work.',
        images: [
          { url: loadSeedImageDataUri('dusty-rose-saree.jpg') },
        ],
        colour: 'Dusty Rose',
        material: 'Designer Georgette',
        design: 'Pearl & Sequin Embroidery',
        sizeOrLength: '5.5 meters + designer blouse',
        rentalPricePerDay: 5000,
        securityDeposit: 12000,
        status: 'available',
      },
      {
        sareeCode: 'SAR-104',
        name: 'Emerald Green Soft Silk Festive Saree',
        category: 'Silk Sarees',
        description:
          'Rich emerald soft silk saree with antique copper zari border, ideal for engagements and cultural celebrations.',
        images: [
          { url: loadSeedImageDataUri('emerald-green-saree.jpg') },
        ],
        colour: 'Emerald Green',
        material: 'Soft Mulberry Silk',
        design: 'Antique Copper Checks',
        sizeOrLength: '6.0 meters',
        rentalPricePerDay: 3800,
        securityDeposit: 9000,
        status: 'available',
      },
    ]);
    console.log('Saree inventory seeded.');
  }

  // Seed one approved artist & one sample customer for initial testing
  const artistEmail = 'ananya.artist@glambook.lk';
  if (!(await User.findOne({ email: artistEmail }))) {
    const artistUser = await User.create({
      name: 'Ananya Perera',
      email: artistEmail,
      passwordHash: await bcrypt.hash('Artist@123', 12),
      phone: '+94771234567',
      role: 'artist',
      city: 'Colombo',
      address: '15 Ward Place, Colombo 07',
      profileImage: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400&q=80',
    });

    await Artist.create({
      userId: artistUser._id,
      displayName: 'Ananya Bridal Studio',
      bio: 'Certified bridal makeup artist & traditional Kandyan saree draper with 7+ years of luxury wedding experience across Sri Lanka.',
      experienceYears: 7,
      specialties: ['HD Bridal Makeup', 'Kandyan Osariya', 'Bridal Mehndi'],
      studioAddress: '15 Ward Place, Colombo 07',
      city: 'Colombo',
      approvalStatus: 'approved',
      ratingAverage: 4.9,
      reviewCount: 24,
      servicesOffered: [
        {
          serviceId: servicesMap['Bridal Makeup'],
          customPrice: 36000,
          durationMinutes: 180,
          studioAvailable: true,
          homeVisitAvailable: true,
        },
        {
          serviceId: servicesMap['Saree Draping'],
          customPrice: 4500,
          durationMinutes: 60,
          studioAvailable: true,
          homeVisitAvailable: true,
        },
        {
          serviceId: servicesMap['Saree Pleating'],
          customPrice: 3800,
          durationMinutes: 60,
          studioAvailable: true,
          homeVisitAvailable: true,
        },
        {
          serviceId: servicesMap['Simple Makeup'],
          customPrice: 8500,
          durationMinutes: 90,
          studioAvailable: true,
          homeVisitAvailable: true,
        },
        {
          serviceId: servicesMap['Mehndi'],
          customPrice: 6500,
          durationMinutes: 120,
          studioAvailable: true,
          homeVisitAvailable: true,
        },
      ],
      portfolioImages: [
        {
          url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80',
          caption: 'Kandyan Bridal Glow',
          category: 'Bridal Makeup',
        },
        {
          url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
          caption: 'Silk Saree Draping',
          category: 'Saree Draping',
        },
      ],
    });
    console.log(`Sample approved artist created: ${artistEmail}`);
  }

  const customerEmail = 'kavya.customer@glambook.lk';
  if (!(await User.findOne({ email: customerEmail }))) {
    await User.create({
      name: 'Kavya Silva',
      email: customerEmail,
      passwordHash: await bcrypt.hash('Customer@123', 12),
      phone: '+94779876543',
      role: 'customer',
      city: 'Colombo',
      address: '88 Havelock Road, Colombo 05',
    });
    console.log(`Sample customer created: ${customerEmail}`);
  }

  await disconnectDatabase();
  console.log('Seeding completed successfully.');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
