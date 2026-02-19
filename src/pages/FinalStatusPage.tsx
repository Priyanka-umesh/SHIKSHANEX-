import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  AlertCircle,
  CheckCircle2,
  Trophy,
  Loader2,
  Mail,
  Clock,
  Briefcase,
  Download,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCareerApplication } from "@/hooks/use-career-application";

export default function FinalStatusPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { application, loading, error: appError } = useCareerApplication({
    applicationId,
  });

  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (application?.final_status === "hired") {
      setShowConfetti(true);
      // Trigger confetti animation
      if (typeof window !== "undefined" && "confetti" in window) {
        (window.confetti as any)();
      }
    }
  }, [application?.final_status]);

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <p className="text-lg text-muted-foreground">Please log in to continue</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading results...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!application || appError) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {appError || "Failed to load results. Please try again."}
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Check if all rounds are completed
  if (application.final_status === "pending") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Alert>
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  HR evaluation is still in progress. Please check back later.
                </AlertDescription>
              </Alert>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => navigate(`/application/${application.id}/hr`)}
              >
                Back to HR Round
              </Button>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  const isHired = application.final_status === "hired";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        {/* Progress Section */}
        <section className="py-8 border-b bg-card">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              <h3 className="font-heading text-lg font-bold text-foreground mb-4">
                Step 5 of 5: Final Result
              </h3>
              <Progress value={100} className="h-2" />
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              {isHired ? (
                // Hired Success Screen
                <>
                  <Card className="p-12 text-center bg-gradient-to-b from-green-50 to-blue-50 border-green-200 mb-8">
                    <div className="w-24 h-24 mx-auto rounded-full bg-green-100 flex items-center justify-center mb-8 animate-pulse">
                      <Trophy className="h-12 w-12 text-green-600" />
                    </div>

                    <h1 className="font-heading text-4xl font-bold text-foreground mb-4">
                      🎉 Congratulations! You're Hired! 🎉
                    </h1>

                    <div className="bg-white rounded-xl border-2 border-green-200 p-8 mb-8 text-left">
                      <p className="text-lg text-foreground mb-6">
                        You have successfully cleared all rounds and qualified for the
                        position!
                      </p>

                      <div className="space-y-4 mb-6">
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">
                              Application Evaluation
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Payment completed - ₹499
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">
                              MCQ Round
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Passed with excellent score
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">
                              Coding Round
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Completed successfully
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-semibold text-foreground">
                              HR Round
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Successfully selected
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border-t pt-6">
                        <h3 className="font-semibold text-foreground mb-3">
                          📋 Next Steps:
                        </h3>
                        <ol className="space-y-2 text-sm text-foreground list-decimal pl-5">
                          <li>
                            Our team will contact you with further details about your
                            position
                          </li>
                          <li>
                            You will receive an offer letter and onboarding documents
                          </li>
                          <li>
                            Complete the onboarding process as per the timeline shared
                          </li>
                          <li>
                            Join the team and begin your journey with us
                          </li>
                        </ol>
                      </div>
                    </div>

                    <Alert className="mb-6 border-blue-200 bg-blue-50">
                      <Mail className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-blue-800">
                        <strong>Check your email</strong> at{" "}
                        <span className="font-mono">{user.email}</span> for further
                        details. Our team will be in touch within 24 hours.
                      </AlertDescription>
                    </Alert>

                    <Alert className="mb-8 border-amber-200 bg-amber-50">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-800">
                        <strong>Important:</strong> No redirection to student dashboard
                        is required. The process ends here. You will be contacted
                        directly for onboarding details.
                      </AlertDescription>
                    </Alert>
                  </Card>

                  {/* Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full"
                      onClick={() => window.print()}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Save Certificate
                    </Button>
                    <Button
                      size="lg"
                      variant="hero"
                      className="w-full"
                      asChild
                    >
                      <a href="/">Back to Home</a>
                    </Button>
                  </div>

                  {/* Share Section */}
                  <Card className="p-6 mt-8 bg-muted/30 border-0">
                    <h3 className="font-semibold text-foreground mb-4">
                      Share Your Success
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Let others know about your achievement with Shiksha Nex!
                    </p>
                    <div className="flex gap-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const text =
                            "I just got hired through Shiksha Nex! 🎉 Check them out!";
                          const url = "https://twitter.com/intent/tweet?text=" +
                            encodeURIComponent(text) +
                            "&url=" +
                            encodeURIComponent(window.location.origin);
                          window.open(url, "_blank");
                        }}
                      >
                        Share on Twitter
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const text =
                            "I just got selected through Shiksha Nex application process!";
                          const url = "https://www.linkedin.com/sharing/share-offsite/?url=" +
                            encodeURIComponent(window.location.origin);
                          window.open(url, "_blank");
                        }}
                      >
                        Share on LinkedIn
                      </Button>
                    </div>
                  </Card>
                </>
              ) : (
                // Rejection Screen
                <>
                  <Card className="p-12 text-center mb-8">
                    <div className="w-24 h-24 mx-auto rounded-full bg-red-100 flex items-center justify-center mb-8">
                      <AlertCircle className="h-12 w-12 text-red-600" />
                    </div>

                    <h1 className="font-heading text-3xl font-bold text-foreground mb-4">
                      Application Process Complete
                    </h1>

                    <div className="bg-red-50 rounded-xl border border-red-200 p-8 mb-8 text-left">
                      <p className="text-lg text-foreground mb-6">
                        Thank you for your interest in joining Shiksha Nex. After a
                        thorough evaluation of your profile and performance across all
                        assessment rounds, we regret to inform you that you have not been
                        selected for this position at this time.
                      </p>

                      <div className="space-y-3 mb-6">
                        <p className="font-semibold text-foreground">
                          You successfully completed:
                        </p>
                        <div className="flex items-start gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="text-foreground">
                            Application Evaluation & Payment
                          </span>
                        </div>
                        {application.mcq_completed && (
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <span className="text-foreground">MCQ Assessment</span>
                          </div>
                        )}
                        {application.coding_completed && (
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                            <span className="text-foreground">Coding Challenge</span>
                          </div>
                        )}
                      </div>

                      <div className="border-t pt-6">
                        <h3 className="font-semibold text-foreground mb-3">
                          💡 Tips for Future Applications:
                        </h3>
                        <ul className="space-y-2 text-sm text-foreground list-disc pl-5">
                          <li>
                            Keep practicing coding problems and algorithms
                          </li>
                          <li>
                            Strengthen your core computer science fundamentals
                          </li>
                          <li>
                            Work on real-world projects to build your portfolio
                          </li>
                          <li>
                            Prepare your communication and interview skills
                          </li>
                        </ul>
                      </div>
                    </div>

                    <Alert className="mb-6 border-amber-200 bg-amber-50">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-800">
                        <strong>Future Opportunities:</strong> You're welcome to
                        reapply after 6 months. We encourage you to keep improving your
                        skills and try again!
                      </AlertDescription>
                    </Alert>
                  </Card>

                  {/* Actions */}
                  <div className="flex gap-4">
                    <Button
                      size="lg"
                      variant="outline"
                      className="flex-1"
                      asChild
                    >
                      <a href="/">Back to Home</a>
                    </Button>
                    <Button
                      size="lg"
                      variant="hero"
                      className="flex-1"
                      asChild
                    >
                      <a href="/courses">Explore Courses</a>
                    </Button>
                  </div>

                  {/* Resources Section */}
                  <Card className="p-6 mt-8 bg-blue-50 border-blue-200">
                    <h3 className="font-semibold text-foreground mb-4">
                      📚 Recommended Resources
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Improve your skills with our comprehensive courses:
                    </p>
                    <ul className="space-y-2 text-sm text-foreground">
                      <li className="flex gap-2">
                        <span>•</span>
                        <span>Data Structures & Algorithms Mastery</span>
                      </li>
                      <li className="flex gap-2">
                        <span>•</span>
                        <span>System Design Fundamentals</span>
                      </li>
                      <li className="flex gap-2">
                        <span>•</span>
                        <span>Interview Preparation Course</span>
                      </li>
                      <li className="flex gap-2">
                        <span>•</span>
                        <span>Advanced Coding Patterns</span>
                      </li>
                    </ul>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-4"
                      asChild
                    >
                      <a href="/courses">View All Courses</a>
                    </Button>
                  </Card>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
