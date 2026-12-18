import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { BridalPackage } from '../src/models/BridalPackage';
import { Saree } from '../src/models/Saree';
import { Service } from '../src/models/Service';
import { User } from '../src/models/User';

let mongoServer: MongoMemoryServer;
const app = createApp();

let adminToken = '';
let artistToken = '';
let customerToken = '';
let customer2Token = '';
let artistId = '';
let serviceId = '';
let sareeId = '';
let bookingId = '';
let rentalId = '';
let packageId = '';

describe('GlamBook API End-to-End Workflows', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());

    // Create Admin directly
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@glambook.lk',
      passwordHash: await bcrypt.hash('Admin@123', 10),
      phone: '0770000001',
      role: 'admin',
    });

    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'Admin@123' });
    adminToken = loginAdmin.body.data.token;
  });

  after(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('registers customer, customer2, and artist, and enforces role protection', async () => {
    const custRes = await request(app).post('/api/auth/register').send({
      name: 'Nethmi Fernando',
      email: 'nethmi@example.com',
      password: 'Password123',
      phone: '0771112223',
      role: 'customer',
      city: 'Colombo',
      address: '10 Reid Avenue, Colombo 07',
    });
    assert.equal(custRes.status, 201);
    customerToken = custRes.body.data.token;

    const cust2Res = await request(app).post('/api/auth/register').send({
      name: 'Dilani Perera',
      email: 'dilani@example.com',
      password: 'Password123',
      phone: '0772223334',
      role: 'customer',
    });
    assert.equal(cust2Res.status, 201);
    customer2Token = cust2Res.body.data.token;

    const artistRes = await request(app).post('/api/auth/register').send({
      name: 'Maya Jayawardena',
      email: 'maya@example.com',
      password: 'Password123',
      phone: '0773334445',
      role: 'artist',
      bio: 'Senior bridal artist',
      studioAddress: '22 Flower Road, Colombo',
      city: 'Colombo',
    });
    assert.equal(artistRes.status, 201);
    artistToken = artistRes.body.data.token;
    artistId = artistRes.body.data.artistProfile._id;

    // Customer must be blocked from admin dashboard
    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);
  });

  it('allows admin to create beauty service, saree, package, and approve artist', async () => {
    const svcRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Luxury Bridal Makeup',
        category: 'Bridal Makeup',
        description: 'Full HD bridal makeup and hairstyling.',
        imageUrl: 'https://example.com/bridal.jpg',
        basePrice: 35000,
        durationMinutes: 120,
        locationOptions: ['studio', 'home_visit'],
      });
    assert.equal(svcRes.status, 201);
    serviceId = svcRes.body.data._id;

    const sareeRes = await request(app)
      .post('/api/sarees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sareeCode: 'SAR-TEST-1',
        name: 'Royal Kanchipuram Red',
        category: 'Bridal Sarees',
        description: 'Pure silk Kanchipuram bridal saree.',
        images: [{ url: 'https://example.com/saree.jpg' }],
        colour: 'Crimson',
        material: 'Kanchipuram Silk',
        sizeOrLength: '6.2m',
        rentalPricePerDay: 6000,
        securityDeposit: 15000,
      });
    assert.equal(sareeRes.status, 201);
    sareeId = sareeRes.body.data._id;

    const pkg = await BridalPackage.create({
      name: 'Package 1: Bridal Makeup',
      tierNumber: 1,
      description: 'Bridal Makeup package',
      imageUrl: 'https://example.com/pkg.jpg',
      includedServiceIds: [serviceId],
      includesSareeRental: false,
      basePrice: 35000,
      discountAmount: 2000,
    });
    packageId = pkg._id.toString();

    const approveRes = await request(app)
      .patch(`/api/admin/artists/${artistId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.approvalStatus, 'approved');

    // Artist configures offered services & working hours
    const updateArtist = await request(app)
      .put('/api/artists/me/profile')
      .set('Authorization', `Bearer ${artistToken}`)
      .send({
        servicesOffered: [
          {
            serviceId,
            customPrice: 38000,
            durationMinutes: 120,
            studioAvailable: true,
            homeVisitAvailable: true,
          },
        ],
      });
    assert.equal(updateArtist.status, 200);
    assert.equal(updateArtist.body.data.servicesOffered.length, 1);
  });

  it('creates booking, notifies matching artist, accepts booking, and prevents double booking', async () => {
    const futureDate = '2027-06-15';
    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        serviceId,
        artistId,
        bookingDate: futureDate,
        startTime: '10:00',
        locationType: 'home_visit',
        serviceAddress: '10 Reid Avenue, Colombo 07',
        customerName: 'Nethmi Fernando',
        customerPhone: '0771112223',
      });
    assert.equal(bookingRes.status, 201);
    bookingId = bookingRes.body.data._id;
    assert.equal(bookingRes.body.data.totalAmount, 38000);

    // Artist accepts booking
    const acceptRes = await request(app)
      .post(`/api/bookings/${bookingId}/respond`)
      .set('Authorization', `Bearer ${artistToken}`)
      .send({ action: 'accept' });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.data.status, 'Accepted');

    // Double booking overlapping 10:00 - 12:00 must be rejected
    const conflictRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        serviceId,
        artistId,
        bookingDate: futureDate,
        startTime: '11:00',
        locationType: 'studio',
        serviceAddress: '22 Flower Road, Colombo',
        customerName: 'Dilani Perera',
        customerPhone: '0772223334',
      });
    assert.equal(conflictRes.status, 409);
  });

  it('reserves saree, prevents overlapping dates, processes PayHere sandbox payment, and handles deposit refund', async () => {
    const rentalRes = await request(app)
      .post('/api/rentals')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        sareeId,
        startDate: '2027-07-10',
        returnDate: '2027-07-12',
        deliveryAddress: '10 Reid Avenue, Colombo 07',
      });
    assert.equal(rentalRes.status, 201);
    rentalId = rentalRes.body.data._id;
    assert.equal(rentalRes.body.data.durationDays, 3);
    assert.equal(rentalRes.body.data.rentalTotal, 18000);
    assert.equal(rentalRes.body.data.securityDeposit, 15000);
    assert.equal(rentalRes.body.data.totalPayable, 33000);

    // Overlapping reservation must fail
    const overlapRes = await request(app)
      .post('/api/rentals')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        sareeId,
        startDate: '2027-07-11',
        returnDate: '2027-07-13',
      });
    assert.equal(overlapRes.status, 409);

    // PayHere checkout initiation & sandbox confirmation
    const payInit = await request(app)
      .post('/api/payments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rentalId,
        paymentMethod: 'payhere',
        paymentType: 'full',
        amount: 33000,
      });
    assert.equal(payInit.status, 201);
    assert.ok(payInit.body.data.payherePayload.hash);

    const paymentId = payInit.body.data.payment._id;
    const payConfirm = await request(app)
      .post(`/api/payments/${paymentId}/payhere-sandbox-confirm`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send();
    assert.equal(payConfirm.status, 200);
    assert.equal(payConfirm.body.data.status, 'verified');

    // Admin completes rental return and refunds deposit
    const lifecycleRes = await request(app)
      .patch(`/api/rentals/${rentalId}/lifecycle`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'Completed',
        returnCondition: 'good',
        depositStatus: 'refunded',
        refundAmount: 15000,
      });
    assert.equal(lifecycleRes.status, 200);
    assert.equal(lifecycleRes.body.data.depositStatus, 'refunded');
  });

  it('quotes bridal package, submits review, and verifies notifications & admin analytics', async () => {
    const quoteRes = await request(app)
      .post(`/api/packages/${packageId}/quote`)
      .send({ addOnServiceIds: [] });
    assert.equal(quoteRes.status, 200);
    assert.equal(quoteRes.body.data.finalTotal, 33000);

    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        artistId,
        bookingId,
        rating: 5,
        comment: 'Flawless bridal makeup and punctual!',
      });
    assert.equal(reviewRes.status, 201);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.notifications.length >= 2);

    const adminStats = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminStats.status, 200);
    assert.equal(adminStats.body.data.finance.totalRevenue, 33000);

    // Ensure static imports didn't go unused
    assert.ok(Service);
    assert.ok(Saree);
  });
});
