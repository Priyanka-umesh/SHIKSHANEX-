import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  AlertTriangle,
  Play,
  Copy,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useCareerApplication } from "@/hooks/use-career-application";
import { updateCodingRound } from "@/services/careerApplicationService";

// Sample coding challenges
const CODING_CHALLENGES = [
  {
    id: 1,
    title: "Two Sum Problem",
    description:
      "Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target. You may assume each input has exactly one solution, and you cannot use the same element twice.",
    difficulty: "Easy",
    boilerplate: `function twoSum(nums, target) {
  // Write your solution here
  
  return [0, 1]; // Replace with your answer
}`,
    testCases: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        expected: "[0, 1]",
        explanation: "nums[0] + nums[1] == 9, return [0, 1]",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        expected: "[1, 2]",
        explanation: "nums[1] + nums[2] == 6, return [1, 2]",
      },
      {
        input: "nums = [3, 3], target = 6",
        expected: "[0, 1]",
        explanation: "nums[0] + nums[1] == 6, return [0, 1]",
      },
    ],
    constraints: [
      "2 <= nums.length <= 104",
      "-109 <= nums[i] <= 109",
      "-109 <= target <= 109",
    ],
  },
];

const TIME_LIMIT_MINUTES = 120;
const PASSING_PERCENTAGE = 70;

