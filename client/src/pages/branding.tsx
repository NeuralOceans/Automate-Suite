import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Paintbrush, Save, Eye } from "lucide-react";
import { useState, useEffect } from "react";

interface BrandingData {
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  companyName: string;
  favicon: string;
  font: string;
}

const FONT_OPTIONS = ["Inter", "Poppins", "Roboto", "Open Sans", "Lato", "Montserrat", "Nunito"];

export default function BrandingPage() {
  const { toast } = useToast();
  const [formData, setFormData] = useState<BrandingData>({
    logo: "",
    primaryColor: "#000000",
    secondaryColor: "#ffffff",
    accentColor: "#0066cc",
    companyName: "",
    favicon: "",
    font: "Inter",
  });

  const { data, isLoading } = useQuery<{ branding: BrandingData }>({
    queryKey: ["/api/branding"],
  });

  const updateBranding = useMutation({
    mutationFn: async (updates: Partial<BrandingData>) => {
      const res = await apiRequest("PATCH", "/api/branding", updates);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Branding settings saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/branding"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save branding",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (data?.branding) {
      setFormData(data.branding);
    }
  }, [data]);

  const handleInputChange = (field: keyof BrandingData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    updateBranding.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
          <div>
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-branding-title">
          White-Label Branding
        </h1>
        <p className="text-muted-foreground mt-1">
          Customize your organization's branding and appearance
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Paintbrush className="h-5 w-5" />
                Branding Settings
              </CardTitle>
              <CardDescription>
                Configure your organization's branding and visual identity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Company Name */}
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  placeholder="Enter your company name"
                  value={formData.companyName}
                  onChange={(e) => handleInputChange("companyName", e.target.value)}
                  data-testid="input-company-name"
                />
              </div>

              {/* Logo URL */}
              <div className="space-y-2">
                <Label htmlFor="logo-url">Logo URL</Label>
                <div className="space-y-2">
                  <Input
                    id="logo-url"
                    placeholder="https://example.com/logo.png"
                    value={formData.logo}
                    onChange={(e) => handleInputChange("logo", e.target.value)}
                    data-testid="input-logo-url"
                  />
                  {formData.logo && (
                    <div className="flex items-center justify-center p-4 rounded-md border bg-muted/50 h-24">
                      <img
                        src={formData.logo}
                        alt="Logo preview"
                        className="max-h-20 max-w-full object-contain"
                        data-testid="img-logo-preview"
                      />
                    </div>
                  )}
                  {!formData.logo && (
                    <div className="flex items-center justify-center p-4 rounded-md border bg-muted/50 h-24 text-muted-foreground">
                      No logo uploaded
                    </div>
                  )}
                </div>
              </div>

              {/* Favicon URL */}
              <div className="space-y-2">
                <Label htmlFor="favicon-url">Favicon URL</Label>
                <Input
                  id="favicon-url"
                  placeholder="https://example.com/favicon.ico"
                  value={formData.favicon}
                  onChange={(e) => handleInputChange("favicon", e.target.value)}
                  data-testid="input-favicon-url"
                />
              </div>

              {/* Color Section */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-medium">Color Scheme</h3>

                {/* Primary Color */}
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Primary Color</Label>
                  <div className="flex gap-3">
                    <input
                      id="primary-color"
                      type="color"
                      value={formData.primaryColor}
                      onChange={(e) => handleInputChange("primaryColor", e.target.value)}
                      className="h-10 w-16 rounded-md cursor-pointer border"
                      data-testid="input-primary-color"
                    />
                    <Input
                      type="text"
                      placeholder="#000000"
                      value={formData.primaryColor}
                      onChange={(e) => handleInputChange("primaryColor", e.target.value)}
                      className="flex-1"
                      data-testid="input-primary-color-hex"
                    />
                  </div>
                </div>

                {/* Secondary Color */}
                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Secondary Color</Label>
                  <div className="flex gap-3">
                    <input
                      id="secondary-color"
                      type="color"
                      value={formData.secondaryColor}
                      onChange={(e) => handleInputChange("secondaryColor", e.target.value)}
                      className="h-10 w-16 rounded-md cursor-pointer border"
                      data-testid="input-secondary-color"
                    />
                    <Input
                      type="text"
                      placeholder="#ffffff"
                      value={formData.secondaryColor}
                      onChange={(e) => handleInputChange("secondaryColor", e.target.value)}
                      className="flex-1"
                      data-testid="input-secondary-color-hex"
                    />
                  </div>
                </div>

                {/* Accent Color */}
                <div className="space-y-2">
                  <Label htmlFor="accent-color">Accent Color</Label>
                  <div className="flex gap-3">
                    <input
                      id="accent-color"
                      type="color"
                      value={formData.accentColor}
                      onChange={(e) => handleInputChange("accentColor", e.target.value)}
                      className="h-10 w-16 rounded-md cursor-pointer border"
                      data-testid="input-accent-color"
                    />
                    <Input
                      type="text"
                      placeholder="#0066cc"
                      value={formData.accentColor}
                      onChange={(e) => handleInputChange("accentColor", e.target.value)}
                      className="flex-1"
                      data-testid="input-accent-color-hex"
                    />
                  </div>
                </div>
              </div>

              {/* Font Family */}
              <div className="space-y-2 pt-4 border-t">
                <Label htmlFor="font">Font Family</Label>
                <Select value={formData.font} onValueChange={(value) => handleInputChange("font", value)}>
                  <SelectTrigger id="font" data-testid="select-font">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FONT_OPTIONS.map((font) => (
                      <SelectItem key={font} value={font}>
                        {font}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Save Button */}
              <div className="pt-4 border-t">
                <Button
                  onClick={handleSave}
                  disabled={updateBranding.isPending}
                  className="w-full sm:w-auto"
                  data-testid="button-save-branding"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateBranding.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Live Preview Section */}
        <div>
          <Card className="sticky top-6 h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="h-4 w-4" />
                Live Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Preview Card */}
              <div
                className="p-6 rounded-lg text-center space-y-3 border-2"
                style={{
                  backgroundColor: formData.secondaryColor,
                  borderColor: formData.primaryColor,
                  color: formData.primaryColor,
                  fontFamily: formData.font,
                }}
                data-testid="div-preview-card"
              >
                {formData.logo && (
                  <div className="flex justify-center mb-2">
                    <img
                      src={formData.logo}
                      alt="Preview logo"
                      className="max-h-16 object-contain"
                      data-testid="img-preview-logo"
                    />
                  </div>
                )}
                <h3 className="font-bold text-lg">
                  {formData.companyName || "Your Company"}
                </h3>
                <div
                  className="inline-block px-4 py-2 rounded text-sm font-medium text-white"
                  style={{ backgroundColor: formData.accentColor }}
                  data-testid="div-preview-accent-button"
                >
                  Sample Button
                </div>
              </div>

              {/* Preview Details */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Font:</span>
                  <span className="font-medium" data-testid="text-preview-font">
                    {formData.font}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground text-xs">Color Scheme</p>
                  <div className="flex gap-2">
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <div
                        className="h-8 w-full rounded border"
                        style={{ backgroundColor: formData.primaryColor }}
                        data-testid="div-color-primary"
                      />
                      <span className="text-xs text-muted-foreground">Primary</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <div
                        className="h-8 w-full rounded border"
                        style={{ backgroundColor: formData.secondaryColor }}
                        data-testid="div-color-secondary"
                      />
                      <span className="text-xs text-muted-foreground">Secondary</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 flex-1">
                      <div
                        className="h-8 w-full rounded border"
                        style={{ backgroundColor: formData.accentColor }}
                        data-testid="div-color-accent"
                      />
                      <span className="text-xs text-muted-foreground">Accent</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
