/**
 * Migration Script: migrateClientPasswords.js
 * 
 * Purpose:
 *   Finds all existing client documents in MongoDB where 'password' is not set,
 *   generates a cryptographically strong random temporary password for each,
 *   hashes it using BCrypt, and updates the document with:
 *     - password: <bcrypt_hash>
 *     - passwordUpdatedAt: <timestamp>
 *     - mustResetPassword: true
 * 
 *   It outputs a CSV file with the mapping of temporary plaintext passwords
 *   so administrators can securely communicate credentials to existing users.
 *   This script is fully idempotent and safe to re-run.
 * 
 * Usage:
 *   node migrateClientPasswords.js
 */

const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MONGO_URI = 'mongodb://bziouecheya_db_user:zskvumezaH9SO8fd@ac-ihafbbw-shard-00-00.5fdagkj.mongodb.net:27017,ac-ihafbbw-shard-00-01.5fdagkj.mongodb.net:27017,ac-ihafbbw-shard-00-02.5fdagkj.mongodb.net:27017/admin_app?ssl=true&replicaSet=atlas-jwerzj-shard-0&authSource=admin&appName=Cluster0';
const DB_NAME = 'admin_app';

/**
 * Generate a secure 12-character random password
 * containing uppercase, lowercase, numbers, and special characters.
 */
function generateSecurePassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const specials = '!@#$%&*?+-=';
  const all = upper + lower + digits + specials;

  // Guarantee at least one character from each set
  let pwd = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    specials[crypto.randomInt(0, specials.length)],
  ];

  for (let i = 4; i < length; i++) {
    pwd.push(all[crypto.randomInt(0, all.length)]);
  }

  // Shuffle array using Fisher-Yates
  for (let i = pwd.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [pwd[i], pwd[j]] = [pwd[j], pwd[i]];
  }

  return pwd.join('');
}

function getClientDisplayName(client) {
  if (client.type === 'entreprise') {
    return client.companyName || client.contactPerson || 'Entreprise';
  }
  const parts = [client.firstname, client.lastname].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : 'Particulier';
}

async function migrateClientPasswords() {
  console.log('🔄 Connecting to MongoDB...');
  const client = new MongoClient(MONGO_URI);

  try {
    await client.connect();
    const db = client.db(DB_NAME);
    const clientsColl = db.collection('clients');

    console.log('🔍 Querying clients without password...');
    const query = {
      $or: [
        { password: { $exists: false } },
        { password: null },
        { password: '' }
      ]
    };

    const clientsToMigrate = await clientsColl.find(query).toArray();
    console.log(`Found ${clientsToMigrate.length} clients requiring password migration.\n`);

    if (clientsToMigrate.length === 0) {
      console.log('✅ All clients already have passwords set. Database is up to date.');
      return;
    }

    const migrationRecords = [];
    const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
    const outputFilename = `client_passwords_migration_${timestampStr}.csv`;
    const outputPath = path.join(__dirname, outputFilename);

    console.log('========================================================================================================================');
    console.log('| Client ID      | Type         | Name                          | Email                          | Temporary Password   |');
    console.log('========================================================================================================================');

    const BCRYPT_SALT_ROUNDS = 10;
    let successCount = 0;

    for (const doc of clientsToMigrate) {
      const clientId = doc._id ? String(doc._id) : 'UNKNOWN';
      const displayName = getClientDisplayName(doc);
      const email = doc.email || 'NO_EMAIL';
      const type = doc.type || 'grand_public';

      const plaintextPassword = generateSecurePassword(12);
      const hashedPassword = await bcrypt.hash(plaintextPassword, BCRYPT_SALT_ROUNDS);
      const now = new Date();

      await clientsColl.updateOne(
        { _id: doc._id },
        {
          $set: {
            password: hashedPassword,
            passwordUpdatedAt: now,
            mustResetPassword: true,
            updatedAt: now
          }
        }
      );

      migrationRecords.push({
        id: clientId,
        type: type,
        name: displayName,
        email: email,
        tempPassword: plaintextPassword,
        migratedAt: now.toISOString()
      });

      const idPadded = clientId.padEnd(14, ' ');
      const typePadded = type.padEnd(12, ' ');
      const namePadded = displayName.slice(0, 29).padEnd(29, ' ');
      const emailPadded = email.slice(0, 30).padEnd(30, ' ');
      const pwdPadded = plaintextPassword.padEnd(20, ' ');

      console.log(`| ${idPadded} | ${typePadded} | ${namePadded} | ${emailPadded} | ${pwdPadded} |`);
      successCount++;
    }

    console.log('========================================================================================================================');

    // Write CSV output mapping
    const csvHeader = 'Client_ID,Type,Name,Email,Temporary_Password,Migrated_At\n';
    const csvRows = migrationRecords.map(r => 
      `"${r.id}","${r.type}","${r.name.replace(/"/g, '""')}","${r.email}","${r.tempPassword}","${r.migratedAt}"`
    ).join('\n');

    fs.writeFileSync(outputPath, csvHeader + csvRows, 'utf8');

    console.log(`\n🎉 Successfully migrated ${successCount} clients with secure BCrypt hashed passwords.`);
    console.log(`🔒 Temporary passwords mapping exported to: ${outputFilename}`);
    console.log(`⚠️  NOTE: Do not commit this CSV file to version control. It is gitignored for security.`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('🔌 MongoDB connection closed.');
  }
}

migrateClientPasswords();
