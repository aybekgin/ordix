import { DataSource } from 'typeorm';
import ormconfig from './ormconfig';

async function deleteLastDateData() {
  const dataSource = new DataSource(ormconfig as any);

  try {
    await dataSource.initialize();
    console.log('Database connected successfully');

    const targetDate = '2026-03-02'; // Today's date

    // Delete TaskStatusUpdates created on the target date
    console.log(`\nDeleting task status updates created on ${targetDate}...`);
    const deleteStatusUpdatesResult = await dataSource
      .createQueryBuilder()
      .delete()
      .from('task_status_updates')
      .where(`DATE(created_at) = '${targetDate}'`)
      .execute();

    console.log(`Deleted ${deleteStatusUpdatesResult.affected} task status updates`);

    // Delete Issues created on the target date
    console.log(`\nDeleting issues created on ${targetDate}...`);
    const deleteIssuesResult = await dataSource
      .createQueryBuilder()
      .delete()
      .from('issues')
      .where(`DATE(created_at) = '${targetDate}'`)
      .execute();

    console.log(`Deleted ${deleteIssuesResult.affected} issues`);

    // Delete Projects created on the target date
    console.log(`\nDeleting projects created on ${targetDate}...`);
    const deleteProjectsResult = await dataSource
      .createQueryBuilder()
      .delete()
      .from('projects')
      .where(`DATE(created_at) = '${targetDate}'`)
      .execute();

    console.log(`Deleted ${deleteProjectsResult.affected} projects`);

    console.log('\n✅ Data deletion completed successfully!');
    console.log(`Summary:`);
    console.log(`- Task Status Updates: ${deleteStatusUpdatesResult.affected}`);
    console.log(`- Issues: ${deleteIssuesResult.affected}`);
    console.log(`- Projects: ${deleteProjectsResult.affected}`);

  } catch (error) {
    console.error('Error deleting data:', error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

deleteLastDateData();
