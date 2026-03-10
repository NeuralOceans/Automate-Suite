import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { 
  Check, 
  Loader2, 
  FileText,
  Image,
  Video,
  Sparkles,
  Wand2,
  Download,
  Copy,
  RefreshCw
} from "lucide-react";

type ContentType = "post" | "carousel" | "video" | "article";

type WizardStep = "type" | "input" | "generate" | "result";

type GeneratedContent = {
  title: string;
  body: string;
  hashtags: string[];
  suggestions: string[];
};

export function ContentCreationWizard() {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>("type");
  const [contentType, setContentType] = useState<ContentType | null>(null);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [audience, setAudience] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);

  const contentTypes = [
    { id: "post", name: "Social Post", description: "Short-form content for social media", icon: FileText },
    { id: "carousel", name: "Carousel", description: "Multi-slide visual content", icon: Image },
    { id: "video", name: "Video Script", description: "Script for Reels/TikTok", icon: Video },
    { id: "article", name: "Blog Article", description: "Long-form written content", icon: FileText },
  ];

  const tones = [
    { id: "professional", name: "Professional" },
    { id: "casual", name: "Casual" },
    { id: "humorous", name: "Humorous" },
    { id: "inspirational", name: "Inspirational" },
    { id: "educational", name: "Educational" },
  ];

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const mockContent: Record<ContentType, GeneratedContent> = {
      post: {
        title: `Engaging ${topic} Post`,
        body: `Transform your ${topic} strategy today!\n\nHere are 3 key insights that will change how you think about ${topic}:\n\n1. Focus on value over volume\n2. Engage authentically with your audience\n3. Measure what matters\n\nThe businesses that thrive are the ones that adapt. Are you ready to level up?`,
        hashtags: ["#business", "#growth", "#strategy", `#${topic.replace(/\s/g, "").toLowerCase()}`],
        suggestions: [
          "Add a compelling image or graphic",
          "Post between 9-11 AM for best engagement",
          "Reply to comments within the first hour"
        ],
      },
      carousel: {
        title: `${topic} - A Visual Guide`,
        body: `SLIDE 1: Hook - "Did you know ${topic} can increase your ROI by 300%?"\n\nSLIDE 2: The Problem - "Most businesses struggle with..."\n\nSLIDE 3: The Solution - "Here's what works..."\n\nSLIDE 4: Key Stats - "Companies using this see..."\n\nSLIDE 5: CTA - "Ready to transform your business?"`,
        hashtags: ["#carouselpost", "#businesstips", `#${topic.replace(/\s/g, "").toLowerCase()}`],
        suggestions: [
          "Use consistent brand colors across slides",
          "Keep text minimal - max 30 words per slide",
          "End with a clear call-to-action"
        ],
      },
      video: {
        title: `${topic} Video Script`,
        body: `[HOOK - 0:00-0:03]\n"Stop scrolling! This ${topic} hack changed everything for me..."\n\n[INTRO - 0:03-0:10]\n"Hey everyone! Today I'm sharing the exact strategy that helped me [result]..."\n\n[MAIN CONTENT - 0:10-0:45]\n"Step 1: [Action]\nStep 2: [Action]\nStep 3: [Action]"\n\n[CTA - 0:45-0:60]\n"Follow for more tips! And comment your biggest ${topic} challenge below."`,
        hashtags: ["#reels", "#tiktok", "#businesstips", `#${topic.replace(/\s/g, "").toLowerCase()}`],
        suggestions: [
          "Keep it under 60 seconds for maximum reach",
          "Use captions - 80% watch without sound",
          "Start with movement to grab attention"
        ],
      },
      article: {
        title: `The Ultimate Guide to ${topic}`,
        body: `# The Ultimate Guide to ${topic}\n\n## Introduction\nIn today's fast-paced business environment, understanding ${topic} is more crucial than ever. This comprehensive guide will walk you through everything you need to know.\n\n## Why ${topic} Matters\n${topic} has become a cornerstone of modern business strategy. Companies that master this see significant improvements in...\n\n## Key Strategies\n1. **Start with research** - Understand your market\n2. **Build a framework** - Create repeatable processes\n3. **Measure and iterate** - Data-driven decisions\n\n## Conclusion\nMastering ${topic} takes time, but the results are worth it. Start implementing these strategies today and watch your business transform.`,
        hashtags: ["#business", "#guide", "#strategy"],
        suggestions: [
          "Add relevant images every 300 words",
          "Include internal links to related content",
          "Optimize for SEO with target keywords"
        ],
      },
    };

    setGeneratedContent(contentType ? mockContent[contentType] : null);
    setIsGenerating(false);
    setStep("result");
  };

  const handleCopy = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent.body);
      toast({
        title: "Copied!",
        description: "Content copied to clipboard",
      });
    }
  };

  const handleRegenerate = () => {
    setStep("input");
    setGeneratedContent(null);
  };

  const steps = [
    { id: "type", label: "Type", icon: FileText },
    { id: "input", label: "Details", icon: Wand2 },
    { id: "generate", label: "Generate", icon: Sparkles },
    { id: "result", label: "Result", icon: Check },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center">
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                step === s.id 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <s.icon className="h-4 w-4" />
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-border mx-2" />
            )}
          </div>
        ))}
      </div>

      {step === "type" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Choose Content Type
            </CardTitle>
            <CardDescription>
              Select the type of content you want to create.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {contentTypes.map(type => (
                <button
                  key={type.id}
                  onClick={() => setContentType(type.id as ContentType)}
                  className={`p-4 border rounded-lg text-left transition-colors ${
                    contentType === type.id
                      ? "border-primary bg-primary/10"
                      : "hover-elevate"
                  }`}
                  data-testid={`content-type-${type.id}`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-muted rounded-lg">
                      <type.icon className="h-5 w-5" />
                    </div>
                    {contentType === type.id && (
                      <Check className="h-4 w-4 text-primary ml-auto" />
                    )}
                  </div>
                  <h4 className="font-medium">{type.name}</h4>
                  <p className="text-sm text-muted-foreground">{type.description}</p>
                </button>
              ))}
            </div>

            {contentType && (
              <div className="pt-4 border-t">
                <Button 
                  onClick={() => setStep("input")} 
                  className="w-full"
                  data-testid="button-next-details"
                >
                  Continue
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step === "input" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" />
              Content Details
            </CardTitle>
            <CardDescription>
              Provide details to generate your content.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="topic">Topic or Subject</Label>
              <Input
                id="topic"
                placeholder="e.g., Digital Marketing, Product Launch, Industry Trends..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                data-testid="input-topic"
              />
            </div>

            <div className="space-y-2">
              <Label>Tone of Voice</Label>
              <div className="flex flex-wrap gap-2">
                {tones.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTone(t.id)}
                    className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${
                      tone === t.id
                        ? "border-primary bg-primary/10"
                        : "hover-elevate"
                    }`}
                    data-testid={`tone-${t.id}`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="audience">Target Audience (Optional)</Label>
              <Textarea
                id="audience"
                placeholder="Describe your target audience..."
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                rows={3}
                data-testid="input-audience"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep("type")} data-testid="button-back-type">
                Back
              </Button>
              <Button 
                onClick={() => {
                  setStep("generate");
                  handleGenerate();
                }} 
                className="flex-1"
                disabled={!topic.trim()}
                data-testid="button-generate"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Content
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "generate" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary animate-pulse" />
              Generating Your Content
            </CardTitle>
          </CardHeader>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-lg font-medium">Creating your {contentType}...</p>
              <p className="text-sm text-muted-foreground mt-2">
                Our AI is crafting the perfect content for you
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "result" && generatedContent && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Check className="h-5 w-5 text-accent" />
                  {generatedContent.title}
                </CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy} data-testid="button-copy">
                    <Copy className="h-4 w-4 mr-1" />
                    Copy
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleRegenerate} data-testid="button-regenerate">
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Regenerate
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <pre className="whitespace-pre-wrap text-sm font-sans">
                  {generatedContent.body}
                </pre>
              </div>

              <div className="flex flex-wrap gap-2">
                {generatedContent.hashtags.map((tag, i) => (
                  <Badge key={i} variant="secondary">{tag}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">AI Suggestions</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {generatedContent.suggestions.map((suggestion, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    {suggestion}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep("type")} className="flex-1" data-testid="button-create-new">
              Create New Content
            </Button>
            <Button className="flex-1" data-testid="button-download">
              <Download className="h-4 w-4 mr-2" />
              Export Content
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
