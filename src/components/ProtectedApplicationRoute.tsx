import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { useCareerApplication } from "@/hooks/use-career-application";

interface ProtectedApplicationRouteProps {
  children: ReactNode;
  applicationId: string;
  requiredStep: number;
  currentStep: number;
}

/**
 * ProtectedApplicationRoute ensures users can only access steps they've properly completed.
 * This prevents unauthorized skipping of steps in the multi-step application process.
 *
 * Step progression:
 * 1: Payment (always accessible)
 * 2: MCQ (requires payment_completed)
 * 3: Coding (requires mcq_completed)
 * 4: HR (requires coding_completed)
 * 5: Final (requires hr_completed)
 */
export function ProtectedApplicationRoute({
  children,
  applicationId,
  requiredStep,
  currentStep,
}: ProtectedApplicationRouteProps) {
  const navigate = useNavigate();
  const { application, loading, error } = useCareerApplication({
    applicationId,
  });

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Error state
  if (error || !application) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error || "Failed to load application. Please try again."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Step validation logic
  const canAccessStep = (): boolean => {
    if (requiredStep === 1) return true; // Payment always accessible

    if (requiredStep === 2) return application.payment_completed;

    if (requiredStep === 3) {
      return application.payment_completed && application.mcq_completed;
    }

    if (requiredStep === 4) {
      return (
        application.payment_completed &&
        application.mcq_completed &&
        application.coding_completed
      );
    }

    if (requiredStep === 5) {
      return (
        application.payment_completed &&
        application.mcq_completed &&
        application.coding_completed &&
        application.hr_completed
      );
    }

    return false;
  };

  // If user cannot access this step, show error and redirect to correct step
  if (!canAccessStep()) {
    const redirectPath = getRedirectPath(application);

    return (
      <div className="max-w-2xl mx-auto py-12">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You cannot access this step. Please complete the previous steps first.
          </AlertDescription>
        </Alert>

        <div className="mt-6 flex gap-4">
          <Button
            variant="outline"
            onClick={() => navigate(redirectPath)}
          >
            Go to Current Step
          </Button>
          <Button variant="outline" onClick={() => navigate("/careers")}>
            Return to Careers
          </Button>
        </div>
      </div>
    );
  }

  // User can access this step, render the protected content
  return <>{children}</>;
}

/**
 * Helper function to determine where a user should be redirected based on their progress
 */
function getRedirectPath(application: any): string {
  if (!application.payment_completed) {
    return `/application/${application.id}/evaluate`;
  }
  if (!application.mcq_completed) {
    return `/application/${application.id}/mcq`;
  }
  if (!application.coding_completed) {
    return `/application/${application.id}/coding`;
  }
  if (!application.hr_completed) {
    return `/application/${application.id}/hr`;
  }
  if (application.final_status !== "pending") {
    return `/application/${application.id}/final`;
  }
  return `/application/${application.id}/evaluate`;
}
