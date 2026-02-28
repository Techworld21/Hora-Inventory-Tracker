import { useDashboardStats, useDashboardActivities } from "@/hooks/use-dashboard";
import { StatCard } from "@/components/dashboard/stat-card";
import { Package, AlertTriangle, DollarSign, Clock, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { format } from "date-fns";

// Mock data for chart since backend doesn't provide time-series yet
const chartData = [
  { name: 'Mon', value: 12400 },
  { name: 'Tue', value: 13200 },
  { name: 'Wed', value: 12800 },
  { name: 'Thu', value: 14500 },
  { name: 'Fri', value: 15100 },
  { name: 'Sat', value: 14800 },
  { name: 'Sun', value: 16200 },
];

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: activities, isLoading: activitiesLoading } = useDashboardActivities();

  // Convert cents to formatted currency
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(cents / 100);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your inventory and recent activities.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Items"
          value={stats?.totalItems || 0}
          icon={<Package className="w-5 h-5" />}
          isLoading={statsLoading}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats?.lowStockCount || 0}
          icon={<AlertTriangle className="w-5 h-5 text-warning" />}
          isLoading={statsLoading}
          description="Items below threshold"
        />
        <StatCard
          title="Total Value"
          value={stats ? formatCurrency(stats.totalValue) : "$0"}
          icon={<DollarSign className="w-5 h-5 text-success" />}
          isLoading={statsLoading}
          trend={{ value: 4, isPositive: true }}
        />
        <StatCard
          title="Pending Orders"
          value={stats?.pendingOrders || 0}
          icon={<Clock className="w-5 h-5" />}
          isLoading={statsLoading}
          description="Awaiting fulfillment"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart Area */}
        <Card className="lg:col-span-2 border-border/50 shadow-sm rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-border/50 bg-muted/10 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Inventory Value Trends
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickFormatter={(value) => `$${value / 1000}k`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: '1px solid hsl(var(--border))',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    }}
                    formatter={(value: number) => [`$${value}`, 'Value']}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6, stroke: 'hsl(var(--background))', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card className="border-border/50 shadow-sm rounded-2xl overflow-hidden flex flex-col">
          <CardHeader className="border-b border-border/50 bg-muted/10 pb-4">
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto">
            {activitiesLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-muted mt-2"></div>
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : activities?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground flex flex-col items-center justify-center h-full">
                <Package className="w-8 h-8 mb-2 opacity-20" />
                <p>No recent activities</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {activities?.slice(0, 6).map((activity) => (
                  <div key={activity.id} className="p-4 hover:bg-muted/30 transition-colors flex gap-4">
                    <div className={`mt-1 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                      ${activity.action === 'added' ? 'bg-success/10 text-success' : 
                        activity.action === 'deleted' ? 'bg-destructive/10 text-destructive' : 
                        'bg-primary/10 text-primary'}`}
                    >
                      {activity.action === 'added' && <Package className="w-4 h-4" />}
                      {activity.action === 'updated' && <TrendingUp className="w-4 h-4" />}
                      {activity.action === 'deleted' && <AlertTriangle className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{activity.details}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {format(new Date(activity.createdAt), 'MMM d, h:mm a')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
