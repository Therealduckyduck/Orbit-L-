import { AppClient } from '@/components/app-client';

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      <AppClient />
    </div>
  );
}
