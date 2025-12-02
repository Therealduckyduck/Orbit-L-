
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Globe, View, Target, CheckCircle, FileText, Shield, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 flex h-24 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <div className="w-24"></div> {/* Spacer */}
        <div className="flex flex-col items-center text-center">
            <Link href="/" className="flex flex-col items-center gap-2">
              <Image src="/logo.png" alt="Orbital Gaze Logo" width={56} height={56} className="rounded-full" />
              <span className="text-xl font-bold tracking-tighter">Orbital Gaze</span>
            </Link>
            <p className="mt-1 text-xs text-muted-foreground italic">"without light, no one would be afraid of the dark" For Doni.</p>
        </div>
        <Button asChild>
          <Link href="/app">
            Launch App <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center gap-6 py-20 text-center sm:py-32 md:py-40">
          <div className="container px-4 md:px-6">
             <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl">
              Your Window to the Cosmos
            </h1>
            <p className="mx-auto max-w-[700px] py-4 text-lg text-muted-foreground md:text-xl">
              Track solar observatory satellites with an intuitive, Google Earth-like interface and explore the sky with augmented reality.
            </p>
            <Button asChild size="lg">
              <Link href="/app">
                Start Exploring
              </Link>
            </Button>
          </div>
        </section>
        
        {/* Features Section */}
        <section id="features" className="w-full bg-muted py-12 md:py-24 lg:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-background px-3 py-1 text-sm">Key Features</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">Explore the Solar System Like Never Before</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Orbital Gaze provides powerful tools for both amateur and professional astronomers to monitor solar missions.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 py-12 sm:grid-cols-2 md:grid-cols-3">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-6 w-6 text-accent" />
                    Interactive 3D Globe
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Rotate and zoom a detailed 3D model of the Earth to view satellite trajectories and user location in real-time.
                  </p>
                </CardContent>
              </Card>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <View className="h-6 w-6 text-accent" />
                    Augmented Reality View
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Use your device's camera to overlay satellite positions, the Sun, and the Moon onto your real-world view of the sky.
                  </p>
                </CardContent>
              </Card>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-6 w-6 text-accent" />
                    Live Satellite Tracking
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Select from a list of major solar observatories and watch their simulated orbital motion around the Earth or in space.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-background">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row md:px-6">
          <div className="flex items-center gap-2">
            <Image src="/logo.png" alt="Orbital Gaze Logo" width={32} height={32} className="rounded-full" />
            <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Orbital Gaze. All rights reserved.</p>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-4 text-sm sm:gap-6">
            <Link href="/policies" className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
              <Shield className="h-4 w-4" /> Policies & Procedures
            </Link>
            <Link href="/agreement" className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
              <FileText className="h-4 w-4" /> Service Agreement
            </Link>
            <Link href="/rights" className="flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
              <CheckCircle className="h-4 w-4" /> User Rights
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
