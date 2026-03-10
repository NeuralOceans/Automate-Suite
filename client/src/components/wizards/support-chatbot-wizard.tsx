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
  Bot,
  MessageCircle,
  Settings2,
  Rocket,
  Plus,
  Trash2,
  HelpCircle,
  Globe,
  Send
} from "lucide-react";
import { SiFacebook, SiInstagram } from "react-icons/si";

type WizardStep = "faqs" | "personality" | "channels" | "deploy";

type FAQ = {
  id: string;
  question: string;
  answer: string;
};

type Channel = {
  id: string;
  name: string;
  icon: React.ReactNode;
  enabled: boolean;
};

export function SupportChatbotWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("faqs");
  const [botName, setBotName] = useState("Support Bot");
  const [faqs, setFaqs] = useState<FAQ[]>([
    { id: "1", question: "What are your business hours?", answer: "We're available Monday-Friday, 9 AM to 6 PM EST." },
    { id: "2", question: "How can I track my order?", answer: "You can track your order using the tracking link in your confirmation email." },
    { id: "3", question: "What's your return policy?", answer: "We offer 30-day returns on all products. Items must be in original condition." },
  ]);
  const [welcomeMessage, setWelcomeMessage] = useState("Hi there! How can I help you today?");
  const [personality, setPersonality] = useState("friendly");
  const [escalateToHuman, setEscalateToHuman] = useState(true);
  const [channels, setChannels] = useState<Channel[]>([
    { id: "website", name: "Website Widget", icon: <Globe className="h-5 w-5" />, enabled: true },
    { id: "facebook", name: "Facebook Messenger", icon: <SiFacebook className="h-5 w-5" />, enabled: false },
    { id: "instagram", name: "Instagram DM", icon: <SiInstagram className="h-5 w-5" />, enabled: false },
  ]);
  const [isDeploying, setIsDeploying] = useState(false);
  const [testMessage, setTestMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{role: "user" | "bot", message: string}[]>([]);

  const addFAQ = () => {
    setFaqs([...faqs, { id: Date.now().toString(), question: "", answer: "" }]);
  };

  const removeFAQ = (id: string) => {
    setFaqs(faqs.filter(f => f.id !== id));
  };

  const updateFAQ = (id: string, field: "question" | "answer", value: string) => {
    setFaqs(faqs.map(f => f.id === id ? { ...f, [field]: value } : f));
  };

  const toggleChannel = (id: string) => {
    setChannels(channels.map(c => c.id === id ? { ...c, enabled: !c.enabled } : c));
  };

  const personalities = [
    { id: "friendly", name: "Friendly", description: "Warm and approachable" },
    { id: "professional", name: "Professional", description: "Formal and business-like" },
    { id: "casual", name: "Casual", description: "Relaxed and conversational" },
    { id: "helpful", name: "Helpful", description: "Solution-focused and proactive" },
  ];

  const handleTestMessage = () => {
    if (!testMessage.trim()) return;
    
    const userMsg = testMessage;
    setTestMessage("");
    setChatHistory(prev => [...prev, { role: "user", message: userMsg }]);
    
    setTimeout(() => {
      let response = "I'm sorry, I don't have information about that. Would you like me to connect you with a human agent?";
      
      const lowerMsg = userMsg.toLowerCase();
      for (const faq of faqs) {
        if (faq.question.toLowerCase().includes(lowerMsg) || 
            lowerMsg.includes(faq.question.toLowerCase().split(" ").slice(0, 3).join(" "))) {
          response = faq.answer;
          break;
        }
      }
      
      if (lowerMsg.includes("hours") || lowerMsg.includes("open")) {
        response = faqs.find(f => f.question.toLowerCase().includes("hours"))?.answer || response;
      } else if (lowerMsg.includes("track") || lowerMsg.includes("order")) {
        response = faqs.find(f => f.question.toLowerCase().includes("track"))?.answer || response;
      } else if (lowerMsg.includes("return") || lowerMsg.includes("refund")) {
        response = faqs.find(f => f.question.toLowerCase().includes("return"))?.answer || response;
      }
      
      setChatHistory(prev => [...prev, { role: "bot", message: response }]);
    }, 1000);
  };

  const handleDeploy = async () => {
    setIsDeploying(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsDeploying(false);
    
    toast({
      title: "Chatbot Deployed!",
      description: `${botName} is now live on ${channels.filter(c => c.enabled).length} channel(s).`,
    });
  };

  const steps = [
    { id: "faqs", label: "FAQs", icon: HelpCircle },
    { id: "personality", label: "Personality", icon: Bot },
    { id: "channels", label: "Channels", icon: MessageCircle },
    { id: "deploy", label: "Deploy", icon: Rocket },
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

      {step === "faqs" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              Train Your Chatbot
            </CardTitle>
            <CardDescription>
              Add frequently asked questions and answers to train your chatbot.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="bot-name">Chatbot Name</Label>
              <Input
                id="bot-name"
                value={botName}
                onChange={(e) => setBotName(e.target.value)}
                placeholder="e.g., Support Bot, Alex, Helper..."
                data-testid="input-bot-name"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>FAQs ({faqs.length})</Label>
                <Button variant="outline" size="sm" onClick={addFAQ} data-testid="button-add-faq">
                  <Plus className="h-4 w-4 mr-1" />
                  Add FAQ
                </Button>
              </div>
              
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div key={faq.id} className="p-4 border rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">FAQ {index + 1}</Badge>
                      {faqs.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => removeFAQ(faq.id)}
                          data-testid={`button-remove-faq-${faq.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    <Input
                      value={faq.question}
                      onChange={(e) => updateFAQ(faq.id, "question", e.target.value)}
                      placeholder="Question..."
                    />
                    <Textarea
                      value={faq.answer}
                      onChange={(e) => updateFAQ(faq.id, "answer", e.target.value)}
                      placeholder="Answer..."
                      rows={2}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t">
              <Button 
                onClick={() => setStep("personality")} 
                className="w-full"
                disabled={faqs.length === 0 || faqs.some(f => !f.question || !f.answer)}
                data-testid="button-next-personality"
              >
                Continue to Personality
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "personality" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              Chatbot Personality
            </CardTitle>
            <CardDescription>
              Configure how your chatbot communicates with users.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="welcome-message">Welcome Message</Label>
              <Textarea
                id="welcome-message"
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                placeholder="The first message users see..."
                rows={2}
                data-testid="input-welcome"
              />
            </div>

            <div className="space-y-4">
              <Label>Personality Style</Label>
              <div className="grid md:grid-cols-2 gap-3">
                {personalities.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setPersonality(p.id)}
                    className={`p-4 border rounded-lg text-left transition-colors ${
                      personality === p.id
                        ? "border-primary bg-primary/10"
                        : "hover-elevate"
                    }`}
                    data-testid={`personality-${p.id}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium">{p.name}</span>
                      {personality === p.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{p.description}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <p className="font-medium">Escalate to Human Agent</p>
                <p className="text-sm text-muted-foreground">
                  Allow users to request human support
                </p>
              </div>
              <Switch
                checked={escalateToHuman}
                onCheckedChange={setEscalateToHuman}
                data-testid="switch-escalate"
              />
            </div>

            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-3 flex items-center gap-2">
                <Bot className="h-4 w-4" />
                Test Your Chatbot
              </h4>
              <div className="bg-muted rounded-lg p-3 mb-3 h-48 overflow-y-auto space-y-2">
                <div className="bg-primary/10 rounded-lg p-2 max-w-[80%]">
                  <p className="text-sm">{welcomeMessage}</p>
                </div>
                {chatHistory.map((msg, i) => (
                  <div 
                    key={i} 
                    className={`rounded-lg p-2 max-w-[80%] ${
                      msg.role === "user" 
                        ? "bg-primary text-primary-foreground ml-auto" 
                        : "bg-primary/10"
                    }`}
                  >
                    <p className="text-sm">{msg.message}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Type a test message..."
                  onKeyDown={(e) => e.key === "Enter" && handleTestMessage()}
                  data-testid="input-test-message"
                />
                <Button size="icon" onClick={handleTestMessage} data-testid="button-send-test">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("faqs")} data-testid="button-back-faqs">
                Back
              </Button>
              <Button 
                onClick={() => setStep("channels")} 
                className="flex-1"
                data-testid="button-next-channels"
              >
                Continue to Channels
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "channels" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-primary" />
              Deployment Channels
            </CardTitle>
            <CardDescription>
              Choose where to deploy your chatbot.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {channels.map(channel => (
              <div 
                key={channel.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-muted rounded-lg">
                    {channel.icon}
                  </div>
                  <div>
                    <p className="font-medium">{channel.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {channel.enabled ? "Enabled" : "Disabled"}
                    </p>
                  </div>
                </div>
                <Switch
                  checked={channel.enabled}
                  onCheckedChange={() => toggleChannel(channel.id)}
                  data-testid={`switch-channel-${channel.id}`}
                />
              </div>
            ))}

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("personality")} data-testid="button-back-personality">
                Back
              </Button>
              <Button 
                onClick={() => setStep("deploy")} 
                className="flex-1"
                disabled={channels.filter(c => c.enabled).length === 0}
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
              <Rocket className="h-5 w-5 text-primary" />
              Deploy {botName}
            </CardTitle>
            <CardDescription>
              Review your chatbot configuration and go live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Chatbot Name</p>
                <p className="font-semibold">{botName}</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Personality</p>
                <p className="font-semibold capitalize">{personality}</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">FAQs Trained</p>
                <p className="font-semibold">{faqs.length} questions</p>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Channels</p>
                <div className="flex flex-wrap gap-1">
                  {channels.filter(c => c.enabled).map(c => (
                    <Badge key={c.id} variant="secondary">{c.name}</Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-3">Features Enabled</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-accent" />
                  <span>AI-powered responses</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-accent" />
                  <span>{faqs.length} FAQ responses</span>
                </div>
                {escalateToHuman && (
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent" />
                    <span>Human agent escalation</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-accent" />
                  <span>24/7 availability</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("channels")} data-testid="button-back-channels">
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
                    <Rocket className="h-4 w-4 mr-2" />
                    Deploy Chatbot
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
