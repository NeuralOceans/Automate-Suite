import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check, Lock } from "lucide-react";
import { type ProductInfo, formatPrice } from "@/lib/products-data";

interface ProductCardProps {
  product: ProductInfo;
  isSubscribed?: boolean;
  subscriptionTier?: string;
}

export function ProductCard({ product, isSubscribed = false, subscriptionTier }: ProductCardProps) {
  const Icon = product.icon;
  const lowestPrice = Math.min(...product.pricing.map(p => p.monthlyFee));
  
  return (
    <Card 
      className="group relative overflow-visible transition-all duration-300 hover:border-primary/30"
      data-testid={`card-product-${product.slug}`}
    >
      <div className={`absolute inset-0 ${product.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300 rounded-lg`} />
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className={`p-3 rounded-lg ${product.color} text-white`}>
            <Icon className="h-6 w-6" />
          </div>
          {isSubscribed ? (
            <Badge variant="default" className="bg-accent text-accent-foreground">
              <Check className="h-3 w-3 mr-1" />
              {subscriptionTier || "Active"}
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-muted-foreground">
              From {formatPrice(lowestPrice)}/mo
            </Badge>
          )}
        </div>
        <CardTitle className="text-lg mt-4">{product.name}</CardTitle>
        <CardDescription className="line-clamp-2">
          {product.shortDescription}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <ul className="space-y-2 mb-6">
          {product.features.slice(0, 3).map((feature, index) => (
            <li key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 text-accent shrink-0" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        <Link href={`/products/${product.slug}`}>
          <Button 
            className="w-full group/btn"
            variant={isSubscribed ? "secondary" : "default"}
            data-testid={`button-view-${product.slug}`}
          >
            {isSubscribed ? (
              <>
                Open Dashboard
                <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover/btn:translate-x-1" />
              </>
            ) : (
              <>
                View Plans
                <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover/btn:translate-x-1" />
              </>
            )}
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export function LockedProductCard({ product }: { product: ProductInfo }) {
  const Icon = product.icon;
  const lowestPrice = Math.min(...product.pricing.map(p => p.monthlyFee));
  
  return (
    <Card 
      className="relative overflow-visible opacity-75"
      data-testid={`card-locked-${product.slug}`}
    >
      <div className="absolute inset-0 bg-muted/50 rounded-lg flex items-center justify-center z-10">
        <div className="text-center p-4">
          <Lock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm font-medium">Subscribe to access</p>
        </div>
      </div>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className={`p-3 rounded-lg bg-muted text-muted-foreground`}>
            <Icon className="h-6 w-6" />
          </div>
          <Badge variant="outline" className="text-muted-foreground">
            From {formatPrice(lowestPrice)}/mo
          </Badge>
        </div>
        <CardTitle className="text-lg mt-4 text-muted-foreground">{product.name}</CardTitle>
        <CardDescription className="line-clamp-2">
          {product.shortDescription}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
