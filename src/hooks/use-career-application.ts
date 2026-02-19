import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  CareerApplication,
  CareerApplicationPayment,
  MCQRound,
  CodingRound,
  HRRound,
  getCareerApplication,
  createOrGetCareerApplication,
  createOrGetPayment,
  createOrGetMCQRound,
  createOrGetCodingRound,
  createOrGetHRRound,
  updateApplicationStep,
  updatePaymentStatus,
  updateMCQRound,
  updateCodingRound,
  updateHRRound,
  updateApplicationFinalStatus,
} from "@/services/careerApplicationService";

interface UseCareerApplicationOptions {
  applicationId?: string;
  courseId?: string;
}

export function useCareerApplication(options: UseCareerApplicationOptions = {}) {
  const { user } = useAuth();
  const [application, setApplication] = useState<CareerApplication | null>(null);
  const [payment, setPayment] = useState<CareerApplicationPayment | null>(null);
  const [mcqRound, setMCQRound] = useState<MCQRound | null>(null);
  const [codingRound, setCodingRound] = useState<CodingRound | null>(null);
  const [hrRound, setHRRound] = useState<HRRound | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize or fetch application
  useEffect(() => {
    const initializeApplication = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        let app: CareerApplication | null = null;

        if (options.applicationId) {
          // Fetch existing application
          app = await getCareerApplication(options.applicationId);
        } else if (options.courseId) {
          // Create or get application for course
          app = await createOrGetCareerApplication(user.id, options.courseId);
        }

        if (!app) {
          throw new Error("Failed to initialize application");
        }

        setApplication(app);

        // Load payment
        const paymentData = await createOrGetPayment(app.id, user.id);
        setPayment(paymentData);

        // Load MCQ round
        if (app.current_step >= 2) {
          const mcqData = await createOrGetMCQRound(app.id, user.id);
          setMCQRound(mcqData);
        }

        // Load coding round
        if (app.current_step >= 3) {
          const codingData = await createOrGetCodingRound(app.id, user.id);
          setCodingRound(codingData);
        }

        // Load HR round
        if (app.current_step >= 4) {
          const hrData = await createOrGetHRRound(app.id, user.id);
          setHRRound(hrData);
        }
      } catch (err) {
        console.error("Error initializing application:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    initializeApplication();
  }, [user?.id, options.applicationId, options.courseId]);

  // Check if user can access a specific step
  const canAccessStep = (step: number): boolean => {
    if (!application) return false;
    if (step === 1) return true; // Payment can always be accessed
    if (step === 2) return application.payment_completed; // MCQ requires payment
    if (step === 3) return application.mcq_completed && application.mcq_completed; // Coding requires MCQ to be passed
    if (step === 4) return application.coding_completed; // HR requires coding completion
    if (step === 5) return application.hr_completed; // Final requires all rounds
    return false;
  };

  // Move to next step after payment
  const completePayment = async (): Promise<boolean> => {
    if (!application) return false;
    const success = await updateApplicationStep(application.id, 2, {
      paymentCompleted: true,
    });
    if (success) {
      setApplication({
        ...application,
        current_step: 2,
        payment_completed: true,
        payment_completed_at: new Date().toISOString(),
      });
      // Create MCQ round
      const mcqData = await createOrGetMCQRound(application.id, user!.id);
      setMCQRound(mcqData);
    }
    return success;
  };

  // Move to next step after MCQ
  const completeMCQ = async (): Promise<boolean> => {
    if (!application) return false;
    const success = await updateApplicationStep(application.id, 3, {
      mcqCompleted: true,
    });
    if (success) {
      setApplication({
        ...application,
        current_step: 3,
        mcq_completed: true,
        mcq_completed_at: new Date().toISOString(),
      });
      // Create coding round
      const codingData = await createOrGetCodingRound(application.id, user!.id);
      setCodingRound(codingData);
    }
    return success;
  };

  // Move to next step after coding
  const completeCoding = async (): Promise<boolean> => {
    if (!application) return false;
    const success = await updateApplicationStep(application.id, 4, {
      codingCompleted: true,
    });
    if (success) {
      setApplication({
        ...application,
        current_step: 4,
        coding_completed: true,
        coding_completed_at: new Date().toISOString(),
      });
      // Create HR round
      const hrData = await createOrGetHRRound(application.id, user!.id);
      setHRRound(hrData);
    }
    return success;
  };

  // Move to final step after HR
  const completeHR = async (): Promise<boolean> => {
    if (!application) return false;
    const success = await updateApplicationStep(application.id, 5, {
      hrCompleted: true,
    });
    if (success) {
      setApplication({
        ...application,
        current_step: 5,
        hr_completed: true,
        hr_completed_at: new Date().toISOString(),
      });
    }
    return success;
  };

  return {
    // State
    application,
    payment,
    mcqRound,
    codingRound,
    hrRound,
    loading,
    error,

    // Utility functions
    canAccessStep,
    completePayment,
    completeMCQ,
    completeCoding,
    completeHR,
    updatePaymentStatus,
    updateMCQRound,
    updateCodingRound,
    updateHRRound,
    updateApplicationFinalStatus,
  };
}
