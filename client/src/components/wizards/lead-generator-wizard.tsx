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
  Target,
  Mail,
  MessageSquare,
  Zap,
  Users,
  BarChart3,
  ArrowRight,
  Plus,
  Trash2
} from "lucide-react";

type WizardStep = "funnel" | "capture" | "sequence" | "deploy";

type FunnelStep = {
  id: string;
  name: string;
  type: "landing" | "form" | "thank-you" | "email";
};

type EmailSequence = {
  id: string;
  day: number;
  subject: string;
  preview: string;
};

export function LeadGeneratorWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("funnel");
  const [funnelName, setFunnelName] = useState("");
  const [funnelSteps, setFunnelSteps] = useState<FunnelStep[]>([
    { id: "1", name: "Landing Page", type: "landing" },
    { id: "2", name: "Lead Capture Form", type: "form" },
    { id: "3", name: "Thank You Page", type: "thank-you" },
  ]);
  const [formFields, setFormFields] = useState(["name", "email", "phone"]);
  const [leadMagnet, setLeadMagnet] = useState("");
  const [emailSequence, setEmailSequence] = useState<EmailSequence[]>([
    { id: "1", day: 0, subject: "Welcome! Here's your free resource", preview: "Thank you for signing up..." },
    { id: "2", day: 2, subject: "Quick tip to get started", preview: "I wanted to share a quick tip..." },
    { id: "3", day: 5, subject: "Are you ready to take the next step?", preview: "Many of our customers found..." },
  ]);
  const [enableSMS, setEnableSMS] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);

  const addFunnelStep = () => {
    const newStep: FunnelStep = {
      id: Date.now().toString(),
      name: `Step ${funnelSteps.length + 1}`,
      type: "email",
    };
    setFunnelSteps([...funnelSteps, newStep]);
  };

  const removeFunnelStep = (id: string) => {
    setFunnelSteps(funnelSteps.filter(s => s.id !== id));
  };

  const addEmailToSequence = () => {
    const lastDay = emailSequence.length > 0 ? Math.max(...emailSequence.map(e => e.day)) : 0;
    const newEmail: EmailSequence = {
      id: Date.now().toString(),
      day: lastDay + 3,
      subject: "Follow up",
      preview: "Just checking in...",
    };
    setEmailSequence([...emailSequence, newEmail]);
  };

  const removeEmailFromSequence = (id: string) => {
    setEmailSequence(emailSequence.filter(e => e.id !== id));
  };

  const handleDeploy = async () => {
    setIsDeploying(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsDeploying(false);
    
    toast({
      title: "Funnel Deployed!",
      description: `Your lead generation funnel "${funnelName}" is now live.`,
    });
  };

  const steps = [
    { id: "funnel", label: "Funnel", icon: Target },
    { id: "capture", label: "Capture", icon: Users },
    { id: "sequence", label: "Sequence", icon: Mail },
    { id: "deploy", label: "Deploy", icon: Zap },
  ];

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
                  : "bg-muted hover-elevate cursor-pointer"
              }`}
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

      {step === "funnel" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Design Your Funnel
            </CardTitle>
            <CardDescription>
              Create a lead capture funnel with multiple stages.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="funnel-name">Funnel Name</Label>
              <Input
                id="funnel-name"
                placeholder="e.g., Product Launch Funnel, Free Consultation..."
                value={funnelName}
                onChange={(e) => setFunnelName(e.target.value)}
                data-testid="input-funnel-name"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Funnel Steps</Label>
                <Button variant="outline" size="sm" onClick={addFunnelStep} data-testid="button-add-step">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Step
                </Button>
              </div>
              
              <div className="space-y-2">
                {funnelSteps.map((fStep, index) => (
                  <div 
                    key={fStep.id}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-medium text-sm">
                      {index + 1}
                    </div>
                    <Input
                      value={fStep.name}
                      onChange={(e) => {
                        setFunnelSteps(funnelSteps.map(s => 
                          s.id === fStep.id ? { ...s, name: e.target.value } : s
                        ));
                      }}
                      className="flex-1"
                    />
                    <Badge variant="secondary" className="capitalize">{fStep.type}</Badge>
                    {funnelSteps.length > 1 && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => removeFunnelStep(fStep.id)}
                        data-testid={`button-remove-step-${fStep.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                    {index < funnelSteps.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t">
              <Button 
                onClick={() => setStep("capture")} 
                className="w-full"
                disabled={!funnelName.trim()}
                data-testid="button-next-capture"
              >
                Continue to Lead Capture
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "capture" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Configure Lead Capture
            </CardTitle>
            <CardDescription>
              Set up your lead capture form and lead magnet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label>Form Fields</Label>
              <div className="flex flex-wrap gap-2">
                {["name", "email", "phone", "company", "website", "message"].map(field => (
                  <button
                    key={field}
                    onClick={() => {
                      setFormFields(prev => 
                        prev.includes(field) 
                          ? prev.filter(f => f !== field)
                          : [...prev, field]
                      );
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-sm capitalize transition-colors ${
                      formFields.includes(field)
                        ? "border-primary bg-primary/10"
                        : "hover-elevate"
                    }`}
                    data-testid={`field-${field}`}
                  >
                    {formFields.includes(field) && (
                      <Check className="h-3 w-3 inline mr-1" />
                    )}
                    {field}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lead-magnet">Lead Magnet / Offer</Label>
              <Textarea
                id="lead-magnet"
                placeholder="What will you offer in exchange for contact info? e.g., Free ebook, Discount code, Free consultation..."
                value={leadMagnet}
                onChange={(e) => setLeadMagnet(e.target.value)}
                rows={3}
                data-testid="input-lead-magnet"
              />
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-3">Form Preview</h4>
              <div className="space-y-3 max-w-sm">
                {formFields.map(field => (
                  <div key={field} className="space-y-1">
                    <Label className="text-xs capitalize">{field}</Label>
                    <Input placeholder={`Enter your ${field}...`} disabled />
                  </div>
                ))}
                <Button className="w-full" disabled>Submit</Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("funnel")} data-testid="button-back-funnel">
                Back
              </Button>
              <Button 
                onClick={() => setStep("sequence")} 
                className="flex-1"
                disabled={formFields.length === 0}
                data-testid="button-next-sequence"
              >
                Continue to Email Sequence
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "capture" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Configure Lead Capture
            </CardTitle>
            <CardDescription>
              Set up your lead capture form and lead magnet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label>Form Fields</Label>
              <div className="flex flex-wrap gap-2">
                {["name", "email", "phone", "company", "website", "message"].map(field => (
                  <button
                    key={field}
                    onClick={() => {
                      setFormFields(prev => 
                        prev.includes(field) 
                          ? prev.filter(f => f !== field)
                          : [...prev, field]
                      );
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-sm capitalize transition-colors ${
                      formFields.includes(field)
                        ? "border-primary bg-primary/10"
                        : "hover-elevate"
                    }`}
                    data-testid={`field-${field}`}
                  >
                    {formFields.includes(field) && (
                      <Check className="h-3 w-3 inline mr-1" />
                    )}
                    {field}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lead-magnet">Lead Magnet / Offer</Label>
              <Textarea
                id="lead-magnet"
                placeholder="What will you offer in exchange for contact info? e.g., Free ebook, Discount code, Free consultation..."
                value={leadMagnet}
                onChange={(e) => setLeadMagnet(e.target.value)}
                rows={3}
                data-testid="input-lead-magnet"
              />
            </div>

            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-3">Form Preview</h4>
              <div className="space-y-3 max-w-sm">
                {formFields.map(field => (
                  <div key={field} className="space-y-1">
                    <Label className="text-xs capitalize">{field}</Label>
                    <Input placeholder={`Enter your ${field}...`} disabled />
                  </div>
                ))}
                <Button className="w-full" disabled>Submit</Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("funnel")}>
                Back
              </Button>
              <Button 
                onClick={() => setStep("sequence")} 
                className="flex-1"
                disabled={formFields.length === 0}
                data-testid="button-next-sequence"
              >
                Continue to Email Sequence
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "sequence" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Email Nurture Sequence
            </CardTitle>
            <CardDescription>
              Set up automated email and SMS follow-ups.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-3">
                <MessageSquare className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Enable SMS Notifications</p>
                  <p className="text-sm text-muted-foreground">Send SMS alongside emails</p>
                </div>
              </div>
              <Switch
                checked={enableSMS}
                onCheckedChange={setEnableSMS}
                data-testid="switch-sms"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Email Sequence</Label>
                <Button variant="outline" size="sm" onClick={addEmailToSequence} data-testid="button-add-email">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Email
                </Button>
              </div>
              
              <div className="space-y-3">
                {emailSequence.map((email, index) => (
                  <div 
                    key={email.id}
                    className="p-4 border rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">Day {email.day}</Badge>
                      {emailSequence.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeEmailFromSequence(email.id)}
                          data-testid={`button-remove-email-${email.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    <Input
                      value={email.subject}
                      onChange={(e) => {
                        setEmailSequence(emailSequence.map(es => 
                          es.id === email.id ? { ...es, subject: e.target.value } : es
                        ));
                      }}
                      placeholder="Subject line"
                    />
                    <Input
                      value={email.preview}
                      onChange={(e) => {
                        setEmailSequence(emailSequence.map(es => 
                          es.id === email.id ? { ...es, preview: e.target.value } : es
                        ));
                      }}
                      placeholder="Preview text"
                      className="text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("capture")} data-testid="button-back-capture">
                Back
              </Button>
              <Button 
                onClick={() => setStep("deploy")} 
                className="flex-1"
                data-testid="button-next-deploy"
              >
                Review & Deploy
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "deploy" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Deploy Your Funnel
            </CardTitle>
            <CardDescription>
              Review your funnel settings and go live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Funnel</span>
                </div>
                <p className="font-semibold">{funnelName || "Unnamed Funnel"}</p>
                <p className="text-sm text-muted-foreground">{funnelSteps.length} steps</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Lead Capture</span>
                </div>
                <p className="font-semibold">{formFields.length} fields</p>
                <p className="text-sm text-muted-foreground capitalize">{formFields.join(", ")}</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Email Sequence</span>
                </div>
                <p className="font-semibold">{emailSequence.length} emails</p>
                <p className="text-sm text-muted-foreground">
                  Over {Math.max(...emailSequence.map(e => e.day), 0)} days
                </p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">SMS</span>
                </div>
                <p className="font-semibold">{enableSMS ? "Enabled" : "Disabled"}</p>
                <p className="text-sm text-muted-foreground">
                  {enableSMS ? "Will send alongside emails" : "Email only"}
                </p>
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-3 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Expected Performance
              </h4>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-primary">~15%</p>
                  <p className="text-xs text-muted-foreground">Conversion Rate</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">~40%</p>
                  <p className="text-xs text-muted-foreground">Email Open Rate</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">~8%</p>
                  <p className="text-xs text-muted-foreground">Click Rate</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("sequence")} data-testid="button-back-sequence">
                Back
              </Button>
              <Button 
                onClick={handleDeploy} 
                className="flex-1"
                disabled={isDeploying}
                data-testid="button-deploy"
              >
                {isDeploying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Deploying...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Deploy Funnel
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
