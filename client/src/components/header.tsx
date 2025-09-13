import { Store } from "lucide-react";

export default function Header() {
  return (
    <header className="bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-primary-foreground w-10 h-10 rounded-lg flex items-center justify-center">
              <Store className="text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">مخزن المسك</h1>
              <p className="text-sm text-muted-foreground">نظام إدارة النواقص</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">مرحباً،</span>
            <span className="text-sm font-medium">أحمد محمد</span>
          </div>
        </div>
      </div>
    </header>
  );
}
