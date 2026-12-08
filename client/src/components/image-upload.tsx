import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, Upload, X } from "lucide-react";
import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface ImageUploadProps {
  onImagesChange: (images: any[]) => void;
  testType: string;
  description: string;
}

export function ImageUpload({ onImagesChange, testType, description }: ImageUploadProps) {
  const [images, setImages] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (files: File[]) => {
      const formData = new FormData();
      files.forEach(file => formData.append('images', file));
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setImages(data.images);
      onImagesChange(data.images);
      setIsUploading(false);
      toast({
        title: "Images Uploaded",
        description: "Your test strip images have been uploaded successfully.",
      });
    },
    onError: () => {
      setIsUploading(false);
      toast({
        title: "Upload Failed",
        description: "Failed to upload images. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setIsUploading(true);
      uploadMutation.mutate(files);
    }
  };

  const removeImage = (index: number) => {
    if (!images) return;
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    onImagesChange(newImages);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <Card className="border-2 border-dashed border-gray-300 hover:border-nova-blue transition-colors">
        <CardContent className="p-6 text-center bg-gray-50">
          <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-600 mb-2">{description}</p>
          <Button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-nova-blue text-white hover:bg-blue-700"
          >
            <Upload className="w-4 h-4 mr-2" />
            {isUploading ? "Uploading..." : "Upload Photo"}
          </Button>
          <p className="text-xs text-gray-500 mt-2">Ensure good lighting and all test lines are visible</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            multiple
          />
        </CardContent>
      </Card>

      {/* Preview uploaded images */}
      {images && images.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">Uploaded Images</h4>
          <div className="grid grid-cols-2 gap-3">
            {images && images.map((image, index) => (
              <Card key={index} className="relative">
                <CardContent className="p-2">
                  <img
                    src={`data:${image.mimetype};base64,${image.data}`}
                    alt={`Test strip ${index + 1}`}
                    className="w-full h-24 object-cover rounded"
                  />
                  <Button
                    size="sm"
                    variant="destructive"
                    className="absolute top-1 right-1 h-6 w-6 p-0"
                    onClick={() => removeImage(index)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                  <p className="text-xs text-gray-600 mt-1 truncate">{image.filename}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
