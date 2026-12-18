import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useSEO } from "@/hooks/useSEO";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Lock, UserPlus, Mail } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MaintenanceOverlay } from "@/components/MaintenanceOverlay";

const CLASS_OPTIONS = [
  {
    label: "Seconde",
    values: Array.from({ length: 8 }, (_, i) => `Seconde ${i + 1}`),
  },
  {
    label: "Première",
    values: Array.from({ length: 6 }, (_, i) => `Première ${i + 1}`),
  },
  {
    label: "Terminale",
    values: Array.from({ length: 6 }, (_, i) => `Terminale ${i + 1}`),
  },
];

const Auth = () => {
  useSEO({ title: "Connexion – Bureau des Lycéens", url: "/auth" });
  const [loginCredentials, setLoginCredentials] = useState({ email: "", password: "" });
  const [signupCredentials, setSignupCredentials] = useState({ 
    email: "", 
    password: "", 
    confirmPassword: "",
    firstName: "",
    lastName: "",
    className: ""
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [magicEmail, setMagicEmail] = useState("");
  const [magicSent, setMagicSent] = useState(false);
  const [magicOtp, setMagicOtp] = useState("");
  const [magicLoading, setMagicLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/profile');
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await signIn(loginCredentials.email, loginCredentials.password);
    if (!error) {
      navigate('/profile');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (signupCredentials.password.length < 12) {
      toast.error("Le mot de passe doit contenir au moins 12 caractères");
      return;
    }

    if (signupCredentials.password !== signupCredentials.confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    if (!acceptedTerms) {
      toast.error("Vous devez accepter les CGU et la Politique de confidentialité pour vous inscrire.");
      return;
    }

    if (!signupCredentials.className) {
      toast.error("Veuillez sélectionner votre classe.");
      return;
    }

    await signUp(
      signupCredentials.email,
      signupCredentials.password,
      signupCredentials.firstName,
      signupCredentials.lastName,
      signupCredentials.className
    );
  };

  const startCountdown = () => {
    setResendCountdown(30);
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setResendCountdown((c) => {
        if (c <= 1) { clearInterval(countdownRef.current!); return 0; }
        return c - 1;
      });
    }, 1000);
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setMagicLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: magicEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });
      if (error) throw error;
      setMagicSent(true);
      startCountdown();
    } catch (error: any) {
      toast.error(error.message === "Signups not allowed for otp"
        ? "Aucun compte trouvé pour cet email."
        : error.message || "Erreur lors de l'envoi.");
    } finally {
      setMagicLoading(false);
    }
  };

  const handleMagicOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMagicLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: magicEmail,
        token: magicOtp,
        type: "email",
      });
      if (error) throw error;
      navigate("/intranet");
    } catch (error: any) {
      toast.error("Code incorrect ou expiré.");
    } finally {
      setMagicLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!loginCredentials.email) {
      toast.error("Veuillez saisir votre email dans le champ ci-dessus.");
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(loginCredentials.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      toast.success("Email de réinitialisation envoyé ! Cliquez le lien depuis ce navigateur (pas un autre appareil). Vérifiez vos spams.");
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de l'envoi de l'email");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1">
        <MaintenanceOverlay>
          <section className="py-16 gradient-institutional text-white">
            <div className="container mx-auto px-4">
              <div className="max-w-3xl mx-auto text-center space-y-4">
                <Shield className="h-20 w-20 mx-auto" />
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Authentification</h1>
                <p className="text-xl">Connectez-vous ou créez un compte pour accéder à l'intranet</p>
              </div>
            </div>
          </section>

          <section className="py-16">
            <div className="container mx-auto px-4">
              <div className="max-w-md mx-auto">
                <Tabs defaultValue="login" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="login">Connexion</TabsTrigger>
                    <TabsTrigger value="signup">Inscription</TabsTrigger>
                    <TabsTrigger value="magic">Lien magique</TabsTrigger>
                  </TabsList>

                  <TabsContent value="login">
                    <Card className="shadow-elegant">
                      <CardContent className="p-8 space-y-6">
                        <div className="text-center space-y-2">
                          <div className="w-16 h-16 rounded-full gradient-institutional mx-auto flex items-center justify-center">
                            <Lock className="h-8 w-8 text-white" />
                          </div>
                          <h2 className="text-2xl font-bold">Connexion</h2>
                          <p className="text-sm text-muted-foreground">
                            Accédez à votre espace sécurisé
                          </p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="login-email">Email</Label>
                            <Input
                              id="login-email"
                              type="email"
                              required
                              autoComplete="username"
                              value={loginCredentials.email}
                              onChange={(e) => setLoginCredentials({ ...loginCredentials, email: e.target.value })}
                              placeholder="votre.email@exemple.com"
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label htmlFor="login-password">Mot de passe</Label>
                              <button
                                type="button"
                                onClick={handleForgotPassword}
                                className="text-xs text-primary hover:underline font-medium"
                              >
                                Mot de passe oublié ?
                              </button>
                            </div>
                            <Input
                              id="login-password"
                              type="password"
                              required
                              autoComplete="current-password"
                              value={loginCredentials.password}
                              onChange={(e) => setLoginCredentials({ ...loginCredentials, password: e.target.value })}
                              placeholder="Votre mot de passe"
                            />
                          </div>

                          <Button type="submit" className="w-full" size="lg">
                            Se connecter
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="signup">
                    <Card className="shadow-elegant">
                      <CardContent className="p-8 space-y-6">
                        <div className="text-center space-y-2">
                          <div className="w-16 h-16 rounded-full gradient-institutional mx-auto flex items-center justify-center">
                            <UserPlus className="h-8 w-8 text-white" />
                          </div>
                          <h2 className="text-2xl font-bold">Inscription</h2>
                          <p className="text-sm text-muted-foreground">
                            Créez votre compte pour accéder à l'intranet
                          </p>
                        </div>

                        <form onSubmit={handleSignup} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="signup-firstname">Prénom</Label>
                            <Input
                              id="signup-firstname"
                              required
                              autoComplete="given-name"
                              value={signupCredentials.firstName}
                              onChange={(e) => setSignupCredentials({ ...signupCredentials, firstName: e.target.value })}
                              placeholder="Votre prénom"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-lastname">Nom de famille</Label>
                            <Input
                              id="signup-lastname"
                              required
                              autoComplete="family-name"
                              value={signupCredentials.lastName}
                              onChange={(e) =>
                                setSignupCredentials({
                                  ...signupCredentials,
                                  // Le nom de famille est toujours affiché/saisi en majuscules
                                  lastName: e.target.value.toUpperCase(),
                                })
                              }
                              placeholder="VOTRE NOM DE FAMILLE"
                              className="uppercase"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-class">Classe</Label>
                            <Select
                              value={signupCredentials.className}
                              onValueChange={(value) => setSignupCredentials({ ...signupCredentials, className: value })}
                            >
                              <SelectTrigger id="signup-class">
                                <SelectValue placeholder="Sélectionnez votre classe" />
                              </SelectTrigger>
                              <SelectContent>
                                {CLASS_OPTIONS.map((group) => (
                                  <SelectGroup key={group.label}>
                                    <SelectLabel>{group.label}</SelectLabel>
                                    {group.values.map((value) => (
                                      <SelectItem key={value} value={value}>
                                        {value}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-email">Email</Label>
                            <Input
                              id="signup-email"
                              type="email"
                              required
                              autoComplete="email"
                              value={signupCredentials.email}
                              onChange={(e) => setSignupCredentials({ ...signupCredentials, email: e.target.value })}
                              placeholder="votre.email@exemple.fr"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-password">Mot de passe</Label>
                            <Input
                              id="signup-password"
                              type="password"
                              required
                              autoComplete="new-password"
                              value={signupCredentials.password}
                              onChange={(e) => setSignupCredentials({ ...signupCredentials, password: e.target.value })}
                              placeholder="Choisissez un mot de passe"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-confirm">Confirmer le mot de passe</Label>
                            <Input
                              id="signup-confirm"
                              type="password"
                              required
                              autoComplete="new-password"
                              value={signupCredentials.confirmPassword}
                              onChange={(e) => setSignupCredentials({ ...signupCredentials, confirmPassword: e.target.value })}
                              placeholder="Confirmez votre mot de passe"
                            />
                          </div>

                          {/* CASE À COCHER CGU / PRIVACY / MENTIONS LÉGALES */}
                          <div className="flex items-start space-x-3 pt-2">
                            <Checkbox
                              id="terms"
                              checked={acceptedTerms}
                              onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                              className="mt-1"
                            />
                            <Label htmlFor="terms" className="text-xs text-muted-foreground leading-normal font-normal cursor-pointer">
                              J'accepte les{" "}
                              <Link to="/legal/cgu" target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-dotted underline-offset-2 font-medium hover:opacity-75 transition-opacity">
                                CGU
                              </Link>
                              , la{" "}
                              <Link to="/legal/confidentialite" target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-dotted underline-offset-2 font-medium hover:opacity-75 transition-opacity">
                                Politique de confidentialité
                              </Link>{" "}
                              et j'ai pris connaissance des{" "}
                              <Link to="/legal/mentions-legales" target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-dotted underline-offset-2 font-medium hover:opacity-75 transition-opacity">
                                Mentions légales
                              </Link>
                              .
                            </Label>
                          </div>

                          <Button type="submit" className="w-full" size="lg">
                            S'inscrire
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="magic">
                    <Card className="shadow-elegant">
                      <CardContent className="p-8 space-y-6">
                        <div className="text-center space-y-2">
                          <div className="w-16 h-16 rounded-full gradient-institutional mx-auto flex items-center justify-center">
                            <Mail className="h-8 w-8 text-white" />
                          </div>
                          <h2 className="text-2xl font-bold">Connexion par lien</h2>
                          <p className="text-sm text-muted-foreground">
                            Recevez un lien ou un code à usage unique par email
                          </p>
                        </div>

                        {!magicSent ? (
                          <form onSubmit={handleMagicLink} className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="magic-email">Email</Label>
                              <Input
                                id="magic-email"
                                type="email"
                                required
                                value={magicEmail}
                                onChange={(e) => setMagicEmail(e.target.value)}
                                placeholder="votre.email@exemple.com"
                              />
                            </div>
                            <Button type="submit" className="w-full" size="lg" disabled={magicLoading}>
                              {magicLoading ? "Envoi…" : "Recevoir un lien"}
                            </Button>
                          </form>
                        ) : (
                          <div className="space-y-4">
                            <div className="rounded-md bg-primary/10 border border-primary/30 p-4 text-sm text-center space-y-1">
                              <p className="font-semibold">Email envoyé à {magicEmail}</p>
                              <p className="text-muted-foreground">Cliquez le lien dans l'email, ou entrez le code ci-dessous.</p>
                            </div>
                            <form onSubmit={handleMagicOtp} className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="magic-otp">Code à 6 chiffres</Label>
                                <Input
                                  id="magic-otp"
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  value={magicOtp}
                                  onChange={(e) => setMagicOtp(e.target.value.replace(/\D/g, ""))}
                                  placeholder="123456"
                                  className="text-center text-xl tracking-widest"
                                  autoFocus
                                />
                              </div>
                              <p className="text-xs text-muted-foreground text-center">
                                Vérifiez vos spams si vous ne trouvez pas l'email.
                              </p>
                              <Button type="submit" className="w-full" size="lg" disabled={magicLoading || magicOtp.length !== 6}>
                                {magicLoading ? "Vérification…" : "Se connecter"}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="w-full text-sm"
                                disabled={resendCountdown > 0}
                                onClick={async () => {
                                  setMagicOtp("");
                                  setMagicLoading(true);
                                  try {
                                    const { error } = await supabase.auth.signInWithOtp({
                                      email: magicEmail,
                                      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth` },
                                    });
                                    if (error) throw error;
                                    toast.success("Nouveau code envoyé !");
                                    startCountdown();
                                  } catch {
                                    toast.error("Erreur lors du renvoi.");
                                  } finally {
                                    setMagicLoading(false);
                                  }
                                }}
                              >
                                {resendCountdown > 0 ? `Renvoyer un code (${resendCountdown}s)` : "Renvoyer un code"}
                              </Button>
                            </form>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </section>
        </MaintenanceOverlay>
      </main>

      <Footer />
    </div>
  );
};

export default Auth;