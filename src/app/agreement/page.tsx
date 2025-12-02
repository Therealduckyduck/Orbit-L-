import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function AgreementPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
        <h1 className="text-xl font-bold tracking-tighter">Service Agreement</h1>
        <div className="w-24"></div>
      </header>
       <main className="container mx-auto max-w-4xl flex-1 px-4 py-8 md:px-6 md:py-12">
        <div className="prose prose-invert max-w-none">
            <h2>1. Agreement to Terms</h2>
            <p>By accessing or using the Orbital Gaze application ("the Service"), you agree to be bound by this Service Agreement ("Agreement"). If you do not agree to all the terms and conditions of this Agreement, you are not permitted to use the Service.</p>

            <h2>2. Description of Service</h2>
            <p>The Service provides a visualization tool for tracking solar observatory satellites and viewing celestial objects through a 3D interface and an Augmented Reality mode. The data provided is for educational and informational purposes only and is based on simulated orbital mechanics.</p>

            <h2>3. No Account or Registration</h2>
            <p>Orbital Gaze does not require user registration or the creation of a personal account. The Service is provided anonymously. As such, there is no personal data stored that is associated with a user identity.</p>

            <h2>4. License to Use</h2>
            <p>You are granted a limited, non-exclusive, non-transferable, revocable license to use the Service for your personal, non-commercial use according to the terms of this Agreement.</p>

            <h2>5. Termination</h2>
            <p>We may terminate or suspend your access to the Service at any time, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Agreement. Your right to use the Service will immediately cease upon termination.</p>

            <h2>6. Governing Law</h2>
            <p>This Agreement shall be governed and construed in accordance with the laws of the jurisdiction in which the service provider is based, without regard to its conflict of law provisions.</p>

            <h2>7. Changes to Agreement</h2>
            <p>We reserve the right, at our sole discretion, to modify or replace this Agreement at any time. We will provide notice of any changes by posting the new Service Agreement on this page.</p>
        </div>
      </main>
    </div>
  );
}