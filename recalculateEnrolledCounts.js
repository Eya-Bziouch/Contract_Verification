/**
 * Reusable Migration & Maintenance Script: recalculateEnrolledCounts.js
 * 
 * Aggregates all contracts in the 'contracts' collection with status 'active' or 'confirmed',
 * calculates the accurate enrolled count per offer, and updates the 'enrolledCount' field
 * on all documents in the 'offers' collection.
 *
 * Usage:
 *   node recalculateEnrolledCounts.js
 */

const { MongoClient, ObjectId } = require('mongodb');

const MONGO_URI = 'mongodb://bziouecheya_db_user:zskvumezaH9SO8fd@ac-ihafbbw-shard-00-00.5fdagkj.mongodb.net:27017,ac-ihafbbw-shard-00-01.5fdagkj.mongodb.net:27017,ac-ihafbbw-shard-00-02.5fdagkj.mongodb.net:27017/admin_app?ssl=true&replicaSet=atlas-jwerzj-shard-0&authSource=admin&appName=Cluster0';
const DB_NAME = 'admin_app';

async function recalculateEnrolledCounts() {
  console.log('🔄 Connecting to MongoDB...');
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    const db = client.db(DB_NAME);
    const offersColl = db.collection('offers');
    const contractsColl = db.collection('contracts');

    console.log('📊 Fetching all offers and active contracts...');
    const allOffers = await offersColl.find().toArray();
    console.log(`Found ${allOffers.length} offers in database.\n`);

    // Aggregate confirmed/active contracts by offerId
    const aggregationResults = await contractsColl.aggregate([
      {
        $match: {
          status: { $in: ['active', 'confirmed', 'Active', 'Confirmed'] }
        }
      },
      {
        $group: {
          _id: '$offerId',
          totalActive: { $sum: 1 }
        }
      }
    ]).toArray();

    // Map counts by offerId
    const countsMap = new Map();
    for (const item of aggregationResults) {
      if (item._id) {
        countsMap.set(String(item._id), item.totalActive);
      }
    }

    console.log('========================================================================================================');
    console.log('| ID                       | Offer Name            | Type     | Before | After (Enrolled) | Active Contracts |');
    console.log('========================================================================================================');

    let updatedCount = 0;
    for (const offer of allOffers) {
      const offerIdStr = offer._id.toString();
      const beforeCount = offer.enrolledCount !== undefined ? offer.enrolledCount : 0;
      const accurateCount = countsMap.get(offerIdStr) || 0;

      // Update offer document
      await offersColl.updateOne(
        { _id: offer._id },
        { $set: { enrolledCount: accurateCount } }
      );

      const idPadded = offerIdStr.padEnd(24, ' ');
      const namePadded = (offer.name || '').padEnd(21, ' ');
      const typePadded = (offer.type || '').padEnd(8, ' ');
      const beforePadded = String(beforeCount).padEnd(6, ' ');
      const afterPadded = String(accurateCount).padEnd(16, ' ');
      const activePadded = String(accurateCount).padEnd(16, ' ');

      console.log(`| ${idPadded} | ${namePadded} | ${typePadded} | ${beforePadded} | ${afterPadded} | ${activePadded} |`);
      updatedCount++;
    }

    console.log('========================================================================================================');
    console.log(`\n✅ Successfully synchronized enrolledCount on ${updatedCount} offers.`);

  } catch (error) {
    console.error('❌ Error during recalculation:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('🔌 Database connection closed.');
  }
}

recalculateEnrolledCounts();
