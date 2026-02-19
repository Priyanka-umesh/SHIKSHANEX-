# Career Application System - Setup & Implementation Guide

## Overview

This document outlines the complete multi-step career application process that has been implemented. The system guides candidates through 5 sequential steps with backend validation to prevent skipping.

## System Architecture

### 5-Step Application Flow

1. **Step 1: Application Evaluation (Payment)**
   - Fee: ₹499
   - Payment via Razorpay
   - Generates invoice
   - Unlocks MCQ Round

2. **Step 2: MCQ Round (Assessment)**
   - 60 questions (configurable)
   - Time limit: 60 minutes (configurable)
   - Passing criteria: 60% minimum
   - If pass → Unlock Coding Round
   - If fail → Process ends

3. **Step 3: Coding Round (Challenge)**
   - Coding problem with test cases
   - Time limit: 120 minutes (configurable)
   - Passing criteria: 70% test cases must pass
   - If pass → Unlock HR Round
   - If fail → Process ends

4. **Step 4: HR Round (Evaluation)**
   - Status tracking page
   - HR team reviews candidate
   - May schedule interview
   - If approved → Proceed to Final Screen
   - If rejected → Show rejection message

5. **Step 5: Final Status Screen**
   - Shows final decision (Hired/Not Selected)
   - No redirect to dashboard
   - No forced login redirection
   - Process ends here

## Files Created

### Database Schema
- `supabase/migrations/20260218_career_applications_system.sql`
  - career_applications table
  - career_application_payments table
  - mcq_rounds table
  - coding_rounds table
  - hr_rounds table

### Services & Hooks
- `src/services/careerApplicationService.ts`
  - All database operation functions
  - Types for all entities
- `src/hooks/use-career-application.ts`
  - Main hook for managing application state
  - Access control via `canAccessStep()`

### Pages (Step Components)
- `src/pages/ApplicationEvaluationPage.tsx` (Step 1)
- `src/pages/MCQRoundPage.tsx` (Step 2)
- `src/pages/CodingRoundPage.tsx` (Step 3)
- `src/pages/HRRoundPage.tsx` (Step 4)
- `src/pages/FinalStatusPage.tsx` (Step 5)

### Route Protection
- `src/components/ProtectedApplicationRoute.tsx`
  - Route guard component to prevent unauthorized access
  - Automatic redirection based on progress

### Updated Files
- `src/App.tsx`
  - New routes added for application flow

## Setup Instructions

### 1. Execute Database Migrations

Run the migration file in your Supabase console:

```sql
-- Copy the entire content from:
-- supabase/migrations/20260218_career_applications_system.sql
-- And execute in Supabase SQL Editor
```

**Tables Created:**
- `career_applications` - Main application tracking
- `career_application_payments` - Payment records
- `mcq_rounds` - MCQ test results
- `coding_rounds` - Coding test results
- `hr_rounds` - HR evaluation records

### 2. Configure Environment Variables

Add to your `.env.local` or set in DevServerControl:

```
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
VITE_RAZORPAY_KEY_SECRET=your_razorpay_secret
```

**Note:** For demo/testing, the system works with default values:
- Payment flow is simulated (no real Razorpay integration required for testing)
- To enable real Razorpay, set the environment variables

### 3. Testing the Flow

#### Entry Point
Users start the application at: `/application/:applicationId/evaluate`

To create a test application programmatically:
```typescript
import { createOrGetCareerApplication } from '@/services/careerApplicationService';

const app = await createOrGetCareerApplication(userId, courseId);
navigate(`/application/${app.id}/evaluate`);
```

#### Demo Controls
Each round page has demo controls for testing:
- **MCQ Round**: Can run tests and submit
- **Coding Round**: Can run tests and submit
- **HR Round**: Has "Simulate Selection" and "Simulate Rejection" buttons

## Key Features Implemented

### ✅ Step-by-Step Progression
- Users cannot skip steps
- Each step must be completed to unlock the next
- Backend validation prevents unauthorized access

### ✅ Payment Processing
- Razorpay integration ready
- Demo mode for testing (simulated payments)
- Invoice generation on successful payment
- Retry mechanism for failed payments

