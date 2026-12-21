import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MessageCircle, X, Mic, Send, Volume2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface Message {
  id: string;
  text: string;
  isBot: boolean;
  timestamp: Date;
}

export function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Namaste! I'm KumbhBot, your AI companion for Kumbh Rakshak. How can I help you today?",
      isBot: true,
      timestamp: new Date(),
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const languages = [
    { code: "en", name: "English" },
    { code: "hi", name: "हिंदी" },
    { code: "bn", name: "বাংলা" },
    { code: "ta", name: "தமிழ்" },
    { code: "te", name: "తెలుగు" },
    { code: "ml", name: "മലയാളം" },
    { code: "kn", name: "ಕನ್ನಡ" },
    { code: "gu", name: "ગુજરાતી" },
    { code: "mr", name: "मराठी" },
    { code: "or", name: "ଓଡ଼ିଆ" },
    { code: "pa", name: "ਪੰਜਾਬੀ" },
    { code: "ur", name: "اردو" }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (overrideText?: string) => {
    const textToSend = (overrideText ?? inputMessage).trim();
    if (!textToSend) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: textToSend,
      isBot: false,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    if (!overrideText) {
      setInputMessage("");
    }
    setIsLoading(true);

    const historyPayload = messages
      .filter((m) => m.id !== "1")
      .slice(-8)
      .map((m) => ({ text: m.text, isBot: m.isBot }));

    let replyText = "";

    try {
      const response = await fetch("/api/chat/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          message: textToSend,
          userId: user?.uid || "anonymous",
          language: selectedLanguage,
          history: historyPayload,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.response) {
        replyText = data.response;
      } else {
        replyText = data.error || "Unable to get an AI response right now. Please try again.";
      }
    } catch {
      replyText = "Unable to connect to KumbhBot AI right now. Please check your connection and try again.";
    } finally {
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: replyText,
        isBot: true,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsLoading(false);
    }
  };

  const startVoiceRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice recognition is not supported in your browser.");
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    
    const speechLangMap: Record<string, string> = {
      hi: "hi-IN",
      mr: "mr-IN",
      gu: "gu-IN",
      bn: "bn-IN",
      ta: "ta-IN",
      te: "te-IN",
      kn: "kn-IN",
      ml: "ml-IN",
      pa: "pa-IN",
      or: "or-IN",
      ur: "ur-IN",
      en: "en-IN",
    };
    recognition.lang = speechLangMap[selectedLanguage] || "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage(transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const speakMessage = (text: string) => {
    const cleanText = text.replace(/\*\*/g, "").replace(/[*#`]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = selectedLanguage === "mr" ? "mr-IN" : selectedLanguage === "hi" ? "hi-IN" : "en-IN";
    speechSynthesis.speak(utterance);
  };

  const renderFormattedMessage = (text: string) => {
    const lines = text.split(/\r?\n/);
    return (
      <div className="text-sm leading-relaxed space-y-1">
        {lines.map((rawLine, lineIdx) => {
          const line = rawLine.replace(/^\s*[-*]\s+/, "• ");
          if (!line.trim()) {
            return <div key={lineIdx} className="h-1" />;
          }
          const parts = line.split(/(\*\*[^*]+\*\*)/g);
          return (
            <p key={lineIdx} className="m-0 break-words">
              {parts.map((part, partIdx) =>
                part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
                  <strong key={partIdx} className="font-semibold">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  <span key={partIdx}>{part}</span>
                ),
              )}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Floating Bot Button */}
      <div className="floating-bot">
        <Button
          onClick={() => setIsOpen(!isOpen)}
          className="w-14 h-14 rounded-full shadow-lg bg-primary hover:bg-secondary"
          data-testid="chatbot-toggle"
        >
          {isOpen ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        </Button>

        {/* Chat Popup */}
        {isOpen && (
          <Card className="absolute bottom-16 right-0 w-80 sm:w-96 bg-white text-gray-900 border border-gray-200 shadow-2xl z-[60]" data-testid="chatbot-popup">
            <CardHeader className="bg-orange-600 text-white rounded-t-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <MessageCircle className="h-5 w-5" />
                  <span className="font-semibold">KumbhBot AI</span>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                </div>
                <div className="flex items-center space-x-2">
                  <div className="chatbot-language-select">
                    <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                      <SelectTrigger className="w-24 h-8 bg-white text-orange-600 border-0 text-xs font-medium">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white text-gray-900 border border-gray-200 shadow-lg min-w-[120px]">
                        {languages.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code} className="hover:bg-orange-50 cursor-pointer px-3 py-2 text-gray-900">
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    className="text-white hover:bg-white/20 p-1"
                    data-testid="chatbot-close"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 bg-white text-gray-900">
              {/* Messages */}
              <div className="h-80 sm:h-96 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isBot ? "justify-start" : "justify-end"}`}
                  >
                    <div
                      className={`max-w-[85%] p-3 rounded-xl shadow-sm ${
                        message.isBot
                          ? "bg-white text-gray-900 border border-gray-200"
                          : "bg-orange-600 text-white ml-8"
                      }`}
                    >
                      {message.isBot ? renderFormattedMessage(message.text) : (
                        <div className="text-sm whitespace-pre-line">{message.text}</div>
                      )}
                      <div className="text-[11px] opacity-70 mt-1">
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                      {message.isBot && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => speakMessage(message.text)}
                          className="mt-1 p-1 h-6 text-gray-600 hover:text-orange-600 hover:bg-orange-50"
                          data-testid={`speak-message-${message.id}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-200 p-3 rounded-xl">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-orange-600 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-orange-600 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                        <div className="w-2 h-2 bg-orange-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-3 border-t border-gray-200 bg-white rounded-b-lg">
                <div className="flex space-x-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask KumbhBot anything..."
                    onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                    className="flex-1 bg-white text-gray-900 border-gray-300"
                    data-testid="chatbot-input"
                  />
                  <Button
                    onClick={startVoiceRecognition}
                    variant="outline"
                    size="sm"
                    disabled={isListening}
                    className={isListening ? "bg-red-600 text-white border-red-600" : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"}
                    data-testid="voice-input-button"
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                  <Button
                    onClick={() => sendMessage()}
                    disabled={!inputMessage.trim() || isLoading}
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-700 text-white"
                    data-testid="send-message-button"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
