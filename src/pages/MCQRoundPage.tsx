import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Clock,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useCareerApplication } from "@/hooks/use-career-application";
import { updateMCQRound } from "@/services/careerApplicationService";

// Sample MCQ questions for demo
const SAMPLE_QUESTIONS = [
  {
    id: 1,
    question: "What is the time complexity of binary search?",
    options: ["O(n)", "O(log n)", "O(n²)", "O(2^n)"],
    correctAnswer: 1,
    category: "Data Structures",
  },
  {
    id: 2,
    question:
      "Which data structure uses LIFO (Last In First Out) principle?",
    options: ["Queue", "Stack", "Array", "LinkedList"],
    correctAnswer: 1,
    category: "Data Structures",
  },
  {
    id: 3,
    question:
      "What is the primary purpose of a database index?",
    options: [
      "To increase storage space",
      "To increase query performance",
      "To enforce data integrity",
      "To create backups",
    ],
    correctAnswer: 1,
    category: "Database",
  },
  {
    id: 4,
    question: "Which of the following is a NoSQL database?",
    options: ["MySQL", "PostgreSQL", "MongoDB", "Oracle"],
    correctAnswer: 2,
    category: "Database",
  },
  {
    id: 5,
    question:
      "What does REST stand for?",
    options: [
      "Representational State Transfer",
      "Remote Execution Service Technology",
      "Reliable Enterprise System Tool",
      "Resource Exchange Service Token",
    ],
    correctAnswer: 0,
    category: "Web Development",
  },
];

const TIME_LIMIT_MINUTES = 60;
const PASSING_PERCENTAGE = 60;

interface MCQAnswer {
  questionId: number;
  selectedAnswer: number | null;
}