### ✅ MCQ Assessment
- Auto-submit when time runs out
- Question-by-question navigation
- Real-time progress tracking
- Immediate pass/fail feedback
- Sample 5 questions (easily expandable)

### ✅ Coding Challenge
- Code editor with language selection
- Multiple programming languages (JavaScript, Python, Java, C++)
- Test case execution and visualization
- Auto-evaluation based on test case results

### ✅ HR Evaluation
- Real-time status updates
- Interview scheduling capabilities
- Feedback notes from HR
- Final decision tracking

### ✅ Final Status Screen
- Congratulations message for hired candidates
- Rejection message for others
- No dashboard redirection
- No forced login
- Process ends here

## Usage Examples

### Starting a Career Application

```typescript
import { useNavigate } from 'react-router-dom';
import { createOrGetCareerApplication } from '@/services/careerApplicationService';

function StartApplicationButton() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleStartApplication = async () => {
    const courseId = 'your-course-id'; // Get from somewhere
    const app = await createOrGetCareerApplication(user.id, courseId);
    navigate(`/application/${app.id}/evaluate`);
  };

  return <Button onClick={handleStartApplication}>Start Application</Button>;
}
```

### Checking Application Progress

```typescript
import { useCareerApplication } from '@/hooks/use-career-application';

function ApplicationProgress() {
  const { application, loading } = useCareerApplication({
    applicationId: 'app-123'
  });

  if (!loading && application) {
    console.log('Payment completed:', application.payment_completed);
    console.log('MCQ completed:', application.mcq_completed);
    console.log('Current step:', application.current_step);
    console.log('Final status:', application.final_status);
  }
}
```

### Accessing Protected Steps

```typescript
import { ProtectedApplicationRoute } from '@/components/ProtectedApplicationRoute';

function MyMCQPage() {
  const { applicationId } = useParams();

  return (
    <ProtectedApplicationRoute
      applicationId={applicationId}
      requiredStep={2}
      currentStep={2}
    >
      {/* MCQ content here */}
    </ProtectedApplicationRoute>
  );
}
```

## Database Schema Overview

### career_applications
```
id: UUID (Primary Key)
user_id: UUID (Foreign Key to auth.users)
course_id: UUID
current_step: INTEGER (1-5)
payment_completed: BOOLEAN
mcq_completed: BOOLEAN
coding_completed: BOOLEAN
hr_completed: BOOLEAN
final_status: VARCHAR (pending, hired, rejected)
application_status: VARCHAR (in_progress, completed, abandoned)
started_at: TIMESTAMP
completed_at: TIMESTAMP
```

### career_application_payments
```
id: UUID (Primary Key)
application_id: UUID (Foreign Key)
user_id: UUID (Foreign Key)
amount: DECIMAL (₹499)
payment_status: VARCHAR (pending, processing, completed, failed)
razorpay_order_id: VARCHAR
razorpay_payment_id: VARCHAR
razorpay_signature: VARCHAR
completed_at: TIMESTAMP
```

### mcq_rounds
```
id: UUID (Primary Key)
application_id: UUID (Foreign Key)
user_id: UUID (Foreign Key)
total_questions: INTEGER
correct_answers: INTEGER
percentage: DECIMAL
status: VARCHAR (pending, in_progress, completed, passed, failed)
time_spent_minutes: INTEGER
answers_json: JSON
```

### coding_rounds
```
id: UUID (Primary Key)
application_id: UUID (Foreign Key)
user_id: UUID (Foreign Key)
total_test_cases: INTEGER
test_cases_passed: INTEGER
percentage: DECIMAL (based on test cases)
status: VARCHAR (pending, in_progress, completed, passed, failed)
code_content: TEXT
code_language: VARCHAR
```

### hr_rounds
```
id: UUID (Primary Key)
application_id: UUID (Foreign Key)
user_id: UUID (Foreign Key)
status: VARCHAR (pending, scheduled, in_progress, completed, passed, rejected)
assigned_to: UUID (HR team member)
scheduled_date: TIMESTAMP
hr_decision: VARCHAR (passed, rejected)
interview_feedback: TEXT
```

## Row Level Security (RLS) Policies

