-- Create career_applications table to track overall application progress
CREATE TABLE IF NOT EXISTS career_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL,
  
  -- Current step tracking (1: Payment, 2: MCQ, 3: Coding, 4: HR, 5: Final)
  current_step INTEGER NOT NULL DEFAULT 1,
  
  -- Step completion status
  payment_completed BOOLEAN DEFAULT FALSE,
  payment_completed_at TIMESTAMP WITH TIME ZONE,
  
  mcq_completed BOOLEAN DEFAULT FALSE,
  mcq_completed_at TIMESTAMP WITH TIME ZONE,
  
  coding_completed BOOLEAN DEFAULT FALSE,
  coding_completed_at TIMESTAMP WITH TIME ZONE,
  
  hr_completed BOOLEAN DEFAULT FALSE,
  hr_completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Final status
  final_status VARCHAR(50) DEFAULT 'pending', -- pending, hired, rejected
  final_status_updated_at TIMESTAMP WITH TIME ZONE,
  
  -- Application metadata
  application_status VARCHAR(50) DEFAULT 'in_progress', -- in_progress, completed, abandoned
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_final_status CHECK (final_status IN ('pending', 'hired', 'rejected')),
  CONSTRAINT valid_application_status CHECK (application_status IN ('in_progress', 'completed', 'abandoned')),
  CONSTRAINT valid_step CHECK (current_step >= 1 AND current_step <= 5)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_career_applications_user_id ON career_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_career_applications_course_id ON career_applications(course_id);