export default function MCQRoundPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const {
    application,
    mcqRound,
    loading,
    error: appError,
    completeMCQ,
  } = useCareerApplication({
    applicationId,
  });

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<MCQAnswer[]>(
    SAMPLE_QUESTIONS.map((q) => ({
      questionId: q.id,
      selectedAnswer: null,
    }))
  );
  const [timeRemaining, setTimeRemaining] = useState(TIME_LIMIT_MINUTES * 60); // in seconds
  const [testStarted, setTestStarted] = useState(false);
  const [testSubmitted, setTestSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prevent navigation if test is in progress
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (testStarted && !testSubmitted) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [testStarted, testSubmitted]);

  // Timer effect
  useEffect(() => {
    if (!testStarted || testSubmitted) return;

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
  }, [testStarted, testSubmitted]);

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
            <p className="text-muted-foreground">Loading MCQ Round...</p>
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
                  {appError || "Failed to load MCQ Round. Please try again."}
                </AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  // Check if user can access MCQ round
  if (!application.payment_completed) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="max-w-2xl mx-auto">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  You must complete the payment before accessing the MCQ Round.
                  Please go back to the payment page.
                </AlertDescription>
              </Alert>
              <Button
                className="mt-4"
                onClick={() => navigate(`/application/${application.id}/evaluate`)}
              >
                Back to Payment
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

  const calculateScore = () => {
    let correct = 0;
    answers.forEach((answer) => {
      const question = SAMPLE_QUESTIONS.find(
        (q) => q.id === answer.questionId
      );
      if (
        question &&
        answer.selectedAnswer === question.correctAnswer
      ) {
        correct++;
      }
    });
    return {
      correct,
      total: SAMPLE_QUESTIONS.length,
      percentage: (correct / SAMPLE_QUESTIONS.length) * 100,
    };
  };

  const handleSelectAnswer = (answerIndex: number) => {
    const updatedAnswers = [...answers];
    updatedAnswers[currentQuestion].selectedAnswer = answerIndex;
    setAnswers(updatedAnswers);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < SAMPLE_QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmitTest = async () => {
    setIsSubmitting(true);
    try {
      const score = calculateScore();

      // Update MCQ round in database
      if (mcqRound) {
        const success = await updateMCQRound(mcqRound.id, {
          total_questions: SAMPLE_QUESTIONS.length,
          correct_answers: score.correct,
          wrong_answers: score.total - score.correct,
          unattempted: answers.filter((a) => a.selectedAnswer === null).length,
          score: score.correct,
          percentage: score.percentage,
          status: score.percentage >= PASSING_PERCENTAGE ? "passed" : "failed",
          completed_at: new Date().toISOString(),
          time_spent_minutes: Math.round(
            (TIME_LIMIT_MINUTES * 60 - timeRemaining) / 60
          ),
        } as any);

        if (!success) {
          throw new Error("Failed to save MCQ results");
        }

        // Move to next step if passed
        if (score.percentage >= PASSING_PERCENTAGE) {
          await completeMCQ();
        }
      }

      setTestSubmitted(true);
      toast({
        title: "Test Submitted!",
        description: `Your score: ${score.correct}/${score.total} (${score.percentage.toFixed(1)}%)`,
      });
    } catch (err) {
      console.error("Error submitting test:", err);
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Failed to submit test",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show results screen
  if (testSubmitted) {
    const score = calculateScore();
    const passed = score.percentage >= PASSING_PERCENTAGE;

    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <section className="py-8 border-b bg-card">
          <div className="container">
            <div className="max-w-3xl mx-auto">
              <h3 className="font-heading text-lg font-bold text-foreground">
                Step 2 of 5: MCQ Round Results
              </h3>
              <Progress value={40} className="mt-4 h-2" />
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
                    ? "🎉 Congratulations!"
                    : "Unfortunately, you did not clear this round."}
                </h2>

                <div className="bg-muted/30 rounded-xl p-6 mb-6">
                  <p className="text-muted-foreground mb-4">Your Score</p>
                  <div className="text-4xl font-bold text-primary mb-2">
                    {score.percentage.toFixed(1)}%
                  </div>
                  <p className="text-lg text-foreground">
                    {score.correct} out of {score.total} questions correct
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Passing score: {PASSING_PERCENTAGE}%
                  </p>
                </div>

                {passed ? (
                  <>
                    <Alert className="mb-6 border-green-200 bg-green-50">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        You have qualified for the Coding Round. You will be
                        redirected shortly...
                      </AlertDescription>
                    </Alert>
                    <Button
                      size="lg"
                      variant="hero"
                      className="w-full"
                      onClick={() =>
                        navigate(`/application/${application.id}/coding`)
                      }
                    >
                      Proceed to Coding Round
                      <ChevronRight className="h-5 w-5 ml-2" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Alert variant="destructive" className="mb-6">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        You did not meet the passing criteria of {PASSING_PERCENTAGE}%.
                        Unfortunately, the process ends here. You may reapply later.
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

  const question = SAMPLE_QUESTIONS[currentQuestion];
  const currentAnswer = answers[currentQuestion];
  const answeredQuestions = answers.filter(
    (a) => a.selectedAnswer !== null
  ).length;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header with Timer */}
      <div className="sticky top-0 z-40 bg-card border-b">
        <div className="container py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div>
              <h3 className="font-heading text-lg font-bold text-foreground">
                Step 2 of 5: MCQ Assessment
              </h3>
              <p className="text-sm text-muted-foreground">
                Question {currentQuestion + 1} of {SAMPLE_QUESTIONS.length}
              </p>
            </div>
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold ${
                timeRemaining < 300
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
          <div className="max-w-4xl mx-auto">
            {!testStarted ? (
              <Card className="p-8">
                <h2 className="font-heading text-2xl font-bold text-foreground mb-6">
                  MCQ Round Instructions
                </h2>
                <div className="space-y-4 mb-6 text-foreground">
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Total Questions: {SAMPLE_QUESTIONS.length}</p>
                      <p className="text-sm text-muted-foreground">
                        Answer all questions within the time limit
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
                        Timer will start when you begin the test
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">
                        Passing Score: {PASSING_PERCENTAGE}%
                      </p>
                      <p className="text-sm text-muted-foreground">
                        You need to score at least {PASSING_PERCENTAGE}% to proceed
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">One Attempt Only</p>
                      <p className="text-sm text-muted-foreground">
                        You cannot retake this test
                      </p>
                    </div>
                  </div>
                </div>

                <Alert className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Once you start, the timer cannot be paused. Make sure you
                    have a stable internet connection.
                  </AlertDescription>
                </Alert>

                <Button
                  size="lg"
                  variant="hero"
                  className="w-full"
                  onClick={() => setTestStarted(true)}
                >
                  Start Test <ChevronRight className="h-5 w-5 ml-2" />
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Main Question Area */}
                <div className="lg:col-span-3">
                  <Card className="p-8">
                    {/* Question */}
                    <div className="mb-8">
                      <div className="flex items-baseline gap-2 mb-4">
                        <span className="text-sm font-semibold text-primary">
                          Question {currentQuestion + 1}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({question.category})
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-foreground leading-relaxed">
                        {question.question}
                      </h3>
                    </div>

                    {/* Options */}
                    <div className="mb-8">
                      <RadioGroup
                        value={
                          currentAnswer.selectedAnswer !== null
                            ? currentAnswer.selectedAnswer.toString()
                            : ""
                        }
                        onValueChange={(value) =>
                          handleSelectAnswer(parseInt(value))
                        }
                      >
                        <div className="space-y-3">
                          {question.options.map((option, index) => (
                            <div key={index} className="flex items-center space-x-3">
                              <RadioGroupItem
                                value={index.toString()}
                                id={`option-${index}`}
                              />
                              <Label
                                htmlFor={`option-${index}`}
                                className="cursor-pointer flex-1 p-3 rounded-lg border border-transparent hover:border-primary hover:bg-primary/5 transition-colors"
                              >
                                {option}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </RadioGroup>
                    </div>

                    {/* Navigation */}
                    <div className="flex gap-4 pt-6 border-t">
                      <Button
                        variant="outline"
                        onClick={handlePreviousQuestion}
                        disabled={currentQuestion === 0}
                      >
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous
                      </Button>

                      {currentQuestion < SAMPLE_QUESTIONS.length - 1 ? (
                        <Button
                          onClick={handleNextQuestion}
                          className="ml-auto"
                        >
                          Next
                          <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                      ) : (
                        <Button
                          variant="hero"
                          onClick={handleSubmitTest}
                          disabled={isSubmitting}
                          className="ml-auto"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              Submit Test
                              <ChevronRight className="h-4 w-4 ml-2" />
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </Card>
                </div>

                {/* Sidebar - Question Overview */}
                <div>
                  <Card className="p-6 sticky top-32">
                    <h4 className="font-semibold text-foreground mb-4">
                      Progress
                    </h4>
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-muted-foreground mb-2">
                        <span>Answered</span>
                        <span>{answeredQuestions}/{SAMPLE_QUESTIONS.length}</span>
                      </div>
                      <Progress
                        value={
                          (answeredQuestions / SAMPLE_QUESTIONS.length) * 100
                        }
                        className="h-2"
                      />
                    </div>

                    <h4 className="font-semibold text-foreground mb-3 text-sm">
                      Questions
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {SAMPLE_QUESTIONS.map((q, idx) => (
                        <button
                          key={q.id}
                          onClick={() => setCurrentQuestion(idx)}
                          className={`aspect-square flex items-center justify-center rounded-lg font-semibold text-sm transition-colors ${
                            currentQuestion === idx
                              ? "bg-primary text-primary-foreground"
                              : answers[idx].selectedAnswer !== null
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-muted text-muted-foreground hover:bg-muted/80"
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  </Card>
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
