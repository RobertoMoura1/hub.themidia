import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BarChart3, Loader2, Lock, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export default function Login() {
  const navigate = useNavigate();
  const { user, signIn } = useAuth();
  
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ 
    email?: string; 
    password?: string; 
  }>({});

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    
    const newErrors: typeof errors = {};
    if (!loginData.email) {
      newErrors.email = "Email é obrigatório";
    } else if (!validateEmail(loginData.email)) {
      newErrors.email = "Email inválido";
    }
    if (!loginData.password) {
      newErrors.password = "Senha é obrigatória";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    
    const { error } = await signIn(loginData.email, loginData.password);
    
    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        setErrors({ email: "Email ou senha incorretos" });
      } else {
        toast.error("Erro ao fazer login: " + error.message);
      }
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-card p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-primary opacity-5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-primary opacity-5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-md animate-fade-in">
        <Card className="bg-card/80 backdrop-blur-sm border-card-border shadow-large">
          <CardHeader className="text-center space-y-6 pb-8">
            {/* Logo */}
            <div className="mx-auto w-20 h-20 bg-gradient-hero rounded-2xl flex items-center justify-center shadow-button animate-scale-in">
              <BarChart3 className="w-10 h-10 text-white" />
            </div>
            
            {/* Branding */}
            <div className="space-y-2 animate-slide-up">
               <CardTitle className="text-3xl font-bold bg-gradient-hero bg-clip-text text-transparent">
                 The Mídia Hub
               </CardTitle>
              <CardDescription className="text-muted-foreground text-base">
                Acesse sua conta
              </CardDescription>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="text-sm font-medium text-foreground">
                  Email
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="Digite seu email"
                  value={loginData.email}
                  onChange={(e) => {
                    setLoginData(prev => ({ ...prev, email: e.target.value }));
                    setErrors(prev => ({ ...prev, email: undefined }));
                  }}
                  className={`h-12 bg-card/50 border-input text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:shadow-glow ${
                    errors.email ? 'border-red-500 focus:border-red-500' : ''
                  }`}
                  required
                />
                {errors.email && (
                  <div className="flex items-center gap-1 text-red-500 text-sm animate-fade-in">
                    <AlertCircle className="w-3 h-3" />
                    {errors.email}
                  </div>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-sm font-medium text-foreground">
                  Senha
                </Label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="Digite sua senha"
                  value={loginData.password}
                  onChange={(e) => {
                    setLoginData(prev => ({ ...prev, password: e.target.value }));
                    setErrors(prev => ({ ...prev, password: undefined }));
                  }}
                  className={`h-12 bg-card/50 border-input text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:shadow-glow ${
                    errors.password ? 'border-red-500 focus:border-red-500' : ''
                  }`}
                  required
                />
                {errors.password && (
                  <div className="flex items-center gap-1 text-red-500 text-sm animate-fade-in">
                    <AlertCircle className="w-3 h-3" />
                    {errors.password}
                  </div>
                )}
              </div>
              
              <div className="flex justify-end">
                <Link 
                  to="#" 
                  className="text-sm text-muted-foreground hover:text-primary transition-colors duration-200"
                >
                  Esqueci minha senha
                </Link>
              </div>
              
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-hero hover:bg-gradient-button-hover text-white font-medium transition-all duration-300 transform hover:scale-[1.02] hover:shadow-button active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4 mr-2" />
                )}
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
            </form>
            
            {/* Footer Message */}
            <div className="text-center pt-4 border-t border-border/50">
              <p className="text-sm text-muted-foreground">
                Bem-vindo ao <span className="font-medium bg-gradient-hero bg-clip-text text-transparent">The Mídia Hub</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}