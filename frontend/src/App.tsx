import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { TeamMembersShell } from "./components/TeamMembersShell";

export function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <TeamMembersShell />
      </main>
      <Footer />
    </div>
  );
}

export default App;
