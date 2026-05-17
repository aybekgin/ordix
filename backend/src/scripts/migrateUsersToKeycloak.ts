// SPDX-License-Identifier: AGPL-3.0-only

import 'reflect-metadata';
import dotenv from 'dotenv';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { execSync } from 'child_process';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const DEFAULT_PASSWORD = 'ChangeMe2024!';
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM || 'ordix';

/**
 * Migrate existing users from ordix_db to Keycloak
 * Creates users in Keycloak with temporary password that must be changed on first login
 */
async function migrateUsersToKeycloak() {
  console.log('🚀 Starting user migration to Keycloak...\n');

  try {
    // Initialize database connection
    await AppDataSource.initialize();
    console.log('✅ Database connection established\n');

    // Get all users from database
    const userRepository = AppDataSource.getRepository(User);
    const users = await userRepository.find();

    console.log(`📊 Found ${users.length} users to migrate\n`);

    if (users.length === 0) {
      console.log('⚠️  No users to migrate');
      return;
    }

    let successCount = 0;
    let skipCount = 0;
    let errorCount = 0;

    for (const user of users) {
      try {
        console.log(`\n👤 Processing: ${user.name} (${user.email})`);

        // Skip if user already has keycloak_id
        if (user.keycloak_id) {
          console.log(`   ⏭️  Already migrated (keycloak_id: ${user.keycloak_id})`);
          skipCount++;
          continue;
        }

        // Create user in Keycloak using kcadm.sh
        const createUserCommand = `
          docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh create users -r ${KEYCLOAK_REALM} \
            -s username="${user.account}" \
            -s email="${user.email}" \
            -s firstName="${user.name.split(' ')[0] || user.name}" \
            -s lastName="${user.name.split(' ').slice(1).join(' ') || ''}" \
            -s enabled=true \
            -s emailVerified=false
        `;

        let result: string;
        try {
          result = execSync(createUserCommand, { encoding: 'utf-8' });
        } catch (error: any) {
          // Keycloak CLI writes success messages to stderr
          result = error.stderr || error.stdout || '';
        }

        // Extract Keycloak user ID from response
        // Response format: "Created new user with id 'uuid-here'"
        const match = result.match(/Created new user with id '([^']+)'/);

        if (!match || !match[1]) {
          throw new Error(`Failed to extract user ID from response: ${result}`);
        }

        const keycloakUserId = match[1];
        console.log(`   ✅ Created in Keycloak (ID: ${keycloakUserId})`);

        // Set temporary password (must be changed on first login)
        const setPasswordCommand = `
          docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh set-password -r ${KEYCLOAK_REALM} \
            --userid ${keycloakUserId} \
            --new-password "${DEFAULT_PASSWORD}" \
            --temporary
        `;

        execSync(setPasswordCommand);
        console.log(`   🔒 Set temporary password: ${DEFAULT_PASSWORD}`);

        // Update user in ordix_db with keycloak_id
        await userRepository.update(user.id, {
          keycloak_id: keycloakUserId,
        });
        console.log(`   💾 Updated ordix_db with keycloak_id`);

        successCount++;
      } catch (error: any) {
        console.error(`   ❌ Error: ${error.message}`);

        // Check if user already exists in Keycloak
        if (error.message.includes('already exists') || error.message.includes('User exists')) {
          console.log(`   ℹ️  User already exists in Keycloak, attempting to link...`);

          try {
            // Try to find existing user in Keycloak by username
            const getUserCommand = `
              docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get users -r ${KEYCLOAK_REALM} \
                -q username=${user.account} \
                --fields id
            `;

            let existingUser: string;
            try {
              existingUser = execSync(getUserCommand, { encoding: 'utf-8' });
            } catch (error: any) {
              existingUser = error.stdout || error.stderr || '';
            }

            const userIdMatch = existingUser.match(/"id"\s*:\s*"([^"]+)"/);

            if (userIdMatch && userIdMatch[1]) {
              const existingKeycloakId = userIdMatch[1];

              // Update ordix_db with existing keycloak_id
              await userRepository.update(user.id, {
                keycloak_id: existingKeycloakId,
              });

              console.log(`   ✅ Linked to existing Keycloak user (ID: ${existingKeycloakId})`);
              successCount++;
            } else {
              throw new Error('Could not find existing user ID');
            }
          } catch (linkError: any) {
            console.error(`   ❌ Failed to link: ${linkError.message}`);
            errorCount++;
          }
        } else {
          errorCount++;
        }
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📈 Migration Summary:');
    console.log('='.repeat(60));
    console.log(`✅ Successfully migrated: ${successCount}`);
    console.log(`⏭️  Already migrated:     ${skipCount}`);
    console.log(`❌ Errors:               ${errorCount}`);
    console.log(`📊 Total users:          ${users.length}`);
    console.log('='.repeat(60));

    console.log('\n📝 Important Notes:');
    console.log(`   • Default password: ${DEFAULT_PASSWORD}`);
    console.log(`   • Users MUST change password on first login`);
    console.log(`   • Email verification is disabled (can be enabled in Keycloak)`);
    console.log(`   • All users created in realm: ${KEYCLOAK_REALM}`);

    console.log('\n🎯 Next Steps:');
    console.log('   1. Notify users about the migration');
    console.log('   2. Send them the default password');
    console.log('   3. Instruct them to change password on first login');
    console.log('   4. Test login with a few users before announcing');

  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message);
    throw error;
  } finally {
    // Close database connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('\n✅ Database connection closed');
    }
  }
}

// Run migration
migrateUsersToKeycloak()
  .then(() => {
    console.log('\n✨ Migration completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  });
