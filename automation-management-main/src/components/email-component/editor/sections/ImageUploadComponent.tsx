// src/components/editor/ImageUploadComponent.tsx
import React, { useState, useRef, useEffect, memo } from 'react';
import { Editor } from '@tiptap/react';
import { Image as LucideImage, Link, Upload, Expand, Loader2 } from 'lucide-react';
import TiptapImage from '@tiptap/extension-image';

// Radix UI and shadcn/ui imports
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Label } from '@/components/ui/label';

// Component for real-time resized image preview
interface ResizedImagePreviewProps {
  src: string;
  width: number;
  height: number;
  quality: number;
  originalWidth: number;
  originalHeight: number;
  isRemoteImage?: boolean;
}

const ResizedImagePreview: React.FC<ResizedImagePreviewProps> = memo(({
  src,
  width,
  height,
  quality,
  originalWidth,
  originalHeight,
  isRemoteImage = false,
}) => {
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!src) {
      setPreviewSrc('');
      setLoading(false);
      return;
    }
    if (isRemoteImage) {
      setPreviewSrc(src);
      setLoading(false);
      return;
    }
    let isMounted = true;
    setLoading(true);
    // Use original image if no resize is needed
    if ((width === originalWidth && height === originalHeight && quality === 100) ||
      width === 0 || height === 0) {
      setPreviewSrc(src);
      setLoading(false);
      return;
    }
    const resizeImage = async () => {
      try {
        const img = new window.Image();
        const imageLoaded = new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        img.src = src;
        await imageLoaded;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          console.error('Failed to get canvas context');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const resizedDataUrl = canvas.toDataURL('image/jpeg', quality / 100);
        if (isMounted) {
          setPreviewSrc(resizedDataUrl);
          setLoading(false);
        }
      } catch (error) {
        console.error('Error in resize preview:', error);
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    if (width > 0 && height > 0) {
      resizeImage();
    } else {
      setLoading(false);
    }
    return () => {
      isMounted = false;
    };
  }, [src, width, height, quality, originalWidth, originalHeight, isRemoteImage]);

  if (loading) {
    return <Loader2 className="h-6 w-6 animate-spin" />;
  }
  if (!previewSrc) {
    return null;
  }
  return (
    <img
      src={previewSrc}
      alt="Image preview"
      style={{
        maxWidth: '100%',
        maxHeight: '200px',
        objectFit: 'contain'
      }}
    />
  );
});

ResizedImagePreview.displayName = 'ResizedImagePreview';

interface ImageUploadComponentProps {
  editor: Editor | null;
}