CREATE INDEX IF NOT EXISTS idx_career_applications_user_course ON career_applications(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_career_applications_status ON career_applications(application_status);

-- Enable RLS on career_applications
ALTER TABLE career_applications ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own applications
CREATE POLICY "Users can read their own applications" ON career_applications
  FOR SELECT USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own applications
CREATE POLICY "Users can create applications" ON career_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own applications
CREATE POLICY "Users can update their own applications" ON career_applications
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow service role to manage all applications
CREATE POLICY "Service role can manage all applications" ON career_applications
  FOR ALL USING (true);


-- Create career_application_payments table
CREATE TABLE IF NOT EXISTS career_application_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES career_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Payment details
  amount DECIMAL(10, 2) NOT NULL DEFAULT 499.00,
  currency VARCHAR(3) DEFAULT 'INR',
  
  -- Razorpay integration
  razorpay_order_id VARCHAR(255),
  razorpay_payment_id VARCHAR(255),
  razorpay_signature VARCHAR(255),
  
  -- Payment status
  payment_status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
  payment_method VARCHAR(50), -- card, upi, netbanking, etc.
  
  attempted_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  failed_reason TEXT,
  
  -- Invoice details
  invoice_url VARCHAR(500),
  invoice_generated_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_payment_status CHECK (payment_status IN ('pending', 'processing', 'completed', 'failed')),
  CONSTRAINT valid_amount CHECK (amount > 0)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_career_application_payments_application_id ON career_application_payments(application_id);
CREATE INDEX IF NOT EXISTS idx_career_application_payments_user_id ON career_application_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_career_application_payments_status ON career_application_payments(payment_status);

-- Enable RLS on career_application_payments
ALTER TABLE career_application_payments ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own payments
CREATE POLICY "Users can read their own payments" ON career_application_payments
  FOR SELECT USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own payments
CREATE POLICY "Users can create payments" ON career_application_payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow service role to manage all payments
CREATE POLICY "Service role can manage all payments" ON career_application_payments
  FOR ALL USING (true);


-- Create mcq_rounds table
CREATE TABLE IF NOT EXISTS mcq_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES career_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Test details
  total_questions INTEGER,
  total_marks INTEGER,
  
  -- Performance metrics
  attempted INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  wrong_answers INTEGER DEFAULT 0,
  unattempted INTEGER DEFAULT 0,
  
  score DECIMAL(5, 2) DEFAULT 0,
  percentage DECIMAL(5, 2) DEFAULT 0,
  
  -- Passing criteria: minimum 60%
  passing_percentage INTEGER DEFAULT 60,
  status VARCHAR(50) DEFAULT 'pending', -- pending, in_progress, completed, passed, failed
  
  -- Time tracking
  time_limit_minutes INTEGER DEFAULT 60,
  time_spent_minutes INTEGER,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Detailed answers (JSON for flexibility)
  answers_json JSON,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_status CHECK (status IN ('pending', 'in_progress', 'completed', 'passed', 'failed')),
  CONSTRAINT valid_percentage CHECK (percentage >= 0 AND percentage <= 100)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_mcq_rounds_application_id ON mcq_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_mcq_rounds_user_id ON mcq_rounds(user_id);
CREATE INDEX IF NOT EXISTS idx_mcq_rounds_status ON mcq_rounds(status);

-- Enable RLS on mcq_rounds
ALTER TABLE mcq_rounds ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own rounds
CREATE POLICY "Users can read their own mcq rounds" ON mcq_rounds
  FOR SELECT USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own rounds
CREATE POLICY "Users can create mcq rounds" ON mcq_rounds
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own rounds
CREATE POLICY "Users can update their own mcq rounds" ON mcq_rounds
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow service role to manage all rounds
CREATE POLICY "Service role can manage all mcq rounds" ON mcq_rounds
  FOR ALL USING (true);


-- Create coding_rounds table
CREATE TABLE IF NOT EXISTS coding_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES career_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Test details
  total_test_cases INTEGER,
  
  -- Performance metrics
  test_cases_passed INTEGER DEFAULT 0,
  test_cases_failed INTEGER DEFAULT 0,
  test_cases_skipped INTEGER DEFAULT 0,
  
  score DECIMAL(5, 2) DEFAULT 0,
  percentage DECIMAL(5, 2) DEFAULT 0, -- percentage of test cases passed
  
  -- Passing criteria: minimum 70% test cases passed
  passing_percentage INTEGER DEFAULT 70,
  status VARCHAR(50) DEFAULT 'pending', -- pending, in_progress, completed, passed, failed
  
  -- Time tracking
  time_limit_minutes INTEGER DEFAULT 120,
  time_spent_minutes INTEGER,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Code submission
  code_language VARCHAR(50),
  code_content TEXT,
  
  -- Evaluation details
  compilation_status VARCHAR(50), -- success, failure
  compilation_error TEXT,
  execution_output JSON,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_status CHECK (status IN ('pending', 'in_progress', 'completed', 'passed', 'failed')),
  CONSTRAINT valid_percentage CHECK (percentage >= 0 AND percentage <= 100)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_coding_rounds_application_id ON coding_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_coding_rounds_user_id ON coding_rounds(user_id);
CREATE INDEX IF NOT EXISTS idx_coding_rounds_status ON coding_rounds(status);

-- Enable RLS on coding_rounds
ALTER TABLE coding_rounds ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own rounds
CREATE POLICY "Users can read their own coding rounds" ON coding_rounds
  FOR SELECT USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own rounds
CREATE POLICY "Users can create coding rounds" ON coding_rounds
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own rounds
CREATE POLICY "Users can update their own coding rounds" ON coding_rounds
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow service role to manage all rounds
CREATE POLICY "Service role can manage all coding rounds" ON coding_rounds
  FOR ALL USING (true);


-- Create hr_rounds table
CREATE TABLE IF NOT EXISTS hr_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES career_applications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- HR evaluation status
  status VARCHAR(50) DEFAULT 'pending', -- pending, scheduled, in_progress, completed, passed, rejected
  
  -- HR details
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP WITH TIME ZONE,
  
  -- Interview scheduling
  scheduled_date TIMESTAMP WITH TIME ZONE,
  scheduled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Interview details
  interview_notes TEXT,
  interview_feedback TEXT,
  
  -- Final decision
  hr_decision VARCHAR(50), -- passed, rejected
  decision_reason TEXT,
  evaluated_at TIMESTAMP WITH TIME ZONE,
  evaluated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_status CHECK (status IN ('pending', 'scheduled', 'in_progress', 'completed', 'passed', 'rejected')),
  CONSTRAINT valid_hr_decision CHECK (hr_decision IS NULL OR hr_decision IN ('passed', 'rejected'))
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_hr_rounds_application_id ON hr_rounds(application_id);
CREATE INDEX IF NOT EXISTS idx_hr_rounds_user_id ON hr_rounds(user_id);
CREATE INDEX IF NOT EXISTS idx_hr_rounds_status ON hr_rounds(status);
CREATE INDEX IF NOT EXISTS idx_hr_rounds_assigned_to ON hr_rounds(assigned_to);

-- Enable RLS on hr_rounds
ALTER TABLE hr_rounds ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their own rounds
CREATE POLICY "Users can read their own hr rounds" ON hr_rounds
  FOR SELECT USING (auth.uid() = user_id);

-- Allow authenticated users to insert their own rounds
CREATE POLICY "Users can create hr rounds" ON hr_rounds
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own rounds
CREATE POLICY "Users can update their own hr rounds" ON hr_rounds
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow service role to manage all rounds
CREATE POLICY "Service role can manage all hr rounds" ON hr_rounds
  FOR ALL USING (true);
