import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function RightsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
        <h1 className="text-xl font-bold tracking-tighter">User Rights</h1>
        <div className="w-24"></div>
      </header>
      <main className="container mx-auto max-w-4xl flex-1 px-4 py-8 md:px-6 md:py-12">
        <div className="prose prose-invert max-w-none">
            <h2>Your Rights as a User</h2>
            <p>At Orbital Gaze, we believe in transparency and empowering our users. Since our application does not require accounts or store personal data, your rights primarily concern your interaction with the service itself.</p>

            <h3>Right to Anonymity</h3>
            <p>You have the right to use our service without identifying yourself. We do not require sign-ups, logins, or personal information to access the core features of the application.</p>

            <h3>Right to Control Device Permissions</h3>
            <p>You have the absolute right to grant or deny access to your device's features. The application will explicitly ask for permission before accessing:</p>
            <ul>
                <li><strong>Camera:</strong> For the Augmented Reality view background.</li>
                <li><strong>Location:</strong> For showing your position on the 3D globe.</li>
                <li><strong>Orientation Sensors:</strong> For controlling the camera in AR view.</li>
            </ul>
            <p>You can revoke these permissions at any time through your browser or device settings. The application is designed to function in a limited capacity even if permissions are denied.</p>

            <h3>Right to Data Minimization</h3>
            <p>We are committed to the principle of data minimization. We only request access to data that is essential for a specific feature to function, and only for the duration of its use. No data from your camera, location, or sensors is ever stored or sent to our servers.</p>

            <h3>Right to Freely Use</h3>
            <p>You have the right to access and use all publicly available features of the Orbital Gaze application for personal and educational purposes, free of charge, subject to the terms in our Service Agreement.</p>
            
            <h3>No Tracking or Profiling</h3>
            <p>We do not use cookies or any other technologies to track your behavior across different websites or build a profile about you. Your session on Orbital Gaze is self-contained.</p>
        </div>
      </main>
    </div>
  );
}