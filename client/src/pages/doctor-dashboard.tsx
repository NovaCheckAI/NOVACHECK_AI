import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { UserCheck, LogOut, FileText, Clock, CheckCircle, XCircle, AlertTriangle, Microscope, Heart, User, Calendar, ClipboardCheck } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";
import { useState } from "react";
import novaLabsLogo from "@assets/logo_1755673447596.png";
import { PortalLinks } from "@/components/portal-links";

export default function DoctorDashboard() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const { toast } = useToast();
  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [showApproval, setShowApproval] = useState(false);

  const currentDoctorId = localStorage.getItem('currentDoctorId') ?? '';

  const handleLogout = () => {
    localStorage.removeItem('currentDoctorId');
    localStorage.removeItem('doctorToken');
    setLocation('/');
  };

  // Fetch pending prescription reviews
  const { data: pendingReviews, isLoading: reviewsLoading, refetch } = useQuery({
    queryKey: ['/api/prescription-reviews/pending', currentDoctorId],
    queryFn: async () => {
      const response = await fetch(`/api/prescription-reviews/pending`);
      if (!response.ok) throw new Error('Failed to fetch reviews');
      return response.json();
    }
  });



  // Approve prescription mutation
  const approveMutation = useMutation({
    mutationFn: async ({ reviewId, notes, approvedMedications }: { reviewId: string, notes: string, approvedMedications?: any }) => {
      const response = await apiRequest("PUT", `/api/prescription-reviews/${reviewId}/approve`, {
        doctorNotes: notes,
        approvedMedications
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "E-Script Created & Sent",
        description: "Prescription approved and E-Script sent to patient and pharmacy."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/prescription-reviews/pending'] });
      setSelectedReview(null);
      setShowApproval(false);
      setDoctorNotes("");
    },
    onError: () => {
      toast({
        title: "Approval Failed",
        description: "Failed to approve prescription. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Reject prescription mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ reviewId, notes }: { reviewId: string, notes: string }) => {
      const response = await apiRequest("PUT", `/api/prescription-reviews/${reviewId}/reject`, {
        doctorNotes: notes
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Prescription Rejected",
        description: "The prescription has been rejected."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/prescription-reviews/pending'] });
      setSelectedReview(null);
      setDoctorNotes("");
    },
    onError: () => {
      toast({
        title: "Rejection Failed",
        description: "Failed to reject prescription. Please try again.",
        variant: "destructive"
      });
    }
  });

  const formatResult = (result: string) => {
    switch (result) {
      case 'positive':
        return { text: 'POSITIVE', color: 'text-red-600', bgColor: 'bg-red-100' };
      case 'negative':
        return { text: 'NEGATIVE', color: 'text-green-600', bgColor: 'bg-green-100' };
      case 'invalid':
        return { text: 'INVALID', color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
      default:
        return { text: 'NOT SET', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    }
  };

  const hasPositiveResults = (testResult: any) => {
    if (!testResult) return false;
    
    const stdResults = testResult.stdResults || {};
    const bloodResults = testResult.bloodResults || {};
    
    return Object.values(stdResults).some(result => result === 'positive') ||
           Object.values(bloodResults).some(result => result === 'positive');
  };

  const handleApprove = () => {
    if (!selectedReview) return;
    approveMutation.mutate({
      reviewId: selectedReview.id,
      notes: doctorNotes,
      approvedMedications: selectedReview.recommendedMedications
    });
  };

  const handleReject = () => {
    if (!selectedReview || !doctorNotes.trim()) {
      toast({
        title: "Rejection Notes Required",
        description: "Please provide notes explaining why this prescription is being rejected.",
        variant: "destructive"
      });
      return;
    }
    rejectMutation.mutate({
      reviewId: selectedReview.id,
      notes: doctorNotes
    });
  };

  if (reviewsLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Clock className="w-8 h-8 animate-spin mx-auto mb-4 text-nova-blue" />
          <p className="text-gray-600">Loading prescription reviews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-nova-blue text-white p-4 flex items-center justify-between">
        <div className="flex items-center">
          <img 
            src={novaLabsLogo} 
            alt="NovaLabs Dx"
            className="w-8 h-8 mr-3"
          />
          <h1 className="text-xl font-semibold">NovaLabs Dx Doctor Dashboard</h1>
        </div>
        <div className="flex items-center space-x-4">
          <LanguageSelector />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/doctor-scan-reviews')}
            className="text-white hover:bg-blue-600"
          >
            <ClipboardCheck className="w-4 h-4 mr-1" />
            Patient scan reviews
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-white hover:bg-blue-600"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-1" />
            Logout
          </Button>
        </div>
      </div>

      <div className="p-4 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 lg:mb-12">
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2 lg:mb-3">Doctor Dashboard</h1>
            <p className="text-gray-600 lg:text-lg">Review patient test results and create electronic prescriptions</p>
          </div>
          

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4 lg:gap-6 mb-8 lg:mb-12">
            <Card className="hover:shadow-lg transition-shadow duration-200">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center mb-4">
                  <Clock className="w-8 h-8 lg:w-10 lg:h-10 text-orange-500 mr-3" />
                  <div>
                    <h3 className="text-base lg:text-lg font-semibold">Pending Reviews</h3>
                    <p className="text-sm lg:text-base text-gray-600">
                      {pendingReviews?.filter((r: any) => r.status === 'pending').length || 0} awaiting review
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 text-xs lg:text-sm">
                  Requires Attention
                </Badge>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow duration-200">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center mb-4">
                  <CheckCircle className="w-8 h-8 lg:w-10 lg:h-10 text-green-500 mr-3" />
                  <div>
                    <h3 className="text-base lg:text-lg font-semibold">Approved Today</h3>
                    <p className="text-sm lg:text-base text-gray-600">
                      {pendingReviews?.filter((r: any) => 
                        r.status === 'approved' && 
                        new Date(r.reviewedAt).toDateString() === new Date().toDateString()
                      ).length || 0} prescriptions
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs lg:text-sm">
                  Completed
                </Badge>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow duration-200">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center mb-4">
                  <AlertTriangle className="w-8 h-8 lg:w-10 lg:h-10 text-red-500 mr-3" />
                  <div>
                    <h3 className="text-base lg:text-lg font-semibold">Urgent Cases</h3>
                    <p className="text-sm lg:text-base text-gray-600">
                      {pendingReviews?.filter((r: any) => 
                        r.priority === 'urgent' && r.status === 'pending'
                      ).length || 0} high priority
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs lg:text-sm">
                  High Priority
                </Badge>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow duration-200">
              <CardContent className="p-4 lg:p-6">
                <div className="flex items-center mb-4">
                  <FileText className="w-8 h-8 lg:w-10 lg:h-10 text-blue-500 mr-3" />
                  <div>
                    <h3 className="text-base lg:text-lg font-semibold">Total Records</h3>
                    <p className="text-sm lg:text-base text-gray-600">
                      {pendingReviews?.length || 0} total reviews
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs lg:text-sm">
                  All Reviews
                </Badge>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
            {/* Pending Reviews List */}
            <div className="lg:col-span-1 xl:col-span-2">
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
                <CardHeader>
                  <CardTitle className="flex items-center text-lg lg:text-xl">
                    <FileText className="w-5 h-5 lg:w-6 lg:h-6 mr-2 text-nova-blue" />
                    Pending Reviews
                  </CardTitle>
                </CardHeader>
                <CardContent className="max-h-96 lg:max-h-[500px] xl:max-h-[600px] overflow-y-auto">
                  {!pendingReviews || pendingReviews.length === 0 ? (
                    <div className="text-center py-16 text-gray-500">
                      <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium mb-2">No Pending Reviews</h3>
                      <p className="text-sm text-gray-400">Test results requiring review will appear here</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pendingReviews
                        .filter((review: any) => review.status === 'pending')
                        .map((review: any) => (
                        <div 
                          key={review.id} 
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedReview?.id === review.id 
                              ? 'border-nova-blue bg-blue-50' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedReview(review)}
                          data-testid={`review-card-${review.id}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <User className="w-4 h-4 text-gray-500" />
                                <span className="font-medium">
                                  {review.patient?.firstName} {review.patient?.lastName}
                                </span>
                                {hasPositiveResults(review.testResult) && (
                                  <Badge variant="destructive" className="text-xs">
                                    Positive Results
                                  </Badge>
                                )}
                                {review.priority === 'urgent' && (
                                  <Badge variant="destructive" className="text-xs">
                                    URGENT
                                  </Badge>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(review.createdAt).toLocaleDateString()}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Microscope className="w-3 h-3" />
                                  ID: {review.testResult?.id?.slice(-8)}
                                </div>
                              </div>
                              
                              <div className="text-sm text-gray-700">
                                <span className="font-medium">Medications Required:</span>
                                <span className="ml-1">{review.recommendedMedications?.length || 0} prescription{(review.recommendedMedications?.length || 0) !== 1 ? 's' : ''}</span>
                              </div>
                            </div>
                            
                            <div className="ml-4">
                              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                Pending
                              </Badge>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Review Details */}
            <div>
              {selectedReview ? (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-lg">
                      <div className="flex items-center">
                        <Heart className="w-5 h-5 mr-2 text-red-500" />
                        Patient Review
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => setShowApproval(!showApproval)}
                          className="bg-green-600 hover:bg-green-700"
                          size="sm"
                          data-testid="button-approve"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve & Send E-Script
                        </Button>
                        <Button
                          onClick={handleReject}
                          variant="destructive"
                          size="sm"
                          disabled={!doctorNotes.trim()}
                          data-testid="button-reject"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="max-h-96 overflow-y-auto">
                    {/* Patient Information */}
                    <div className="mb-6">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                        <User className="w-4 h-4 mr-2" />
                        Patient Information
                      </h4>
                      <div className="bg-gray-50 p-3 rounded text-sm">
                        <div className="grid grid-cols-2 gap-2">
                          <div><strong>Name:</strong> {selectedReview.patient?.firstName} {selectedReview.patient?.lastName}</div>
                          <div><strong>DOB:</strong> {selectedReview.patient?.dateOfBirth}</div>
                          <div><strong>Phone:</strong> {selectedReview.patient?.phoneNumber}</div>
                          <div><strong>Email:</strong> {selectedReview.patient?.email}</div>
                        </div>
                      </div>
                    </div>

                    {/* Test Results */}
                    <div className="mb-6">
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center">
                        <Microscope className="w-4 h-4 mr-2" />
                        Test Results
                      </h4>
                      
                      {/* STD Results */}
                      {selectedReview.testResult?.stdResults && (
                        <div className="mb-4">
                          <h5 className="text-sm font-medium text-purple-700 mb-2">STD Panel Results</h5>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.entries(selectedReview.testResult.stdResults).map(([test, result]) => {
                              const formatted = formatResult(result as string);
                              return (
                                <div key={test} className="flex justify-between p-2 bg-gray-50 rounded">
                                  <span className="capitalize">
                                    {test === 'ct' ? 'Chlamydia' : 
                                     test === 'mg' ? 'Mycoplasma' :
                                     test === 'tv' ? 'Trichomonas' :
                                     test}
                                  </span>
                                  <Badge className={`text-xs ${formatted.bgColor} ${formatted.color} border-0`}>
                                    {formatted.text}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Blood Results */}
                      {selectedReview.testResult?.bloodResults && (
                        <div className="mb-4">
                          <h5 className="text-sm font-medium text-red-700 mb-2">Blood Panel Results</h5>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.entries(selectedReview.testResult.bloodResults).map(([test, result]) => {
                              const formatted = formatResult(result as string);
                              return (
                                <div key={test} className="flex justify-between p-2 bg-gray-50 rounded">
                                  <span className="uppercase">{test}</span>
                                  <Badge className={`text-xs ${formatted.bgColor} ${formatted.color} border-0`}>
                                    {formatted.text}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Medication Recommendations */}
                    <div className="mb-6">
                      <h4 className="font-medium text-gray-900 mb-3">Prescribed Medications</h4>
                      {selectedReview.recommendedMedications && selectedReview.recommendedMedications.length > 0 ? (
                        <div className="space-y-3">
                          {selectedReview.recommendedMedications.map((med: any, index: number) => (
                            <div key={index} className="border border-gray-200 rounded p-3 bg-blue-50">
                              <div className="font-medium text-blue-900">{med.pathogen}</div>
                              <div className="text-sm text-blue-800 mt-1">
                                <strong>Medication:</strong> {med.medication}
                              </div>
                              <div className="text-sm text-blue-700 mt-1">
                                <strong>Instructions:</strong> {med.instructions}
                              </div>
                              {med.hivNote && (
                                <Alert className="mt-2 border-yellow-200 bg-yellow-50">
                                  <AlertTriangle className="w-4 h-4" />
                                  <AlertDescription className="text-yellow-800">
                                    <strong>HIV Note:</strong> {med.hivNote}
                                  </AlertDescription>
                                </Alert>
                              )}
                              {med.pregnancyNote && (
                                <Alert className="mt-2 border-pink-200 bg-pink-50">
                                  <AlertTriangle className="w-4 h-4" />
                                  <AlertDescription className="text-pink-800">
                                    <strong>Pregnancy Note:</strong> {med.pregnancyNote}
                                  </AlertDescription>
                                </Alert>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-gray-500">
                          <p>No medications recommended - all tests negative</p>
                        </div>
                      )}
                    </div>

                    {/* Doctor Notes */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Doctor Notes
                      </label>
                      <Textarea
                        value={doctorNotes}
                        onChange={(e) => setDoctorNotes(e.target.value)}
                        placeholder="Add your clinical notes, modifications to treatment, or reasons for approval/rejection..."
                        className="min-h-[100px]"
                        data-testid="textarea-doctor-notes"
                      />
                    </div>

                    {/* Approval Section */}
                    {showApproval && (
                      <div className="border-t pt-4">
                        <Alert className="mb-4">
                          <CheckCircle className="w-4 h-4" />
                          <AlertDescription>
                            You are about to approve this prescription. The patient will be notified and the prescription will be sent to the selected pharmacy.
                          </AlertDescription>
                        </Alert>
                        <div className="flex gap-2">
                          <Button
                            onClick={handleApprove}
                            className="bg-green-600 hover:bg-green-700"
                            disabled={approveMutation.isPending}
                            data-testid="button-confirm-approve"
                          >
                            {approveMutation.isPending ? 'Approving...' : 'Confirm Approval'}
                          </Button>
                          <Button
                            onClick={() => setShowApproval(false)}
                            variant="outline"
                            data-testid="button-cancel-approve"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center text-gray-500">
                    <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-medium mb-2">Select a Review</h3>
                    <p>Choose a pending test result from the left to review patient information, test results, and medication recommendations.</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
        
        {/* Portal Links */}
        <div className="py-4 border-t border-gray-200 bg-gray-50/50">
          <div className="flex justify-center">
            <PortalLinks currentPage="doctor" compact />
          </div>
        </div>
        
        {/* Developer Credit */}
        <div className="text-center py-4 border-t border-gray-200 bg-gray-50">
          <p className="text-xs text-gray-400">
            Developed and Managed by <span className="font-medium text-gray-600">Nexus Health Technologies</span>
          </p>
        </div>
      </div>
    </div>
  );
}