import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { createOrGetCareerApplication } from "@/services/careerApplicationService";

// Sample course selection for demo
const SAMPLE_COURSE_ID = "demo-course-001";

const ApplyPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Redirect to application flow on mount or when user changes
  useEffect(() => {
    const initializeApplication = async () => {
      // Check if user is logged in
      if (!user) {
        // Redirect to auth page
        navigate("/auth");
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Create or get career application
        const application = await createOrGetCareerApplication(
          user.id,
          SAMPLE_COURSE_ID
        );

        if (application) {
          // Redirect to application evaluation (payment step)
          navigate(`/application/${application.id}/evaluate`);
        } else {
          throw new Error("Failed to create application");
        }
      } catch (err) {
        console.error("Error initializing application:", err);
        const errorMsg =
          err instanceof Error ? err.message : "Failed to initialize application";
        setError(errorMsg);
        toast({
          title: "Error",
          description: errorMsg,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    initializeApplication();
  }, [user, navigate, toast]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <section className="py-20">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              {error ? (
                // Error state
                <Card className="p-8">
                  <Alert variant="destructive" className="mb-6">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                  <div className="flex gap-4">
                    <Button
                      variant="outline"
                      onClick={() => window.location.href = "/careers"}
                    >
                      Return to Careers
                    </Button>
                    <Button
                      variant="hero"
                      onClick={() => window.location.reload()}
                    >
                      Try Again
                    </Button>
                  </div>
                </Card>
              ) : loading ? (
                // Loading state
                <Card className="p-12 text-center">
                  <div className="mb-6">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                  </div>
                  <h2 className="font-heading text-2xl font-bold text-foreground mb-2">
                    Starting Your Application...
                  </h2>
                  <p className="text-muted-foreground">
                    Please wait while we prepare your application evaluation process.
                  </p>
                </Card>
              ) : null}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ApplyPage;