export default function CodingRoundPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const {
    application,
    codingRound,
    loading,
    error: appError,
    completeCoding,
  } = useCareerApplication({
    applicationId,
  });

  const [selectedLanguage, setSelectedLanguage] = useState("javascript");
  const [code, setCode] = useState(CODING_CHALLENGES[0].boilerplate);
  const [timeRemaining, setTimeRemaining] = useState(TIME_LIMIT_MINUTES * 60);
  const [testStarted, setTestStarted] = useState(false);
  const [testResults, setTestResults] = useState<Array<{
    testCaseIndex: number;
    passed: boolean;
    output: string;
  }> | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prevent navigation if test is in progress
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (testStarted && !testResults) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [testStarted, testResults]);

  // Timer effect
  useEffect(() => {
    if (!testStarted || testResults) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Auto-submit when time runs out
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [testStarted, testResults]);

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
            <p className="text-muted-foreground">Loading Coding Round...</p>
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
                  {appError || "Failed to load Coding Round. Please try again."}
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Check if user can access coding round
  if (!application.mcq_completed) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  You must pass the MCQ Round before accessing the Coding Round.
                </AlertDescription>
              </Alert>
              <Button
                className="mt-4"
                onClick={() => navigate(`/application/${application.id}/mcq`)}
              >
                Back to MCQ Round
              </Button>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleRunTests = async () => {
    setIsRunning(true);
    try {
      // Simulate test execution
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Simulate results - random pass/fail for demo
      const results = CODING_CHALLENGES[0].testCases.map((_, idx) => ({
        testCaseIndex: idx,
        passed: Math.random() > 0.3, // 70% pass rate for demo
        output: Math.random() > 0.3 ? "Passed" : "Failed",
      }));

      setTestResults(results);
      toast({
        title: "Tests Executed",
        description: `${results.filter((r) => r.passed).length}/${results.length} test cases passed`,
      });
    } catch (err) {
      console.error("Error running tests:", err);
      toast({
        title: "Error",
        description: "Failed to execute tests",
        variant: "destructive",
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitTest = async () => {
    setIsSubmitting(true);
    try {
      if (!testResults) {
        throw new Error("Please run tests first");
      }

      const passedTests = testResults.filter((r) => r.passed).length;
      const percentage = (passedTests / testResults.length) * 100;

      // Update coding round in database
      if (codingRound) {
        const success = await updateCodingRound(codingRound.id, {
          total_test_cases: testResults.length,
          test_cases_passed: passedTests,
          test_cases_failed: testResults.length - passedTests,
          percentage,
          status: percentage >= PASSING_PERCENTAGE ? "passed" : "failed",
          code_language: selectedLanguage,
          code_content: code,
          completed_at: new Date().toISOString(),
          time_spent_minutes: Math.round(
            (TIME_LIMIT_MINUTES * 60 - timeRemaining) / 60
          ),
        } as any);

        if (!success) {
          throw new Error("Failed to save coding results");
        }

        // Move to next step if passed
        if (percentage >= PASSING_PERCENTAGE) {
          await completeCoding();
          setTimeout(() => {
            navigate(`/application/${application.id}/hr`);
          }, 1500);
        }
      }

      toast({
        title: "Code Submitted!",
        description: `${passedTests}/${testResults.length} test cases passed`,
      });
    } catch (err) {
      console.error("Error submitting code:", err);
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Failed to submit code",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show results screen
  if (testResults) {
    const passedTests = testResults.filter((r) => r.passed).length;
    const percentage = (passedTests / testResults.length) * 100;
    const passed = percentage >= PASSING_PERCENTAGE;

    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-8 border-b bg-card">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              <h3 className="font-heading text-lg font-bold text-foreground">
                Step 3 of 5: Coding Round Results
              </h3>
              <Progress value={60} className="mt-4 h-2" />
            </div>
          </div>
        </section>

        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Card className="p-8 text-center">
                <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 ${
                  passed
                    ? "bg-green-100"
                    : "bg-red-100"
                }`}>
                  {passed ? (
                    <CheckCircle2 className="h-10 w-10 text-green-600" />
                  ) : (
                    <AlertCircle className="h-10 w-10 text-red-600" />
                  )}
                </div>

                <h2 className="font-heading text-2xl font-bold text-foreground mb-4">
                  {passed
                    ? "🎉 Excellent Work!"
                    : "Unfortunately, you did not clear this round."}
                </h2>

                <div className="bg-muted/30 rounded-xl p-6 mb-6">
                  <p className="text-muted-foreground mb-4">Test Cases Passed</p>
                  <div className="text-4xl font-bold text-primary mb-2">
                    {percentage.toFixed(1)}%
                  </div>
                  <p className="text-lg text-foreground">
                    {passedTests} out of {testResults.length} test cases passed
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Passing score: {PASSING_PERCENTAGE}%
                  </p>
                </div>

                {/* Test Case Details */}
                <div className="text-left mb-6">
                  <h4 className="font-semibold text-foreground mb-3">
                    Test Case Results
                  </h4>
                  <div className="space-y-2">
                    {testResults.map((result, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                      >
                        <span className="text-sm text-foreground">
                          Test Case {result.testCaseIndex + 1}
                        </span>
                        {result.passed ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-red-600" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {passed ? (
                  <>
                    <Alert className="mb-6 border-green-200 bg-green-50">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        You have qualified for the HR Round. You will be redirected
                        shortly...
                      </AlertDescription>
                    </Alert>
                    <Button
                      size="lg"
                      variant="hero"
                      className="w-full"
                      onClick={() =>
                        navigate(`/application/${application.id}/hr`)
                      }
                    >
                      Proceed to HR Round
                      <ChevronRight className="h-5 w-5 ml-2" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Alert variant="destructive" className="mb-6">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        You did not meet the passing criteria of {PASSING_PERCENTAGE}%.
                        Unfortunately, the process ends here.
                      </AlertDescription>
                    </Alert>
                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate("/careers")}
                    >
                      Return to Careers
                    </Button>
                  </>
                )}
              </Card>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    );
  }

  const challenge = CODING_CHALLENGES[0];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header with Timer */}
      <div className="sticky top-0 z-40 bg-card border-b">
        <div className="container py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div>
              <h3 className="font-heading text-lg font-bold text-foreground">
                Step 3 of 5: Coding Challenge
              </h3>
              <p className="text-sm text-muted-foreground">{challenge.title}</p>
            </div>
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold ${
                timeRemaining < 600
                  ? "bg-red-100 text-red-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              <Clock className="h-5 w-5" />
              {formatTime(timeRemaining)}
            </div>
          </div>
        </div>
      </div>

      <section className="py-12 lg:py-16">
        <div className="container">
          <div className="max-w-6xl mx-auto">
            {!testStarted ? (
              <Card className="p-8">
                <h2 className="font-heading text-2xl font-bold text-foreground mb-6">
                  Coding Round Instructions
                </h2>
                <div className="space-y-4 mb-6 text-foreground">
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">
                        Problem: {challenge.title}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Difficulty: {challenge.difficulty}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">
                        Time Limit: {TIME_LIMIT_MINUTES} minutes
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Timer will start when you begin
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">
                        Passing Score: {PASSING_PERCENTAGE}% Test Cases
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {challenge.testCases.length} test cases to pass
                      </p>
                    </div>
                  </div>
                </div>

                <Alert className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Write clean, efficient code. Auto-evaluation of test cases will
                    be performed.
                  </AlertDescription>
                </Alert>

                <Button
                  size="lg"
                  variant="hero"
                  className="w-full"
                  onClick={() => setTestStarted(true)}
                >
                  Start Coding <ChevronRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-300px)]">
                {/* Problem Statement */}
                <div className="flex flex-col">
                  <Card className="p-6 flex-1 overflow-auto">
                    <h3 className="font-heading text-xl font-bold text-foreground mb-4">
                      {challenge.title}
                    </h3>

                    <div className="mb-6">
                      <p className="text-foreground mb-4">
                        {challenge.description}
                      </p>

                      {challenge.constraints.length > 0 && (
                        <div>
                          <p className="font-semibold text-foreground mb-2">
                            Constraints:
                          </p>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                            {challenge.constraints.map((constraint, idx) => (
                              <li key={idx}>{constraint}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Test Cases */}
                    <div>
                      <p className="font-semibold text-foreground mb-3">
                        Example Test Cases:
                      </p>
                      <div className="space-y-3">
                        {challenge.testCases.map((testCase, idx) => (
                          <div
                            key={idx}
                            className="bg-muted/30 rounded-lg p-4 text-sm"
                          >
                            <p className="text-foreground mb-2">
                              <strong>Example {idx + 1}:</strong>
                            </p>
                            <p className="font-mono text-xs text-muted-foreground mb-2">
                              Input: {testCase.input}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground mb-2">
                              Output: {testCase.expected}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Explanation: {testCase.explanation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Code Editor */}
                <div className="flex flex-col gap-4">
                  {/* Language Selector */}
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-semibold text-foreground">
                      Language:
                    </label>
                    <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="javascript">JavaScript</SelectItem>
                        <SelectItem value="python">Python</SelectItem>
                        <SelectItem value="java">Java</SelectItem>
                        <SelectItem value="cpp">C++</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Code Editor */}
                  <Card className="p-4 flex-1 flex flex-col">
                    <Textarea
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="flex-1 font-mono text-sm resize-none"
                      placeholder="Write your code here..."
                    />
                  </Card>

                  {/* Run and Submit Buttons */}
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={handleRunTests}
                      disabled={isRunning}
                      className="flex-1"
                    >
                      {isRunning ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Running...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Run Tests
                        </>
                      )}
                    </Button>
                    <Button
                      variant="hero"
                      onClick={handleSubmitTest}
                      disabled={!testResults || isSubmitting}
                      className="flex-1"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Submit Code
                          <ChevronRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
