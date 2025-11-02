import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { StyleAdvisor } from './components/StyleAdvisor';
import { Loader } from './components/Loader';
import { getStyleRecommendationsTextOnly, generateImagePreview } from './services/geminiService';
import type { StyleRecommendation } from './types';
import { SparklesIcon } from './components/icons/SparklesIcon';

type StylePreference = 'Modern' | 'Traditional' | 'Casual' | 'Formal' | 'Athletic';

const stylePreferences: StylePreference[] = ['Modern', 'Traditional', 'Casual', 'Formal', 'Athletic'];

const traditionalRegions = [
  "South Asian",
  "East Asian",
  "African",
  "Middle Eastern",
  "Latin American",
  "European Folk",
  "Native American",
];

const PhotoIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
);

const MAX_FILE_SIZE_MB = 4;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<StyleRecommendation[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [stylePreference, setStylePreference] = useState<StylePreference>('Modern');
  const [traditionalRegion, setTraditionalRegion] = useState<string>("");

  const [selectedRecommendation, setSelectedRecommendation] = useState<StyleRecommendation | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string> | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState<boolean>(false);

  const handleImageUpload = (file: File) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
        return;
    }
    
    setError(null);
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageDataUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
    setRecommendations(null);
  };

  const handleStartOver = () => {
    setImageFile(null);
    setImageDataUrl(null);
    setRecommendations(null);
    setSelectedRecommendation(null);
    setSelectedOptions(null);
    setPreviewImageUrl(null);
    setError(null);
    setIsLoading(false);
    setIsGeneratingPreview(false);
  };

  const handleSubmit = useCallback(async () => {
    if (!imageDataUrl) {
      setError("Please upload an image first.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setRecommendations(null);
    setPreviewImageUrl(null);
    setSelectedRecommendation(null);

    try {
      const base64Data = imageDataUrl.split(',')[1];
      const mimeType = imageDataUrl.split(';')[0].split(':')[1];
      
      const result = await getStyleRecommendationsTextOnly(base64Data, mimeType, stylePreference, traditionalRegion);
      setRecommendations(result);
    } catch (e) {
      console.error(e);
      setError("Sorry, I couldn't generate recommendations. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [imageDataUrl, stylePreference, traditionalRegion]);

  const generatePreview = useCallback(async (rec: StyleRecommendation, options: Record<string, string>) => {
    if (!imageDataUrl) return;

    setIsGeneratingPreview(true);
    setPreviewImageUrl(null);
    setError(null);

    try {
        const base64Data = imageDataUrl.split(',')[1];
        const mimeType = imageDataUrl.split(';')[0].split(':')[1];
        const imageUrl = await generateImagePreview(base64Data, mimeType, rec, options);
        setPreviewImageUrl(imageUrl);
    } catch (e) {
        console.error(e);
        setError("Sorry, I couldn't generate the image preview. Please try another option or start over.");
    } finally {
        setIsGeneratingPreview(false);
    }
  }, [imageDataUrl]);
  
  const handleSelectRecommendation = useCallback(async (rec: StyleRecommendation) => {
    setSelectedRecommendation(rec);
    
    const defaultClothingOptions = rec.clothingItems.reduce((acc, item) => {
        acc[item.item] = item.colors[0] || ''; // Default to first color
        return acc;
    }, {} as Record<string, string>);

    const defaultAccessoryOptions = (rec.accessories || []).reduce((acc, item) => {
        acc[item.item] = item.options[0] || ''; // Default to first option
        return acc;
    }, {} as Record<string, string>);

    const defaultOptions = { ...defaultClothingOptions, ...defaultAccessoryOptions };
    
    setSelectedOptions(defaultOptions);
    generatePreview(rec, defaultOptions);
  }, [generatePreview]);
  
  const handleOptionChange = useCallback((item: string, color: string) => {
    if (!selectedRecommendation || !selectedOptions) return;

    const newOptions = {
        ...selectedOptions,
        [item]: color
    };
    setSelectedOptions(newOptions);
    generatePreview(selectedRecommendation, newOptions);
  }, [selectedRecommendation, selectedOptions, generatePreview]);


  const renderInitialView = () => (
    <>
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
            AI Style Advisor
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Upload a photo and let Gemini suggest the perfect outfit and color combinations for you!
          </p>
        </header>

        <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8 border border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <ImageUploader 
              onImageUpload={handleImageUpload} 
              imageUrl={imageDataUrl}
              onClearImage={handleStartOver}
            />
            <div className="flex flex-col items-center md:items-start w-full">
              <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white text-center md:text-left">1. Choose Your Style</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6 text-center md:text-left">
                Select a preference, then our AI will generate personalized recommendations.
              </p>

              <div className="w-full mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-center md:text-left">Style Preference</label>
                  <div className="flex flex-wrap gap-2">
                    {stylePreferences.map((preference) => (
                      <button 
                        key={preference}
                        onClick={() => setStylePreference(preference)} 
                        className={`flex-grow px-3 py-2 text-sm font-semibold rounded-lg transition-all duration-300 ${stylePreference === preference ? 'bg-purple-600 text-white shadow-md' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'}`}
                      >
                        {preference}
                      </button>
                    ))}
                  </div>
              </div>

              {stylePreference === 'Traditional' && (
                  <div className="w-full mb-6">
                      <label htmlFor="region-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-center md:text-left">Region (Optional)</label>
                      <select 
                        id="region-select"
                        value={traditionalRegion}
                        onChange={(e) => setTraditionalRegion(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-purple-500 dark:focus:border-purple-500"
                      >
                          <option value="">Any/Autodetect</option>
                          {traditionalRegions.map(region => (
                              <option key={region} value={region}>{region}</option>
                          ))}
                      </select>
                  </div>
              )}

              <h2 className="text-2xl font-bold mb-4 mt-4 text-gray-900 dark:text-white text-center md:text-left">2. Get Advice</h2>
              <button
                onClick={handleSubmit}
                disabled={!imageFile || isLoading}
                className="flex items-center justify-center w-full md:w-auto px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transform hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
              >
                <SparklesIcon className="w-5 h-5 mr-2" />
                {isLoading ? 'Getting advice...' : 'Get Style Advice'}
              </button>
            </div>
          </div>
        </div>
        <div className="mt-12">
            {isLoading && <Loader />}
            {error && <div className="text-center text-red-500 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg max-w-md mx-auto">{error}</div>}
        </div>
    </>
  );
  
  const renderResultsView = () => (
    <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
                Your Style Results
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">Select a style, then customize the options to preview the look.</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <h3 className="text-xl font-bold mb-3 text-gray-800 dark:text-gray-200 text-center sm:text-left">Original</h3>
                        <div className="aspect-square rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                            <img src={imageDataUrl!} alt="Original photo" className="w-full h-full object-contain" />
                        </div>
                    </div>
                     <div>
                        <h3 className="text-xl font-bold mb-3 text-gray-800 dark:text-gray-200 text-center sm:text-left">Styled Preview</h3>
                        <div className="aspect-square rounded-xl overflow-hidden shadow-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-600">
                            {isGeneratingPreview && <Loader />}
                            {!isGeneratingPreview && previewImageUrl && <img src={previewImageUrl} alt="Styled preview" className="w-full h-full object-contain" />}
                            {!isGeneratingPreview && !previewImageUrl && (
                                <div className="text-center text-gray-500 dark:text-gray-400 p-4">
                                    <PhotoIcon className="w-12 h-12 mx-auto mb-2" />
                                    <p className='text-sm font-medium'>Select a style to generate a preview</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {error && <div className="text-center text-red-500 bg-red-100 dark:bg-red-900/30 p-4 rounded-lg w-full">{error}</div>}
                <button 
                  onClick={handleStartOver}
                  className="w-full sm:w-auto px-8 py-3 bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200 font-semibold rounded-lg shadow-sm hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-300"
                >
                    Start Over
                </button>
            </div>
            <div className="lg:col-span-2">
                <h3 className="text-xl font-bold mb-3 text-gray-800 dark:text-gray-200">Style Options</h3>
                 {recommendations && (
                    <StyleAdvisor
                      recommendations={recommendations}
                      onSelect={handleSelectRecommendation}
                      selectedRecommendation={selectedRecommendation}
                      isGeneratingPreview={isGeneratingPreview}
                      selectedOptions={selectedOptions}
                      onOptionChange={handleOptionChange}
                    />
                 )}
            </div>
        </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans">
      <main className="container mx-auto px-4 py-8 md:py-12">
        {!recommendations ? renderInitialView() : renderResultsView()}
      </main>
      <footer className="text-center py-6 text-sm text-gray-500 dark:text-gray-400">
        <p>Powered by Google Gemini</p>
      </footer>
    </div>
  );
};

export default App;
