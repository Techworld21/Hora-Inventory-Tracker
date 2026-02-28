import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProductForm } from "./product-form";
import type { Product } from "@shared/schema";
import { useCreateProduct, useUpdateProduct } from "@/hooks/use-products";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
}

export function ProductDialog({ open, onOpenChange, product }: ProductDialogProps) {
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (data: any) => {
    if (product) {
      await updateMutation.mutateAsync({ id: product.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border-border/50 rounded-2xl">
        <div className="px-6 py-6 border-b border-border/50 bg-muted/10">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {product ? "Edit Product" : "Add New Product"}
            </DialogTitle>
            <DialogDescription>
              {product 
                ? "Make changes to the product details below." 
                : "Fill in the details to add a new product to your inventory."}
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="p-6">
          <ProductForm 
            product={product} 
            onSubmit={handleSubmit} 
            isPending={isPending} 
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
