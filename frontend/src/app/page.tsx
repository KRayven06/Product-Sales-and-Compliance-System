import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Shield, Activity, Scale, CheckCircle2 } from "lucide-react"

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/30">
      <header className="px-6 h-20 flex items-center justify-between border-b bg-background/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Shield className="w-8 h-8 text-primary" />
          <span className="font-bold text-xl tracking-tight">ComplyAI</span>
        </div>
        <nav className="hidden md:flex gap-6 font-medium text-sm">
          <Link href="#features" className="hover:text-primary transition-colors">Features</Link>
          <Link href="#how-it-works" className="hover:text-primary transition-colors">How it Works</Link>
          <Link href="#pricing" className="hover:text-primary transition-colors">Pricing</Link>
        </nav>
        <Link href="/scanner">
          <Button className="rounded-full shadow-lg hover:shadow-primary/20 transition-all font-semibold px-6">
            Start Review
          </Button>
        </Link>
      </header>

      <main className="flex-1">
        <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>
          
          <div className="container px-4 md:px-6 relative z-10 mx-auto text-center space-y-8 max-w-4xl">
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground to-foreground/70">
              Ship Faster. <span className="text-primary">Stay Compliant.</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mx-auto max-w-2xl text-balance">
              The AI-powered legal compliance assistant for modern product teams. Run instant automated reviews against GDPR, DPDP, CCPA, and more before you launch.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-8">
              <Link href="/scanner">
                <Button size="lg" className="rounded-full h-14 px-8 text-lg w-full sm:w-auto shadow-xl shadow-primary/20 animate-pulse-slow">
                  Run Product Analysis
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="rounded-full h-14 px-8 text-lg w-full sm:w-auto">
                View Documentation
              </Button>
            </div>
          </div>
        </section>

        <section id="features" className="py-24 bg-secondary/50">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Multi-Agent Legal Review</h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Our advanced AI simulates an entire legal team to evaluate your product simultaneously.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="glass p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.02] transition-transform">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Activity className="w-24 h-24" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 text-blue-500 flex items-center justify-center mb-6">
                  <Activity className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Analyst Agent</h3>
                <p className="text-muted-foreground relative z-10">
                  Deconstructs your product features and maps them to technical requirements and potential legal triggers.
                </p>
              </div>

              <div className="glass p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.02] transition-transform">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Scale className="w-24 h-24" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center mb-6">
                  <Scale className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Critic Agent</h3>
                <p className="text-muted-foreground relative z-10">
                  Challenges assumptions, stress-tests edge cases, and hunts for obscure regulatory violations.
                </p>
              </div>

              <div className="glass p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.02] transition-transform">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <CheckCircle2 className="w-24 h-24" />
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Judge Agent</h3>
                <p className="text-muted-foreground relative z-10">
                  Synthesizes findings into actionable engineering remedies, a final score, and an executive report.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-background">
        <div className="container px-4 md:px-6 mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <span className="font-semibold">ComplyAI Platform</span>
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Designed for forward-thinking engineering teams. Not real legal advice.
          </p>
        </div>
      </footer>
    </div>
  )
}