const ImageUploadComponent: React.FC<ImageUploadComponentProps> = ({ editor }) => {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageAlt, setImageAlt] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('url');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Image dimension states
  const [originalWidth, setOriginalWidth] = useState<number>(0);
  const [originalHeight, setOriginalHeight] = useState<number>(0);
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);
  const [keepAspectRatio, setKeepAspectRatio] = useState<boolean>(true);
  const [percentSize, setPercentSize] = useState<number>(100);

  // Image quality states
  const [quality, setQuality] = useState<number>(90);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // Add isRemoteImage state
  const [isRemoteImage, setIsRemoteImage] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Show the image insertion modal
  const showModal = () => {
    setIsModalVisible(true);
    resetForm();
  };

  // Reset form values
  const resetForm = () => {
    setImageUrl('');
    setImageAlt('');
    setPreviewImage(null);
    setOriginalWidth(0);
    setOriginalHeight(0);
    setWidth(0);
    setHeight(0);
    setPercentSize(100);
    setQuality(90);
    setIsRemoteImage(false);
  };

  // Handle modal cancel
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // Load image dimensions when image URL changes
  useEffect(() => {
    if (previewImage) {
      const img = new Image();
      img.onload = () => {
        setOriginalWidth(img.width);
        setOriginalHeight(img.height);
        setWidth(img.width);
        setHeight(img.height);
      };
      img.src = previewImage;
    }
  }, [previewImage]);

  // Update handlePercentChange to accept an array
  const handlePercentChange = (value: number[]) => {
    const percent = value[0];
    setPercentSize(percent);
    setWidth(Math.round(originalWidth * (percent / 100)));
    setHeight(Math.round(originalHeight * (percent / 100)));
  };

  // Handle width change while maintaining aspect ratio
  const handleWidthChange = (newWidth: string) => {
    const widthNum = parseInt(newWidth) || 0;
    setWidth(widthNum);
    if (keepAspectRatio && originalWidth > 0) {
      const ratio = originalHeight / originalWidth;
      setHeight(Math.round(widthNum * ratio));
      setPercentSize(Math.round((widthNum / originalWidth) * 100));
    }
  };

  // Handle height change while maintaining aspect ratio
  const handleHeightChange = (newHeight: string) => {
    const heightNum = parseInt(newHeight) || 0;
    setHeight(heightNum);
    if (keepAspectRatio && originalHeight > 0) {
      const ratio = originalWidth / originalHeight;
      setWidth(Math.round(heightNum * ratio));
      setPercentSize(Math.round((heightNum / originalHeight) * 100));
    }
  };

  // Handle aspect ratio toggle
  const handleAspectRatioToggle = (checked: boolean) => {
    setKeepAspectRatio(checked);
  };

  // Reset dimensions to original
  const resetDimensions = () => {
    setWidth(originalWidth);
    setHeight(originalHeight);
    setPercentSize(100);
  };

  // Load image from URL
  const loadImageFromUrl = () => {
    if (!imageUrl.trim()) {
      alert('Please enter an image URL');
      return;
    }

    // Validate URL
    try {
      new URL(imageUrl);
    } catch {
      alert('Please enter a valid URL');
      return;
    }

    setPreviewImage(imageUrl);
    setIsRemoteImage(true);
  };

  // Resize image function
  const resizeImage = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const resizedDataUrl = canvas.toDataURL('image/jpeg', quality / 100);
          resolve(resizedDataUrl);
        } else {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    });
  };

  // Insert resized image into editor
  const insertResizedImage = async () => {
    if (!editor || !previewImage) return;

    try {
      let finalImageUrl = previewImage;

      // Resize if dimensions have changed
      if (width !== originalWidth || height !== originalHeight || quality !== 100) {
        finalImageUrl = await resizeImage(previewImage);
      }

      // Insert the image into the editor
      editor.chain().focus().setImage({
        src: finalImageUrl,
        alt: imageAlt || 'Image',
      }).run();

      setIsModalVisible(false);
    } catch (error) {
      console.error('Error inserting image:', error);
      alert('Failed to insert image. Please try again.');
    }
  };

  // Handle file upload
  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreviewImage(result);
      setIsRemoteImage(false);
    };
    reader.readAsDataURL(file);
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  if (!editor) return null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={editor.isActive('image') ? 'secondary' : 'outline'}
            size="sm"
            onClick={showModal}
            className="flex items-center gap-2"
          >
            <LucideImage className="w-4 h-4" />
            Image
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Insert Image</TooltipContent>
      </Tooltip>

      <Dialog open={isModalVisible} onOpenChange={setIsModalVisible}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Insert Image</DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url" className="flex items-center gap-2">
                <Link className="w-4 h-4" />
                URL
              </TabsTrigger>
              <TabsTrigger value="upload" className="flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Upload
              </TabsTrigger>
            </TabsList>

            <TabsContent value="url" className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Image URL (e.g., https://example.com/image.jpg)"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={loadImageFromUrl}>Load</Button>
              </div>

              <Input
                placeholder="Alt Text (for accessibility)"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
              />
            </TabsContent>

            <TabsContent value="upload" className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Click to Upload
                </Button>
                <p className="text-sm text-gray-500 mt-2">
                  Supported formats: JPG, PNG, GIF, WebP
                </p>
              </div>

              <Input
                placeholder="Alt Text (for accessibility)"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
              />
            </TabsContent>
          </Tabs>

          {/* Combined preview and resize controls */}
          {previewImage && originalWidth > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-lg font-semibold">Image Preview & Resize</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetDimensions}
                  className="flex items-center gap-2"
                >
                  <Expand className="w-4 h-4" />
                  Reset
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Image preview */}
                <div>
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <div className="mb-3 text-xs text-gray-500 space-x-4">
                      <span>Original: {originalWidth}×{originalHeight}px</span>
                      <span>Preview: {width}×{height}px ({percentSize}%)</span>
                      {showAdvanced && quality < 100 && (
                        <span>Quality: {quality}%</span>
                      )}
                    </div>
                    <div className="flex justify-center items-center min-h-[150px]">
                      <ResizedImagePreview
                        src={previewImage}
                        width={width}
                        height={height}
                        quality={quality}
                        originalWidth={originalWidth}
                        originalHeight={originalHeight}
                        isRemoteImage={isRemoteImage}
                      />
                    </div>
                  </div>
                </div>

                {/* Resize controls */}
                {!isRemoteImage ? (
                  <div className="space-y-4">
                    <div>
                      <Label>Scale: {percentSize}%</Label>
                      <Slider
                        min={1}
                        max={100}
                        value={[percentSize]}
                        onValueChange={handlePercentChange}
                        className="mt-2"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label>Width (px)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={originalWidth * 2}
                          value={width}
                          onChange={(e) => handleWidthChange(e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label>Height (px)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={originalHeight * 2}
                          value={height}
                          onChange={(e) => handleHeightChange(e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div className="flex items-end">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant={keepAspectRatio ? 'secondary' : 'outline'}
                              size="sm"
                              onClick={() => handleAspectRatioToggle(!keepAspectRatio)}
                              className="w-full"
                            >
                              <Expand className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            {keepAspectRatio ? "Unlock aspect ratio" : "Lock aspect ratio"}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div>
                      <Button
                        variant="link"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="p-0 h-auto"
                      >
                        {showAdvanced ? "Hide Advanced Options" : "Show Advanced Options"}
                      </Button>
                      {showAdvanced && (
                        <div className="mt-3 space-y-3">
                          <div>
                            <Label>Image Quality: {quality}%</Label>
                            <Slider
                              min={10}
                              max={100}
                              value={[quality]}
                              onValueChange={(value) => setQuality(value[0])}
                              className="mt-2"
                            />
                          </div>
                          <p className="text-xs text-gray-500">
                            Lower quality creates smaller file sizes but may affect image appearance.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded text-yellow-800 text-sm">
                    <b>Note:</b> Resizing and compression are only available for images uploaded from your device.<br />
                    Remote images cannot be resized due to browser security restrictions.
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              onClick={insertResizedImage}
              disabled={!previewImage}
            >
              Insert Image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ImageUploadComponent;
