import { AppClient } from '@/components/app-client';

export const dynamic = 'force-dynamic';

export default function AppPage() {
  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      <AppClient />
    </div>
  );
}
