import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function PoliciesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
       <header className="sticky top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <Button asChild variant="outline">
          <Link href="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
         <h1 className="text-xl font-bold tracking-tighter">Policies & Procedures</h1>
         <div className="w-24"></div>
      </header>
      <main className="container mx-auto max-w-4xl flex-1 px-4 py-8 md:px-6 md:py-12">
        <div className="prose prose-invert max-w-none">
            <h2>1. Introduction</h2>
            <p>This document outlines the policies and procedures for using the Orbital Gaze application. Your use of the application constitutes acceptance of these terms.</p>

            <h2>2. Data Collection and Privacy</h2>
            <p>We are committed to protecting your privacy. This section details the data we collect and how we use it.</p>
            <ul>
                <li><strong>Location Data:</strong> We request access to your device's location to display your position on the 3D globe and to orient the Augmented Reality view. This data is used only during your active session and is not stored or transmitted.</li>
                <li><strong>Sensor Data:</strong> For the Augmented Reality view, we require access to your device's orientation sensors (gyroscope and accelerometer). This data is processed locally on your device to align the virtual sky with your physical direction. It is not stored or transmitted.</li>
                <li><strong>Camera Access:</strong> The Augmented Reality view requires camera access to overlay celestial information onto your real-world view. The camera feed is processed in real-time on your device and is not recorded, stored, or transmitted.</li>
            </ul>

            <h2>3. Acceptable Use</h2>
            <p>Orbital Gaze is intended for educational and personal use. You agree not to misuse the application in any way that could impair its functionality or interfere with other users' access.</p>
            <ul>
                <li>Do not attempt to reverse-engineer, decompile, or disassemble any part of the application.</li>
                <li>Do not use automated scripts to access or interact with the application in a way that differs from normal user interaction.</li>
            </ul>

            <h2>4. Disclaimer of Warranty</h2>
            <p>The application and its content are provided "as is" without any warranties of any kind. While we strive for accuracy, the satellite and celestial body positions are based on simplified orbital models and should be considered simulations. We do not guarantee the accuracy, completeness, or timeliness of the information provided.</p>

            <h2>5. Limitation of Liability</h2>
            <p>In no event shall the creators of Orbital Gaze be liable for any direct, indirect, incidental, special, or consequential damages arising out of the use or inability to use the application.</p>
        </div>
      </main>
    </div>
  );
}