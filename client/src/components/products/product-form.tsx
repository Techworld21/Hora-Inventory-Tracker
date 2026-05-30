import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertProductSchema, type Product } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const formSchema = insertProductSchema.extend({
  price: z.coerce.number().min(0, "Price must be positive"),
  stockLevel: z.coerce.number().min(0, "Stock cannot be negative"),
  barcode: z.string().optional(),
  imageUrl: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ProductFormProps {
  product?: Product | null;
  onSubmit: (data: any) => void;
  isPending: boolean;
}

export function ProductForm({ product, onSubmit, isPending }: ProductFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: product?.name || "",
      sku: product?.sku || "",
      barcode: product?.barcode || "",
      imageUrl: product?.imageUrl || "",
      category: product?.category || "Electronics",
      variant: product?.variant || "",
      stockLevel: product?.stockLevel || 0,
      price: product ? product.price / 100 : 0,
      supplier: product?.supplier || "",
    },
  });

  const handleSubmit = (data: FormValues) => {
    onSubmit({ ...data, price: Math.round(data.price * 100) });
  };

  const imageUrl = form.watch("imageUrl");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">

        {/* Image Preview */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl border border-border/50 bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
            {imageUrl ? (
              <img src={imageUrl} alt="Product" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
            ) : (
              <span className="text-2xl font-bold text-muted-foreground/40">{form.watch("name")?.charAt(0) || "?"}</span>
            )}
          </div>
          <FormField control={form.control} name="imageUrl" render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel>Image URL (optional)</FormLabel>
              <FormControl><Input placeholder="https://example.com/product.jpg" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>Product Name *</FormLabel>
              <FormControl><Input placeholder="e.g. Wireless Headphones" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="sku" render={({ field }) => (
            <FormItem>
              <FormLabel>SKU *</FormLabel>
              <FormControl><Input placeholder="e.g. WH-1000XM4" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="barcode" render={({ field }) => (
            <FormItem>
              <FormLabel>Barcode (optional)</FormLabel>
              <FormControl><Input placeholder="e.g. 123456789012" className="rounded-lg font-mono" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="variant" render={({ field }) => (
            <FormItem>
              <FormLabel>Variant (optional)</FormLabel>
              <FormControl><Input placeholder="e.g. Red / XL / 500ml" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem>
              <FormLabel>Category *</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {["Electronics", "Apparel", "Office", "Furniture", "Food & Beverage", "Health", "Other"].map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="supplier" render={({ field }) => (
            <FormItem>
              <FormLabel>Supplier *</FormLabel>
              <FormControl><Input placeholder="e.g. TechCorp Inc." className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="stockLevel" render={({ field }) => (
            <FormItem>
              <FormLabel>Initial Stock</FormLabel>
              <FormControl><Input type="number" min="0" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="price" render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>Unit Price ($) *</FormLabel>
              <FormControl><Input type="number" step="0.01" min="0" placeholder="0.00" className="rounded-lg" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        <div className="flex justify-end pt-2 border-t border-border/50">
          <Button type="submit" disabled={isPending} className="px-8 rounded-xl">
            {isPending ? "Saving..." : (product ? "Update Product" : "Add Product")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
