import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function deleteAllTors() {
  try {
    console.log('🗑️  Deleting all TOR records...');
    
    // Delete in order due to foreign key constraints
    const deletedHistory = await prisma.torApprovalHistory.deleteMany({});
    console.log(`✅ Deleted ${deletedHistory.count} TorApprovalHistory records`);
    
    const deletedBudgetItems = await prisma.torBudgetItem.deleteMany({});
    console.log(`✅ Deleted ${deletedBudgetItems.count} TorBudgetItem records`);
    
    const deletedTors = await prisma.tor.deleteMany({});
    console.log(`✅ Deleted ${deletedTors.count} TOR records`);
    
    console.log('\n✨ All TOR records have been deleted successfully!');
  } catch (error) {
    console.error('❌ Error deleting TORs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

deleteAllTors();
