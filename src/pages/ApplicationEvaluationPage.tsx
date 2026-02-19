import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useCareerApplication } from "@/hooks/use-career-application";
import { updatePaymentStatus } from "@/services/careerApplicationService";

const EVALUATION_FEE = 499;
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || "demo_key";

export default function ApplicationEvaluationPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  
  const {
    application,
    payment,
    loading,
    error: appError,
    completePayment,
  } = useCareerApplication({
    applicationId,
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentAttempted, setPaymentAttempted] = useState(false);

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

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
            <p className="text-muted-foreground">Loading...</p>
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
                  {appError || "Failed to load application. Please try again."}
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Check if user can access this step
  if (application.current_step > 1 && application.payment_completed) {
    navigate(`/application/${application.id}/mcq`);
    return null;
  }

  const handlePayment = async () => {
    if (!payment) return;

    setIsProcessing(true);
    setPaymentError(null);
    setPaymentAttempted(true);

    try {
      // For demo/testing - simulate payment
      if (RAZORPAY_KEY_ID === "demo_key") {
        // Simulate payment success
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Update payment status
        const success = await updatePaymentStatus(payment.id, "completed", {
          order_id: "demo_order_" + Date.now(),
          payment_id: "demo_pay_" + Date.now(),
          signature: "demo_sig",
          method: "test",
        });

        if (success) {
          // Move to next step
          await completePayment();
          toast({
            title: "Payment Successful!",
            description: "Your evaluation fee has been processed. Starting MCQ Round...",
          });
          setTimeout(() => {
            navigate(`/application/${application.id}/mcq`);
          }, 1500);
        } else {
          throw new Error("Failed to complete payment");
        }
        return;
      }

      // Real Razorpay integration
      if (!window.Razorpay) {
        throw new Error("Razorpay library not loaded. Please try again.");
      }

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: EVALUATION_FEE * 100, // Amount in paise
        currency: "INR",
        name: "Shiksha Nex",
        description: "Application Evaluation Fee",
        order_id: "", // Will be set by backend
        handler: async (response: any) => {
          try {
            // Update payment status with razorpay response
            const success = await updatePaymentStatus(payment.id, "completed", {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              method: response.method,
            });

            if (success) {
              await completePayment();
              toast({
                title: "Payment Successful!",
                description: "Your evaluation fee has been processed.",
              });
              setTimeout(() => {
                navigate(`/application/${application.id}/mcq`);
              }, 1500);
            } else {
              throw new Error("Failed to save payment details");
            }
          } catch (err) {
            console.error("Error handling payment:", err);
            setPaymentError(
              err instanceof Error ? err.message : "Failed to process payment"
            );
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          email: user.email || "",
          contact: user.user_metadata?.phone || "",
        },
        theme: {
          color: "#0066ff",
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            setPaymentError("Payment cancelled by user");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error("Payment error:", err);
      const errorMessage =
        err instanceof Error ? err.message : "Payment failed. Please try again.";
      setPaymentError(errorMessage);
      toast({
        title: "Payment Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetry = () => {
    setPaymentError(null);
    setPaymentAttempted(false);
    handlePayment();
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
                    Step 1 of 5: Application Evaluation
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Complete the payment to proceed with your application
                  </p>
                </div>
              </div>
              <Progress value={20} className="h-2" />
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              {/* Payment Card */}
              <Card className="p-8 border-2">
                <div className="flex items-center gap-3 mb-6">
                  <CreditCard className="h-8 w-8 text-primary" />
                  <h2 className="font-heading text-2xl font-bold text-foreground">
                    Application Evaluation Fee
                  </h2>
                </div>

                {/* Fee Details */}
                <div className="bg-muted/30 rounded-xl p-6 mb-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground font-medium">
                      Evaluation & Assessment
                    </span>
                    <span className="text-lg font-bold text-primary">
                      ₹{EVALUATION_FEE}
                    </span>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-foreground font-semibold">
                        Total Amount
                      </span>
                      <span className="text-2xl font-bold text-green-600">
                        ₹{EVALUATION_FEE}
                      </span>
                    </div>
                  </div>
                </div>

                {/* What's Included */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 mb-6">
                  <h3 className="font-semibold text-foreground mb-3">
                    ✅ This fee covers:
                  </h3>
                  <ul className="space-y-2 text-sm text-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Comprehensive Profile Evaluation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>MCQ Assessment Test</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>Coding Challenge & Evaluation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span>HR Round Interview & Assessment</span>
                    </li>
                  </ul>
                </div>

                {/* Important Notice */}
                <Alert className="mb-6 border-amber-200 bg-amber-50">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <AlertDescription className="text-amber-800">
                    <strong>Important:</strong> Payment must be completed successfully
                    before you can proceed to the assessment rounds. If payment fails,
                    you'll have the option to retry.
                  </AlertDescription>
                </Alert>

                {/* Payment Status Messages */}
                {paymentError && (
                  <Alert variant="destructive" className="mb-6">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{paymentError}</AlertDescription>
                  </Alert>
                )}

                {payment?.payment_status === "completed" && (
                  <Alert className="mb-6 border-green-200 bg-green-50">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      Payment completed successfully! Proceeding to MCQ Round...
                    </AlertDescription>
                  </Alert>
                )}

                {/* Action Buttons */}
                <div className="space-y-3">
                  {paymentError && paymentAttempted ? (
                    <div className="space-y-3">
                      <Button
                        size="lg"
                        className="w-full"
                        onClick={handleRetry}
                        disabled={isProcessing}
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Retrying...
                          </>
                        ) : (
                          <>
                            <CreditCard className="h-4 w-4 mr-2" />
                            Retry Payment
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="lg"
                        className="w-full"
                        onClick={() => navigate("/careers")}
                      >
                        Return to Careers Page
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      variant="hero"
                      className="w-full"
                      onClick={handlePayment}
                      disabled={isProcessing || payment?.payment_status === "completed"}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          Pay ₹{EVALUATION_FEE}
                          <ChevronRight className="h-5 w-5 ml-2" />
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {/* Secure Payment Notice */}
                <p className="text-xs text-muted-foreground text-center mt-4">
                  🔒 Secured by Razorpay • 256-bit SSL Encryption
                </p>
              </Card>

              {/* FAQ Section */}
              <Card className="p-6 mt-8 bg-muted/30 border-0">
                <h3 className="font-semibold text-foreground mb-4">
                  ❓ Frequently Asked Questions
                </h3>
                <div className="space-y-4 text-sm text-foreground">
                  <div>
                    <p className="font-medium mb-1">
                      Will I get a refund if I don't clear the assessment?
                    </p>
                    <p className="text-muted-foreground">
                      No, the evaluation fee is non-refundable regardless of the
                      outcome. However, you will receive detailed feedback.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium mb-1">How many attempts do I get?</p>
                    <p className="text-muted-foreground">
                      You get one attempt per round. Each round must be completed within
                      the time limit.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium mb-1">
                      What happens after I pass all rounds?
                    </p>
                    <p className="text-muted-foreground">
                      If you pass all evaluation rounds, our team will contact you with
                      further details about your position and onboarding.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

// Extend window type for Razorpay
declare global {
  interface Window {
    Razorpay: any;
  }
}
