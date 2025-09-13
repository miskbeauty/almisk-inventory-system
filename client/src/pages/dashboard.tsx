import { useState } from "react";
import Header from "@/components/header";
import Navigation from "@/components/navigation";
import ShortagesSection from "@/components/shortages-section";
import SuppliersSection from "@/components/suppliers-section";
import OrdersSection from "@/components/orders-section";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"shortages" | "suppliers" | "orders">("shortages");

  return (
    <div className="bg-background text-foreground min-h-screen">
      <Header />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
        
        {activeTab === "shortages" && <ShortagesSection />}
        {activeTab === "suppliers" && <SuppliersSection />}
        {activeTab === "orders" && <OrdersSection />}
      </div>
    </div>
  );
}
