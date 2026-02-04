
import RiskDashboard from "@/components/RiskDashboard";

export const metadata = {
  title: "RiskOS | Financial Narrative Intelligence",
  description: "Advanced risk analysis based on narrative diffusion and crowding.",
};

export default function Home() {
  return (
    <main className="min-h-screen bg-black">
      <RiskDashboard />
    </main>
  );
}
