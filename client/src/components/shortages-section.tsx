import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Building, Package, Edit, Trash2, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { insertShortageSchema, type InsertShortage, type SupplierWithShortages, type Shortage, type Supplier } from "@shared/schema";
import { z } from "zod";

const shortageFormSchema = insertShortageSchema.extend({
  productName: z.string().min(1, "اسم المنتج مطلوب"),
  quantity: z.coerce.number().min(1, "الكمية يجب أن تكون أكبر من صفر"),
  supplierId: z.string().min(1, "اختيار المورد مطلوب"),
});

export default function ShortagesSection() {
  const { toast } = useToast();
  const [editingShortage, setEditingShortage] = useState<Shortage | null>(null);

  const form = useForm<z.infer<typeof shortageFormSchema>>({
    resolver: zodResolver(shortageFormSchema),
    defaultValues: {
      productName: "",
      quantity: 1,
      supplierId: "",
      notes: "",
    },
  });

  const { data: suppliersWithShortages = [], isLoading } = useQuery<SupplierWithShortages[]>({
    queryKey: ["/api/suppliers/with-shortages"],
  });

  const { data: suppliers = [] } = useQuery<Supplier[]>({
    queryKey: ["/api/suppliers"],
  });

  const addShortageMutation = useMutation({
    mutationFn: (data: InsertShortage) => apiRequest("POST", "/api/shortages", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      form.reset();
      toast({ title: "تم إضافة النقص بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في إضافة النقص", variant: "destructive" });
    },
  });

  const updateShortageMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertShortage> }) => 
      apiRequest("PUT", `/api/shortages/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      setEditingShortage(null);
      form.reset();
      toast({ title: "تم تحديث النقص بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في تحديث النقص", variant: "destructive" });
    },
  });

  const deleteShortageMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/shortages/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      toast({ title: "تم حذف النقص بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في حذف النقص", variant: "destructive" });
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
        queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        toast({ title: "تم إرسال الطلب بنجاح" });
      });
    },
    onError: () => {
      toast({ title: "فشل في إرسال الطلب", variant: "destructive" });
    },
  });

  const onSubmit = (data: z.infer<typeof shortageFormSchema>) => {
    if (editingShortage) {
      updateShortageMutation.mutate({ id: editingShortage.id, data });
    } else {
      addShortageMutation.mutate(data);
    }
  };

  const handleEdit = (shortage: Shortage) => {
    setEditingShortage(shortage);
    form.reset({
      productName: shortage.productName,
      quantity: shortage.quantity,
      supplierId: shortage.supplierId,
      notes: shortage.notes || "",
    });
  };

  const handleCancelEdit = () => {
    setEditingShortage(null);
    form.reset({
      productName: "",
      quantity: 1,
      supplierId: "",
      notes: "",
    });
  };

  if (isLoading) {
    return <div className="text-center py-8">جاري التحميل...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Add Shortage Form */}
      <div className="lg:col-span-1">
        <Card>
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Plus className="text-primary" />
              {editingShortage ? "تعديل النقص" : "إضافة نقص جديد"}
            </h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="productName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>اسم المنتج</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="أدخل اسم المنتج" 
                          {...field} 
                          data-testid="input-product-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الكمية المطلوبة</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="الكمية" 
                          {...field} 
                          data-testid="input-quantity"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="supplierId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المورد</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-supplier">
                            <SelectValue placeholder="اختر المورد" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {suppliers.map((supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="ملاحظات إضافية..." 
                          {...field} 
                          value={field.value || ""}
                          data-testid="textarea-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2">
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={addShortageMutation.isPending || updateShortageMutation.isPending}
                    data-testid="button-submit-shortage"
                  >
                    <Plus className="w-4 h-4 ml-2" />
                    {editingShortage ? "حفظ التعديل" : "إضافة النقص"}
                  </Button>
                  {editingShortage && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleCancelEdit}
                      data-testid="button-cancel-edit"
                    >
                      إلغاء
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* Shortages by Supplier */}
      <div className="lg:col-span-2">
        <div className="space-y-6">
          {suppliersWithShortages.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد نواقص</h3>
                <p className="text-muted-foreground">قم بإضافة النواقص من النموذج المجاور</p>
              </CardContent>
            </Card>
          ) : (
            suppliersWithShortages
              .filter(supplier => supplier.shortages.length > 0)
              .map((supplier) => (
                <Card key={supplier.id}>
                  <div className="p-4 border-b border-border">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="bg-secondary text-secondary-foreground w-8 h-8 rounded-full flex items-center justify-center">
                          <Building className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-semibold">{supplier.name}</h3>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <span>📱</span>
                            {supplier.whatsappNumber}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-warning/10 text-warning px-2 py-1 rounded-md text-xs font-medium">
                          {supplier.shortageCount} نواقص
                        </span>
                        <Button
                          size="sm"
                          className="bg-green-500 hover:bg-green-600 text-white"
                          onClick={() => sendWhatsAppMutation.mutate(supplier.id)}
                          disabled={sendWhatsAppMutation.isPending}
                          data-testid={`button-send-whatsapp-${supplier.id}`}
                        >
                          <Send className="w-4 h-4 ml-1" />
                          إرسال الطلب
                        </Button>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      {supplier.shortages.map((shortage) => (
                        <div 
                          key={shortage.id} 
                          className="flex items-center justify-between p-3 bg-muted rounded-md"
                        >
                          <div className="flex items-center gap-3">
                            <div className="bg-warning/20 w-8 h-8 rounded-full flex items-center justify-center">
                              <Package className="w-4 h-4 text-warning" />
                            </div>
                            <div>
                              <h4 className="font-medium">{shortage.productName}</h4>
                              <p className="text-sm text-muted-foreground">
                                الكمية: {shortage.quantity}
                                <span className="mr-4">
                                  التاريخ: {new Date(shortage.createdAt).toLocaleDateString('ar-SA')}
                                </span>
                              </p>
                              {shortage.notes && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  ملاحظة: {shortage.notes}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(shortage)}
                              data-testid={`button-edit-shortage-${shortage.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (confirm("هل أنت متأكد من حذف هذا النقص؟")) {
                                  deleteShortageMutation.mutate(shortage.id);
                                }
                              }}
                              className="text-destructive hover:text-destructive/80"
                              data-testid={`button-delete-shortage-${shortage.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
