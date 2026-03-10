import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles, Zap } from "lucide-react";
import { formatPrice } from "@/lib/products-data";

interface PricingTierCardProps {
  tier: string;
  tierName: string;
  setupFee: number;
  monthlyFee: number;
  deliverables: string[];
  isPopular?: boolean;
  isCurrentTier?: boolean;
  onSelect?: () => void;
  isLoading?: boolean;
}

export function PricingTierCard({
  tier,
  tierName,
  setupFee,
  monthlyFee,
  deliverables,
  isPopular = false,
  isCurrentTier = false,
  onSelect,
  isLoading = false
}: PricingTierCardProps) {
  return (
    <Card 
      className={`relative overflow-visible transition-all duration-300 ${
        isPopular ? 'border-primary ring-2 ring-primary/20' : ''
      } ${isCurrentTier ? 'border-accent' : ''}`}
      data-testid={`card-pricing-${tier}`}
    >
      {isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-primary text-primary-foreground shadow-lg">
            <Sparkles className="h-3 w-3 mr-1" />
            Most Popular
          </Badge>
        </div>
      )}
      {isCurrentTier && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-accent text-accent-foreground shadow-lg">
            <Check className="h-3 w-3 mr-1" />
            Current Plan
          </Badge>
        </div>
      )}
      <CardHeader className="text-center pb-2 pt-8">
        <CardTitle className="text-xl">{tierName}</CardTitle>
        <CardDescription className="capitalize">{tier} tier</CardDescription>
      </CardHeader>
      <CardContent className="text-center">
        <div className="mb-6">
          <div className="flex items-baseline justify-center gap-1">
            <span className="text-4xl font-bold">{formatPrice(monthlyFee)}</span>
            <span className="text-muted-foreground">/mo</span>
          </div>
          {setupFee > 0 && (
            <p className="text-sm text-muted-foreground mt-1">
              + {formatPrice(setupFee)} one-time setup
            </p>
          )}
        </div>
        
        <ul className="space-y-3 text-left mb-6">
          {deliverables.map((item, index) => (
            <li key={index} className="flex items-start gap-3 text-sm">
              <Check className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        
        <Button 
          className="w-full"
          variant={isCurrentTier ? "secondary" : isPopular ? "default" : "outline"}
          onClick={onSelect}
          disabled={isCurrentTier || isLoading}
          data-testid={`button-select-${tier}`}
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Processing...
            </span>
          ) : isCurrentTier ? (
            "Current Plan"
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Get Started
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
