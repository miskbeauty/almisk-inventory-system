import { AlertTriangle, Users, ShoppingCart } from "lucide-react";

interface NavigationProps {
  activeTab: "shortages" | "suppliers" | "orders";
  onTabChange: (tab: "shortages" | "suppliers" | "orders") => void;
}

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  const tabs = [
    { key: "shortages" as const, label: "النواقص", icon: AlertTriangle },
    { key: "suppliers" as const, label: "الموردين", icon: Users },
    { key: "orders" as const, label: "الطلبات", icon: ShoppingCart },
  ];

  return (
    <nav className="mb-8">
      <div className="flex gap-2 bg-muted p-1 rounded-lg w-fit">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            data-testid={`tab-${key}`}
            onClick={() => onTabChange(key)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
              activeTab === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
