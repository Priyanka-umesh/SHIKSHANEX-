import { supabase } from "@/integrations/supabase/client";

export interface CareerApplication {
  id: string;
  user_id: string;
  course_id: string;
  current_step: number;
  payment_completed: boolean;
  payment_completed_at: string | null;
  mcq_completed: boolean;
  mcq_completed_at: string | null;
  coding_completed: boolean;
  coding_completed_at: string | null;
  hr_completed: boolean;
  hr_completed_at: string | null;
  final_status: "pending" | "hired" | "rejected";
  final_status_updated_at: string | null;
  application_status: "in_progress" | "completed" | "abandoned";
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareerApplicationPayment {
  id: string;
  application_id: string;
  user_id: string;
  amount: number;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_signature: string | null;
  payment_status: "pending" | "processing" | "completed" | "failed";
  payment_method: string | null;
  attempted_at: string | null;
  completed_at: string | null;
  failed_reason: string | null;
  invoice_url: string | null;
  invoice_generated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MCQRound {
  id: string;
  application_id: string;
  user_id: string;
  total_questions: number | null;
  total_marks: number | null;
  attempted: number;
  correct_answers: number;
  wrong_answers: number;
  unattempted: number;
  score: number;
  percentage: number;
  passing_percentage: number;
  status: "pending" | "in_progress" | "completed" | "passed" | "failed";
  time_limit_minutes: number;
  time_spent_minutes: number | null;
  started_at: string | null;
  completed_at: string | null;
  answers_json: any;
  created_at: string;
  updated_at: string;
}

export interface CodingRound {
  id: string;
  application_id: string;
  user_id: string;
  total_test_cases: number;
  test_cases_passed: number;
  test_cases_failed: number;
  test_cases_skipped: number;
  score: number;
  percentage: number;
  passing_percentage: number;
  status: "pending" | "in_progress" | "completed" | "passed" | "failed";
  time_limit_minutes: number;
  time_spent_minutes: number | null;
  started_at: string | null;
  completed_at: string | null;
  code_language: string | null;
  code_content: string | null;
  compilation_status: string | null;
  compilation_error: string | null;
  execution_output: any;
  created_at: string;
  updated_at: string;
}

export interface HRRound {
  id: string;
  application_id: string;
  user_id: string;
  status: "pending" | "scheduled" | "in_progress" | "completed" | "passed" | "rejected";
  assigned_to: string | null;
  assigned_at: string | null;
  scheduled_date: string | null;
  scheduled_by: string | null;
  interview_notes: string | null;
  interview_feedback: string | null;
  hr_decision: "passed" | "rejected" | null;
  decision_reason: string | null;
  evaluated_at: string | null;
  evaluated_by: string | null;
  created_at: string;
  updated_at: string;
}

// Create or get a career application
export async function createOrGetCareerApplication(
  userId: string,
  courseId: string
): Promise<CareerApplication | null> {
  try {
    // Check if application already exists
    const { data: existingApp, error: fetchError } = await supabase
      .from("career_applications")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .single();

    if (existingApp) {
      return existingApp as CareerApplication;
    }

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 = no rows found
      throw fetchError;
    }

    // Create new application
    const { data: newApp, error: createError } = await supabase
      .from("career_applications")
      .insert({
        user_id: userId,
        course_id: courseId,
        current_step: 1,
      })
      .select()
      .single();

    if (createError) throw createError;
    return newApp as CareerApplication;
  } catch (error) {
    console.error("Error creating/getting career application:", error);
    return null;
  }
}

// Get career application by ID
export async function getCareerApplication(
  applicationId: string
): Promise<CareerApplication | null> {
  try {
    const { data, error } = await supabase
      .from("career_applications")
      .select("*")
      .eq("id", applicationId)
      .single();

    if (error) throw error;
    return data as CareerApplication;
  } catch (error) {
    console.error("Error fetching career application:", error);
    return null;
  }
}

// Update application step
export async function updateApplicationStep(
  applicationId: string,
  step: number,
  stepCompletionData?: Record<string, any>
): Promise<boolean> {
  try {
    const updateData: Record<string, any> = { current_step: step };

    // Mark steps as completed
    if (step >= 1 && stepCompletionData?.paymentCompleted) {
      updateData.payment_completed = true;
      updateData.payment_completed_at = new Date().toISOString();
    }
    if (step >= 2 && stepCompletionData?.mcqCompleted) {
      updateData.mcq_completed = true;
      updateData.mcq_completed_at = new Date().toISOString();
    }
    if (step >= 3 && stepCompletionData?.codingCompleted) {
      updateData.coding_completed = true;
      updateData.coding_completed_at = new Date().toISOString();
    }
    if (step >= 4 && stepCompletionData?.hrCompleted) {
      updateData.hr_completed = true;
      updateData.hr_completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("career_applications")
      .update(updateData)
      .eq("id", applicationId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating application step:", error);
    return false;
  }
}

// Create or get payment for application
export async function createOrGetPayment(
  applicationId: string,
  userId: string,
  amount: number = 499
): Promise<CareerApplicationPayment | null> {
  try {
    // Check if payment already exists
    const { data: existingPayment, error: fetchError } = await supabase
      .from("career_application_payments")
      .select("*")
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .single();

    if (existingPayment) {
      return existingPayment as CareerApplicationPayment;
    }

    if (fetchError && fetchError.code !== "PGRST116") {
      throw fetchError;
    }

    // Create new payment
    const { data: newPayment, error: createError } = await supabase
      .from("career_application_payments")
      .insert({
        application_id: applicationId,
        user_id: userId,
        amount,
      })
      .select()
      .single();

    if (createError) throw createError;
    return newPayment as CareerApplicationPayment;
  } catch (error) {
    console.error("Error creating/getting payment:", error);
    return null;
  }
}

// Update payment status
export async function updatePaymentStatus(
  paymentId: string,
  status: "pending" | "processing" | "completed" | "failed",
  razorpayData?: Record<string, any>
): Promise<boolean> {
  try {
    const updateData: Record<string, any> = {
      payment_status: status,
      attempted_at: new Date().toISOString(),
    };

    if (status === "completed") {
      updateData.completed_at = new Date().toISOString();
      if (razorpayData) {
        updateData.razorpay_order_id = razorpayData.order_id;
        updateData.razorpay_payment_id = razorpayData.payment_id;
        updateData.razorpay_signature = razorpayData.signature;
        updateData.payment_method = razorpayData.method;
      }
    } else if (status === "failed") {
      updateData.failed_reason = razorpayData?.error_reason || "Payment failed";
    }

    const { error } = await supabase
      .from("career_application_payments")
      .update(updateData)
      .eq("id", paymentId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating payment status:", error);
    return false;
  }
}

// Get or create MCQ round
export async function createOrGetMCQRound(
  applicationId: string,
  userId: string
): Promise<MCQRound | null> {
  try {
    const { data: existingRound, error: fetchError } = await supabase
      .from("mcq_rounds")
      .select("*")
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .single();

    if (existingRound) {
      return existingRound as MCQRound;
    }

    if (fetchError && fetchError.code !== "PGRST116") {
      throw fetchError;
    }

    const { data: newRound, error: createError } = await supabase
      .from("mcq_rounds")
      .insert({
        application_id: applicationId,
        user_id: userId,
        status: "pending",
      })
      .select()
      .single();

    if (createError) throw createError;
    return newRound as MCQRound;
  } catch (error) {
    console.error("Error creating/getting MCQ round:", error);
    return null;
  }
}

// Update MCQ round
export async function updateMCQRound(
  mcqRoundId: string,
  data: Partial<MCQRound>
): Promise<boolean> {
  try {
    const updateData: Record<string, any> = { ...data };

    // Calculate percentage if score and total_marks are available
    if (data.correct_answers !== undefined && data.total_questions !== undefined) {
      updateData.percentage = (data.correct_answers / data.total_questions) * 100;
      updateData.status = updateData.percentage >= 60 ? "passed" : "failed";
    }

    const { error } = await supabase.from("mcq_rounds").update(updateData).eq("id", mcqRoundId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating MCQ round:", error);
    return false;
  }
}

// Get or create coding round
export async function createOrGetCodingRound(
  applicationId: string,
  userId: string
): Promise<CodingRound | null> {
  try {
    const { data: existingRound, error: fetchError } = await supabase
      .from("coding_rounds")
      .select("*")
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .single();

    if (existingRound) {
      return existingRound as CodingRound;
    }

    if (fetchError && fetchError.code !== "PGRST116") {
      throw fetchError;
    }

    const { data: newRound, error: createError } = await supabase
      .from("coding_rounds")
      .insert({
        application_id: applicationId,
        user_id: userId,
        status: "pending",
      })
      .select()
      .single();

    if (createError) throw createError;
    return newRound as CodingRound;
  } catch (error) {
    console.error("Error creating/getting coding round:", error);
    return null;
  }
}

// Update coding round
export async function updateCodingRound(
  codingRoundId: string,
  data: Partial<CodingRound>
): Promise<boolean> {
  try {
    const updateData: Record<string, any> = { ...data };

    // Calculate percentage if test cases are available
    if (
      data.test_cases_passed !== undefined &&
      data.total_test_cases !== undefined
    ) {
      updateData.percentage = (data.test_cases_passed / data.total_test_cases) * 100;
      updateData.status = updateData.percentage >= 70 ? "passed" : "failed";
    }

    const { error } = await supabase
      .from("coding_rounds")
      .update(updateData)
      .eq("id", codingRoundId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating coding round:", error);
    return false;
  }
}

// Get or create HR round
export async function createOrGetHRRound(
  applicationId: string,
  userId: string
): Promise<HRRound | null> {
  try {
    const { data: existingRound, error: fetchError } = await supabase
      .from("hr_rounds")
      .select("*")
      .eq("application_id", applicationId)
      .eq("user_id", userId)
      .single();

    if (existingRound) {
      return existingRound as HRRound;
    }

    if (fetchError && fetchError.code !== "PGRST116") {
      throw fetchError;
    }

    const { data: newRound, error: createError } = await supabase
      .from("hr_rounds")
      .insert({
        application_id: applicationId,
        user_id: userId,
        status: "pending",
      })
      .select()
      .single();

    if (createError) throw createError;
    return newRound as HRRound;
  } catch (error) {
    console.error("Error creating/getting HR round:", error);
    return null;
  }
}

// Update HR round
export async function updateHRRound(
  hrRoundId: string,
  data: Partial<HRRound>
): Promise<boolean> {
  try {
    const { error } = await supabase.from("hr_rounds").update(data).eq("id", hrRoundId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating HR round:", error);
    return false;
  }
}

// Update application final status
export async function updateApplicationFinalStatus(
  applicationId: string,
  status: "pending" | "hired" | "rejected"
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("career_applications")
      .update({
        final_status: status,
        final_status_updated_at: new Date().toISOString(),
        application_status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error updating application final status:", error);
    return false;
  }
}
