import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Building, Search, Edit, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { insertSupplierSchema, type InsertSupplier, type SupplierWithShortages, type Supplier } from "@shared/schema";
import { z } from "zod";

const supplierFormSchema = insertSupplierSchema.extend({
  name: z.string().min(1, "اسم المورد مطلوب"),
  whatsappNumber: z.string().min(1, "رقم الواتساب مطلوب"),
});

export default function SuppliersSection() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const form = useForm<z.infer<typeof supplierFormSchema>>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: "",
      whatsappNumber: "",
      address: "",
      notes: "",
    },
  });

  const { data: suppliersWithShortages = [], isLoading } = useQuery<SupplierWithShortages[]>({
    queryKey: ["/api/suppliers/with-shortages"],
  });

  const addSupplierMutation = useMutation({
    mutationFn: (data: InsertSupplier) => apiRequest("POST", "/api/suppliers", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      form.reset();
      toast({ title: "تم إضافة المورد بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في إضافة المورد", variant: "destructive" });
    },
  });

  const updateSupplierMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertSupplier> }) => 
      apiRequest("PUT", `/api/suppliers/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      setEditingSupplier(null);
      form.reset();
      toast({ title: "تم تحديث المورد بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في تحديث المورد", variant: "destructive" });
    },
  });

  const deleteSupplierMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/suppliers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers/with-shortages"] });
      toast({ title: "تم حذف المورد بنجاح" });
    },
    onError: () => {
      toast({ title: "فشل في حذف المورد", variant: "destructive" });
    },
  });

  const onSubmit = (data: z.infer<typeof supplierFormSchema>) => {
    if (editingSupplier) {
      updateSupplierMutation.mutate({ id: editingSupplier.id, data });
    } else {
      addSupplierMutation.mutate(data);
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    form.reset({
      name: supplier.name,
      whatsappNumber: supplier.whatsappNumber,
      address: supplier.address || "",
      notes: supplier.notes || "",
    });
  };

  const handleCancelEdit = () => {
    setEditingSupplier(null);
    form.reset({
      name: "",
      whatsappNumber: "",
      address: "",
      notes: "",
    });
  };

  const filteredSuppliers = suppliersWithShortages.filter(supplier =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return <div className="text-center py-8">جاري التحميل...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Add Supplier Form */}
      <div className="lg:col-span-1">
        <Card>
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <UserPlus className="text-primary" />
              {editingSupplier ? "تعديل المورد" : "إضافة مورد جديد"}
            </h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>اسم المورد</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="أدخل اسم المورد" 
                          {...field} 
                          data-testid="input-supplier-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="whatsappNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رقم الواتساب</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="+966 50 123 4567" 
                          {...field} 
                          data-testid="input-whatsapp-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>العنوان</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="عنوان المورد" 
                          {...field} 
                          value={field.value || ""}
                          data-testid="input-address"
                        />
                      </FormControl>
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
                          data-testid="textarea-supplier-notes"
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
                    disabled={addSupplierMutation.isPending || updateSupplierMutation.isPending}
                    data-testid="button-submit-supplier"
                  >
                    <UserPlus className="w-4 h-4 ml-2" />
                    {editingSupplier ? "حفظ التعديل" : "إضافة المورد"}
                  </Button>
                  {editingSupplier && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleCancelEdit}
                      data-testid="button-cancel-edit-supplier"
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

      {/* Suppliers List */}
      <div className="lg:col-span-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">قائمة الموردين</h2>
            <div className="relative">
              <Input
                placeholder="البحث عن مورد..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 w-64"
                data-testid="input-search-suppliers"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            </div>
          </div>

          {filteredSuppliers.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Building className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">لا توجد موردين</h3>
                <p className="text-muted-foreground">قم بإضافة موردين من النموذج المجاور</p>
              </CardContent>
            </Card>
          ) : (
            filteredSuppliers.map((supplier) => (
              <Card key={supplier.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="bg-secondary text-secondary-foreground w-12 h-12 rounded-full flex items-center justify-center">
                        <Building className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold" data-testid={`text-supplier-name-${supplier.id}`}>
                          {supplier.name}
                        </h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-1 mb-1">
                          <span>📱</span>
                          {supplier.whatsappNumber}
                        </p>
                        {supplier.address && (
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <span>📍</span>
                            {supplier.address}
                          </p>
                        )}
                        {supplier.notes && (
                          <p className="text-sm text-muted-foreground mt-1">
                            ملاحظة: {supplier.notes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-center">
                        <div className={`text-lg font-bold ${supplier.shortageCount > 0 ? 'text-warning' : 'text-muted-foreground'}`}>
                          {supplier.shortageCount}
                        </div>
                        <div className="text-xs text-muted-foreground">نواقص</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(supplier)}
                        data-testid={`button-edit-supplier-${supplier.id}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("هل أنت متأكد من حذف هذا المورد؟ سيتم حذف جميع النواقص المرتبطة به أيضاً.")) {
                            deleteSupplierMutation.mutate(supplier.id);
                          }
                        }}
                        className="text-destructive hover:text-destructive/80"
                        data-testid={`button-delete-supplier-${supplier.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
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
