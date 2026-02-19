import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  User,
  Calendar,
  MessageSquare,
  Trophy,
  Briefcase,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useCareerApplication } from "@/hooks/use-career-application";
import { updateHRRound, updateApplicationFinalStatus } from "@/services/careerApplicationService";

export default function HRRoundPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const {
    application,
    hrRound,
    loading,
    error: appError,
    completeHR,
  } = useCareerApplication({
    applicationId,
  });

  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Simulate HR evaluation update every 10 seconds
  useEffect(() => {
    if (!hrRound || refreshing || !application) return;

    const interval = setInterval(async () => {
      setRefreshing(true);
      try {
        // In a real app, this would fetch the updated HR status from the backend
        // For demo, we'll just simulate status updates
        const randomDecision = Math.random();

        if (randomDecision > 0.7 && hrRound.status === "in_progress") {
          // Simulate HR decision
          const decision = Math.random() > 0.3 ? "passed" : "rejected";

          // Update HR round
          const success = await updateHRRound(hrRound.id, {
            status: decision,
            hr_decision: decision,
            evaluated_at: new Date().toISOString(),
          });

          if (success) {
            // Update application final status
            await updateApplicationFinalStatus(application.id, decision);
            await completeHR();

            toast({
              title: "HR Evaluation Complete",
              description: `You have been ${decision === "passed" ? "selected" : "not selected"}.`,
            });
          }
        }
      } catch (err) {
        console.error("Error updating HR status:", err);
      } finally {
        setRefreshing(false);
      }
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [hrRound, application, refreshing, completeHR, toast]);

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
            <p className="text-muted-foreground">Loading HR Round...</p>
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
                  {appError || "Failed to load HR Round. Please try again."}
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Check if user can access HR round
  if (!application.coding_completed) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You must pass the Coding Round before accessing the HR Round.
                </AlertDescription>
              </Alert>
              <Button
                className="mt-4"
                onClick={() => navigate(`/application/${application.id}/coding`)}
              >
                Back to Coding Round
              </Button>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Redirect to final status if HR evaluation is complete
  if (application.hr_completed && application.final_status !== "pending") {
    navigate(`/application/${application.id}/final`);
    return null;
  }

  const handleSimulateFinalDecision = async (decision: "passed" | "rejected") => {
    setUpdatingStatus(true);
    try {
      if (hrRound) {
        const success = await updateHRRound(hrRound.id, {
          status: decision,
          hr_decision: decision,
          evaluated_at: new Date().toISOString(),
        });

        if (success) {
          // Update application final status
          await updateApplicationFinalStatus(application.id, decision);
          await completeHR();

          toast({
            title: "Decision Updated",
            description: `You have been marked as ${decision}.`,
          });

          setTimeout(() => {
            navigate(`/application/${application.id}/final`);
          }, 1500);
        }
      }
    } catch (err) {
      console.error("Error updating decision:", err);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        {/* Progress Section */}
        <section className="py-8 border-b bg-card">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-heading text-lg font-bold text-foreground">
                    Step 4 of 5: HR Round
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Your HR evaluation is in progress
                  </p>
                </div>
              </div>
              <Progress value={80} className="h-2" />
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              {/* Congratulations Card */}
              <Card className="p-8 mb-8 bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
                <div className="flex items-start gap-4 mb-6">
                  <Trophy className="h-12 w-12 text-green-600 flex-shrink-0" />
                  <div>
                    <h2 className="font-heading text-2xl font-bold text-foreground mb-2">
                      🎉 Congratulations!
                    </h2>
                    <p className="text-foreground mb-4">
                      You have successfully cleared the technical rounds (MCQ & Coding).
                    </p>
                    <p className="text-lg font-semibold text-green-700">
                      HR Round is now in progress. Our team will review your profile
                      and contact you shortly.
                    </p>
                  </div>
                </div>
              </Card>

              {/* HR Status Card */}
              <Card className="p-8 mb-8">
                <h3 className="font-heading text-xl font-bold text-foreground mb-6 flex items-center gap-3">
                  <Briefcase className="h-6 w-6 text-primary" />
                  HR Evaluation Status
                </h3>

                {/* Status Timeline */}
                <div className="space-y-6">
                  {/* Step 1: Technical Rounds Completed */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                        <CheckCircle2 className="h-6 w-6 text-green-600" />
                      </div>
                      <div className="w-0.5 h-16 bg-green-200 my-2"></div>
                    </div>
                    <div className="pt-1 pb-4">
                      <p className="font-semibold text-foreground">
                        Technical Rounds Completed
                      </p>
                      <p className="text-sm text-muted-foreground">
                        MCQ & Coding assessments passed successfully
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Completed on{" "}
                        {new Date(
                          application.coding_completed_at || ""
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Step 2: HR Review In Progress */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center animate-pulse">
                        <User className="h-6 w-6 text-blue-600" />
                      </div>
                      {hrRound?.status !== "pending" && (
                        <div className="w-0.5 h-16 bg-blue-200 my-2"></div>
                      )}
                    </div>
                    <div className="pt-1">
                      <p className="font-semibold text-foreground">
                        HR Evaluation
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {hrRound?.status === "pending"
                          ? "Waiting for HR review"
                          : hrRound?.status === "scheduled"
                          ? "Interview scheduled"
                          : hrRound?.status === "in_progress"
                          ? "HR evaluation in progress"
                          : hrRound?.status === "passed"
                          ? "HR evaluation completed - Selected"
                          : "HR evaluation completed - Not selected"}
                      </p>
                      {hrRound?.scheduled_date && (
                        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>
                            Scheduled for{" "}
                            {new Date(
                              hrRound.scheduled_date
                            ).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 3: Final Decision */}
                  {hrRound?.hr_decision && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            hrRound.hr_decision === "passed"
                              ? "bg-green-100"
                              : "bg-red-100"
                          }`}
                        >
                          {hrRound.hr_decision === "passed" ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600" />
                          ) : (
                            <AlertCircle className="h-6 w-6 text-red-600" />
                          )}
                        </div>
                      </div>
                      <div className="pt-1">
                        <p className="font-semibold text-foreground">
                          Final Decision
                        </p>
                        <p
                          className={`text-sm font-semibold ${
                            hrRound.hr_decision === "passed"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {hrRound.hr_decision === "passed"
                            ? "✅ Selected"
                            : "❌ Not Selected"}
                        </p>
                        {hrRound.decision_reason && (
                          <p className="text-sm text-muted-foreground mt-2">
                            {hrRound.decision_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {/* HR Notes Card (if available) */}
              {hrRound?.interview_feedback && (
                <Card className="p-6 mb-8 border-blue-200 bg-blue-50">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-foreground mb-2">
                        HR Feedback
                      </h4>
                      <p className="text-sm text-foreground">
                        {hrRound.interview_feedback}
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {/* What Happens Next */}
              {!hrRound?.hr_decision && (
                <Card className="p-6 mb-8 bg-amber-50 border-amber-200">
                  <h4 className="font-semibold text-foreground mb-3">
                    ⏱️ What Happens Next?
                  </h4>
                  <div className="space-y-2 text-sm text-foreground">
                    <div className="flex gap-2">
                      <span>1.</span>
                      <span>
                        Our HR team will review your technical performance and
                        profile
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span>2.</span>
                      <span>
                        If selected for an interview, you'll receive an email with
                        interview details
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span>3.</span>
                      <span>
                        The interview will be conducted via video call at the
                        scheduled time
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span>4.</span>
                      <span>
                        After the interview, you'll receive the final decision
                      </span>
                    </div>
                  </div>
                </Card>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                {!hrRound?.hr_decision ? (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => window.location.reload()}
                      disabled={refreshing}
                    >
                      {refreshing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Refreshing...
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4 mr-2" />
                          Refresh Status
                        </>
                      )}
                    </Button>
                    <Button variant="outline" className="flex-1" asChild>
                      <a href="/">Back to Home</a>
                    </Button>
                  </>
                ) : hrRound.hr_decision === "passed" ? (
                  <Button
                    variant="hero"
                    size="lg"
                    className="w-full"
                    onClick={() =>
                      navigate(`/application/${application.id}/final`)
                    }
                  >
                    View Your Result
                    <ChevronRight className="h-5 w-5 ml-2" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    onClick={() => navigate("/careers")}
                  >
                    Return to Careers
                  </Button>
                )}
              </div>

              {/* Demo Controls (for testing) */}
              <div className="mt-12 pt-8 border-t">
                <p className="text-sm text-muted-foreground mb-4">
                  Demo Controls (for testing):
                </p>
                <div className="flex gap-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleSimulateFinalDecision("passed")}
                    disabled={updatingStatus || hrRound?.hr_decision === "passed"}
                  >
                    {updatingStatus ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Simulate Selection"
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleSimulateFinalDecision("rejected")}
                    disabled={updatingStatus || hrRound?.hr_decision === "rejected"}
                  >
                    {updatingStatus ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Simulate Rejection"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
