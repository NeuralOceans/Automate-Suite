import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { 
  Check, 
  Loader2, 
  Star,
  MessageSquare,
  Settings2,
  Zap,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  AlertCircle
} from "lucide-react";
import { SiGoogle, SiYelp, SiFacebook } from "react-icons/si";

type WizardStep = "connect" | "templates" | "settings" | "activate";

type ReviewPlatform = {
  id: string;
  name: string;
  icon: React.ReactNode;
  connected: boolean;
  reviewCount?: number;
};

type ResponseTemplate = {
  id: string;
  type: "positive" | "neutral" | "negative";
  template: string;
};

export function ReviewAutomationWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("connect");
  const [connecting, setConnecting] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<ReviewPlatform[]>([
    { id: "google", name: "Google Business", icon: <SiGoogle className="h-5 w-5" />, connected: false },
    { id: "yelp", name: "Yelp", icon: <SiYelp className="h-5 w-5" />, connected: false },
    { id: "facebook", name: "Facebook", icon: <SiFacebook className="h-5 w-5" />, connected: false },
  ]);
  const [templates, setTemplates] = useState<ResponseTemplate[]>([
    { 
      id: "1", 
      type: "positive", 
      template: "Thank you so much for your wonderful review, {name}! We're thrilled to hear you had a great experience. Your feedback means the world to us!" 
    },
    { 
      id: "2", 
      type: "neutral", 
      template: "Thank you for your feedback, {name}. We appreciate you taking the time to share your experience. We'd love to hear how we can make your next visit even better!" 
    },
    { 
      id: "3", 
      type: "negative", 
      template: "We're sorry to hear about your experience, {name}. This isn't the standard we strive for. Please reach out to us directly at [email] so we can make this right." 
    },
  ]);
  const [autoRespond, setAutoRespond] = useState(true);
  const [escalateNegative, setEscalateNegative] = useState(true);
  const [responseDelay, setResponseDelay] = useState("1");
  const [isActivating, setIsActivating] = useState(false);

  const connectedPlatforms = platforms.filter(p => p.connected);

  const handleConnect = async (platformId: string) => {
    setConnecting(platformId);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setPlatforms(prev => prev.map(p => 
      p.id === platformId 
        ? { ...p, connected: true, reviewCount: Math.floor(Math.random() * 200) + 50 }
        : p
    ));
    
    setConnecting(null);
    toast({
      title: "Platform Connected",
      description: `Your ${platforms.find(p => p.id === platformId)?.name} account has been linked.`,
    });
  };

  const handleDisconnect = (platformId: string) => {
    setPlatforms(prev => prev.map(p => 
      p.id === platformId 
        ? { ...p, connected: false, reviewCount: undefined }
        : p
    ));
  };

  const updateTemplate = (id: string, template: string) => {
    setTemplates(prev => prev.map(t => 
      t.id === id ? { ...t, template } : t
    ));
  };

  const handleActivate = async () => {
    setIsActivating(true);
    await new Promise(resolve => setTimeout(resolve, 2500));
    setIsActivating(false);
    
    toast({
      title: "Review Automation Activated!",
      description: "Your AI-powered review responses are now live.",
    });
  };

  const steps = [
    { id: "connect", label: "Connect", icon: Star },
    { id: "templates", label: "Templates", icon: MessageSquare },
    { id: "settings", label: "Settings", icon: Settings2 },
    { id: "activate", label: "Activate", icon: Zap },
  ];

  const getTemplateIcon = (type: string) => {
    switch (type) {
      case "positive": return <ThumbsUp className="h-4 w-4 text-accent" />;
      case "neutral": return <Star className="h-4 w-4 text-yellow-500" />;
      case "negative": return <ThumbsDown className="h-4 w-4 text-destructive" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <button
              onClick={() => setStep(s.id as WizardStep)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                step === s.id 
                  ? "bg-primary text-primary-foreground" 
                  : connectedPlatforms.length > 0 || s.id === "connect"
                    ? "bg-muted hover-elevate cursor-pointer"
                    : "bg-muted/50 text-muted-foreground cursor-not-allowed"
              }`}
              disabled={connectedPlatforms.length === 0 && s.id !== "connect"}
              data-testid={`wizard-step-${s.id}`}
            >
              <s.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-border mx-2" />
            )}
          </div>
        ))}
      </div>

      {step === "connect" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              Connect Review Platforms
            </CardTitle>
            <CardDescription>
              Link your review platforms to enable automated monitoring and responses.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {platforms.map(platform => (
              <div 
                key={platform.id}
                className="flex items-center justify-between p-4 border rounded-lg"
                data-testid={`platform-${platform.id}`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    {platform.icon}
                  </div>
                  <div>
                    <p className="font-medium">{platform.name}</p>
                    {platform.connected && platform.reviewCount && (
                      <p className="text-sm text-muted-foreground">
                        {platform.reviewCount} reviews found
                      </p>
                    )}
                  </div>
                </div>
                
                {platform.connected ? (
                  <div className="flex items-center gap-2">
                    <Badge className="bg-accent text-accent-foreground">
                      <Check className="h-3 w-3 mr-1" />
                      Connected
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDisconnect(platform.id)}
                      data-testid={`disconnect-${platform.id}`}
                    >
                      Disconnect
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => handleConnect(platform.id)}
                    disabled={connecting === platform.id}
                    data-testid={`connect-${platform.id}`}
                  >
                    {connecting === platform.id ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Connect
                      </>
                    )}
                  </Button>
                )}
              </div>
            ))}

            {connectedPlatforms.length > 0 && (
              <div className="pt-4 border-t">
                <Button 
                  onClick={() => setStep("templates")} 
                  className="w-full"
                  data-testid="button-next-templates"
                >
                  Continue to Response Templates
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === "templates" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Response Templates
            </CardTitle>
            <CardDescription>
              Customize AI response templates for different review types.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {templates.map(template => (
              <div key={template.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  {getTemplateIcon(template.type)}
                  <Label className="capitalize">{template.type} Reviews</Label>
                </div>
                <Textarea
                  value={template.template}
                  onChange={(e) => updateTemplate(template.id, e.target.value)}
                  rows={3}
                  placeholder={`Template for ${template.type} reviews...`}
                  data-testid={`template-${template.type}`}
                />
                <p className="text-xs text-muted-foreground">
                  Use {"{name}"} to insert the reviewer's name
                </p>
              </div>
            ))}

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("connect")} data-testid="button-back-connect">
                Back
              </Button>
              <Button 
                onClick={() => setStep("settings")} 
                className="flex-1"
                data-testid="button-next-settings"
              >
                Continue to Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-primary" />
              Automation Settings
            </CardTitle>
            <CardDescription>
              Configure how the AI responds to reviews.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <p className="font-medium">Auto-Respond to Reviews</p>
                <p className="text-sm text-muted-foreground">
                  Automatically respond to new reviews using AI
                </p>
              </div>
              <Switch
                checked={autoRespond}
                onCheckedChange={setAutoRespond}
                data-testid="switch-auto-respond"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <div>
                  <p className="font-medium">Escalate Negative Reviews</p>
                  <p className="text-sm text-muted-foreground">
                    Send alerts for 1-2 star reviews
                  </p>
                </div>
              </div>
              <Switch
                checked={escalateNegative}
                onCheckedChange={setEscalateNegative}
                data-testid="switch-escalate"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="response-delay">Response Delay (hours)</Label>
              <Input
                id="response-delay"
                type="number"
                min="0"
                max="24"
                value={responseDelay}
                onChange={(e) => setResponseDelay(e.target.value)}
                data-testid="input-delay"
              />
              <p className="text-xs text-muted-foreground">
                Wait time before auto-responding (0 for immediate)
              </p>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("templates")} data-testid="button-back-templates">
                Back
              </Button>
              <Button 
                onClick={() => setStep("activate")} 
                className="flex-1"
                data-testid="button-next-activate"
              >
                Review & Activate
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "activate" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Activate Review Automation
            </CardTitle>
            <CardDescription>
              Review your settings and start automating.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Connected Platforms</p>
                <div className="flex flex-wrap gap-2">
                  {connectedPlatforms.map(p => (
                    <Badge key={p.id} variant="secondary" className="flex items-center gap-1">
                      {p.icon}
                      {p.name}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Total Reviews</p>
                <p className="text-2xl font-bold">
                  {connectedPlatforms.reduce((acc, p) => acc + (p.reviewCount || 0), 0)}
                </p>
              </div>
            </div>

            <div className="p-4 border rounded-lg space-y-3">
              <h4 className="font-medium">Configuration Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Auto-respond</span>
                  <span>{autoRespond ? "Enabled" : "Disabled"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Negative review alerts</span>
                  <span>{escalateNegative ? "Enabled" : "Disabled"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Response delay</span>
                  <span>{responseDelay} hour(s)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Templates configured</span>
                  <span>{templates.length} templates</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("settings")} data-testid="button-back-settings">
                Back
              </Button>
              <Button 
                onClick={handleActivate} 
                className="flex-1"
                disabled={isActivating}
                data-testid="button-activate"
              >
                {isActivating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Activating...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Activate Automation
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
