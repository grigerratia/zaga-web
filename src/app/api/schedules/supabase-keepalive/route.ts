import { handleSchedule } from '@vercel/schedules';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export const POST = handleSchedule(async (metadata) => {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from('courses')
    .select('id', { count: 'exact', head: true });

  if (error) {
    throw new Error(`Supabase keepalive failed: ${error.message}`);
  }

  console.log(
    `[supabase-keepalive] execution=${metadata.executionId} scheduledAt=${metadata.scheduledAt.toISOString()} courses=${count ?? 0}`
  );
});