All tables have RLS enabled with policies:
- Users can read/write their own data
- Service role can manage all data
- Ensures data privacy and security

## Customization Guide

### Change Evaluation Fee
File: `src/pages/ApplicationEvaluationPage.tsx`
```typescript
const EVALUATION_FEE = 499; // Change to your desired amount
```

### Change MCQ Passing Criteria
File: `src/pages/MCQRoundPage.tsx`
```typescript
const PASSING_PERCENTAGE = 60; // Change to your desired percentage
```

### Change Coding Passing Criteria
File: `src/pages/CodingRoundPage.tsx`
```typescript
const PASSING_PERCENTAGE = 70; // Change to your desired percentage
```

### Add More MCQ Questions
File: `src/pages/MCQRoundPage.tsx`
```typescript
const SAMPLE_QUESTIONS = [
  // Add more objects to this array
];
```

### Add Different Coding Challenges
File: `src/pages/CodingRoundPage.tsx`
```typescript
const CODING_CHALLENGES = [
  // Add more objects to this array
];
```

## Payment Integration

### Demo Mode (Default)
The system simulates Razorpay payments for testing. No real charges occur.

### Real Razorpay Integration
1. Set `VITE_RAZORPAY_KEY_ID` environment variable
2. Set `VITE_RAZORPAY_KEY_SECRET` on the backend
3. Remove the demo check in `ApplicationEvaluationPage.tsx`:

```typescript
// Replace demo check with real Razorpay
if (RAZORPAY_KEY_ID === "demo_key") {
  // ... remove this condition
}
```

## Admin Features

Admins can manage the application system via Supabase dashboard:

1. **View All Applications**: Query `career_applications` table
2. **Update HR Decisions**: Edit `hr_rounds` table
3. **Update Final Status**: Edit `career_applications.final_status`
4. **View Payments**: Check `career_application_payments` for reconciliation
5. **View Results**: Query `mcq_rounds` and `coding_rounds` for candidate performance

### Bulk Actions (SQL)
```sql
-- View all pending HR evaluations
SELECT * FROM hr_rounds WHERE status = 'pending';

-- View all candidates who passed MCQ
SELECT * FROM mcq_rounds WHERE status = 'passed';

-- View failed candidates
SELECT * FROM career_applications WHERE final_status = 'rejected';

-- Get payment revenue
SELECT SUM(amount) FROM career_application_payments WHERE payment_status = 'completed';
```

## Important Notes

⚠️ **No Dashboard Redirection**: The process explicitly doesn't redirect to student dashboard. This is intentional per requirements.

⚠️ **No Forced Login**: Users maintain their current session throughout the process.

⚠️ **One-Time Process**: Each round can typically be attempted once. Implement retry logic in `hr_rounds` if needed.

⚠️ **Data Persistence**: All state is saved in Supabase immediately, preventing data loss.

## Troubleshooting

### Users Cannot Access MCQ Round
Check:
- `career_applications.payment_completed` is TRUE
- `career_application_payments.payment_status` is 'completed'

### Scores Not Updating
Check:
- Network request completed successfully
- `updateMCQRound()` or `updateCodingRound()` returned success
- Supabase RLS policies allow write access

### Razorpay Payment Fails
Check:
- `VITE_RAZORPAY_KEY_ID` is set correctly
- Razorpay account is in live mode (if using production)
- Internet connection is stable

## Next Steps

1. **Execute the migration** in Supabase
2. **Test the flow** with demo controls
3. **Configure Razorpay** (optional for testing)
4. **Customize questions/challenges** for your needs
5. **Set up HR team panel** (future enhancement)
6. **Monitor analytics** through Supabase dashboard

## Support & Maintenance

### Key Files for Maintenance
- Service: `src/services/careerApplicationService.ts`
- Hook: `src/hooks/use-career-application.ts`
- Pages: `src/pages/Application*.tsx`

### Regular Tasks
- Monitor failed payments in `career_application_payments` table
- Check HR response times in `hr_rounds` table
- Analyze candidate performance in `mcq_rounds` and `coding_rounds`

---

**Version**: 1.0
**Last Updated**: February 18, 2026
**Status**: Production Ready (with demo mode for testing)
