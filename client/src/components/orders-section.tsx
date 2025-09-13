import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ShoppingCart, Eye, Send, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { OrderWithDetails } from "@shared/schema";

export default function OrdersSection() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: orders = [], isLoading } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
  });

  const updateOrderStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => 
      apiRequest("PUT", `/api/orders/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "تم تحديث حالة الطلب بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في تحديث حالة الطلب", variant: "destructive" });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "تم حذف الطلب بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في حذف الطلب", variant: "destructive" });
    },
  });

  const sendWhatsAppMutation = useMutation({
    mutationFn: (supplierId: string) => apiRequest("POST", `/api/send-whatsapp/${supplierId}`, {}),
    onSuccess: (response) => {
      const data = response.json();
      data.then((result: any) => {
        if (result.whatsappUrl) {
          window.open(result.whatsappUrl, '_blank');
        }
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        toast({ title: "تم إرسال الطلب بنجاح" });
      });
    },
    onError: () => {
      toast({ title: "فشل في إرسال الطلب", variant: "destructive" });
    },
  });

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "sent": return "تم الإرسال";
      case "pending": return "في الانتظار";
      case "delivered": return "تم التسليم";
      case "cancelled": return "ملغي";
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "sent": return "bg-green-500/10 text-green-600";
      case "pending": return "bg-yellow-500/10 text-yellow-600";
      case "delivered": return "bg-blue-500/10 text-blue-600";
      case "cancelled": return "bg-red-500/10 text-red-600";
      default: return "bg-gray-500/10 text-gray-600";
    }
  };

  const filteredOrders = orders.filter(order => 
    statusFilter === "all" || order.status === statusFilter
  );

  if (isLoading) {
    return <div className="text-center py-8">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">سجل الطلبات</h2>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-order-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الطلبات</SelectItem>
              <SelectItem value="sent">تم الإرسال</SelectItem>
              <SelectItem value="pending">في الانتظار</SelectItem>
              <SelectItem value="delivered">تم التسليم</SelectItem>
              <SelectItem value="cancelled">ملغي</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">لا توجد طلبات</h3>
            <p className="text-muted-foreground">
              {statusFilter === "all" 
                ? "سيتم عرض الطلبات هنا عند إنشائها"
                : `لا توجد طلبات بحالة "${getStatusLabel(statusFilter)}"`
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <Card key={order.id}>
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary text-primary-foreground w-10 h-10 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold">
                        طلب #{order.id.slice(-8)}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        المورد: {order.supplier.name}
                        <span className="mr-4">
                          التاريخ: {new Date(order.createdAt).toLocaleDateString('ar-SA')}
                        </span>
                        {order.sentAt && (
                          <span className="mr-4">
                            تاريخ الإرسال: {new Date(order.sentAt).toLocaleDateString('ar-SA')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      data-testid={`button-view-order-${order.id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>{item.productName}</span>
                      <span>الكمية: {item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-border flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    إجمالي المنتجات: {order.totalItems}
                  </span>
                  <div className="flex gap-2">
                    {order.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          className="bg-green-500 hover:bg-green-600 text-white"
                          onClick={() => {
                            updateOrderStatusMutation.mutate({ id: order.id, status: "sent" });
                          }}
                          disabled={updateOrderStatusMutation.isPending}
                          data-testid={`button-send-order-${order.id}`}
                        >
                          <Send className="w-4 h-4 ml-1" />
                          إرسال الطلب
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            if (confirm("هل أنت متأكد من إلغاء هذا الطلب؟")) {
                              updateOrderStatusMutation.mutate({ id: order.id, status: "cancelled" });
                            }
                          }}
                          disabled={updateOrderStatusMutation.isPending}
                          data-testid={`button-cancel-order-${order.id}`}
                        >
                          <X className="w-4 h-4 ml-1" />
                          إلغاء
                        </Button>
                      </>
                    )}
                    {order.status === "sent" && (
                      <Button
                        size="sm"
                        className="bg-green-500 hover:bg-green-600 text-white"
                        onClick={() => sendWhatsAppMutation.mutate(order.supplier.id)}
                        disabled={sendWhatsAppMutation.isPending}
                        data-testid={`button-resend-whatsapp-${order.id}`}
                      >
                        <Send className="w-4 h-4 ml-1" />
                        إعادة الإرسال
                      </Button>
                    )}
                    {(order.status === "cancelled" || order.status === "delivered") && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (confirm("هل أنت متأكد من حذف هذا الطلب؟")) {
                            deleteOrderMutation.mutate(order.id);
                          }
                        }}
                        disabled={deleteOrderMutation.isPending}
                        data-testid={`button-delete-order-${order.id}`}
                      >
                        <X className="w-4 h-4 ml-1" />
                        حذف
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
