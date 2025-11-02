import React from 'react';
import type { StyleRecommendation } from '../types';

interface StyleAdvisorProps {
  recommendations: StyleRecommendation[];
  onSelect: (recommendation: StyleRecommendation) => void;
  selectedRecommendation: StyleRecommendation | null;
  isGeneratingPreview: boolean;
  selectedOptions: Record<string, string> | null;
  onOptionChange: (item: string, color: string) => void;
}

const PaletteIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.781-.781 2.047-.781 2.828 0l2.828 2.828c.781.781.781 2.047 0 2.828l-2.88 2.88M10.5 8.197M14.25 12l6.402 6.402a3.75 3.75 0 01-5.304 5.304l-6.4-6.4" />
    </svg>
);

const AccessoryIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 9l10 13L22 9l-10-7zM2 9l10 4 10-4M12 21.5V13" />
    </svg>
);

const MiniLoader: React.FC = () => (
    <div className="w-5 h-5 border-2 border-t-purple-600 border-gray-200 dark:border-gray-600 rounded-full animate-spin"></div>
);

export const StyleAdvisor: React.FC<StyleAdvisorProps> = ({ recommendations, onSelect, selectedRecommendation, isGeneratingPreview, selectedOptions, onOptionChange }) => {
  return (
    <div className="space-y-4">
      {recommendations.map((rec, index) => {
        const isSelected = selectedRecommendation?.outfitName === rec.outfitName;
        return (
          <button
            key={index}
            onClick={() => !isSelected && onSelect(rec)}
            disabled={isGeneratingPreview && !isSelected}
            className={`w-full text-left p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 dark:focus:ring-offset-gray-900
              ${isSelected ? 'ring-2 ring-purple-500' : ''}
              ${isGeneratingPreview && !isSelected ? 'cursor-not-allowed opacity-70' : ''}
              ${isSelected ? 'cursor-default' : 'transform hover:scale-[1.02] hover:bg-gray-50 dark:hover:bg-gray-700'}`
            }
          >
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-500 mb-1">
                        {rec.outfitName}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{rec.description}</p>
                </div>
                {isGeneratingPreview && isSelected && <MiniLoader />}
            </div>

            <div className="space-y-3 mt-4">
                {rec.clothingItems.map((clothing, cIndex) => (
                  <div key={`clothing-${cIndex}`} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{clothing.item}</p>
                    <div className="flex items-center mt-2 space-x-2">
                      <PaletteIcon className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <div className="flex flex-wrap gap-2">
                        {clothing.colors.map((color, colorIndex) => {
                           const isOptionSelected = isSelected && selectedOptions?.[clothing.item] === color;
                           return (
                            <button
                                key={colorIndex}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (isSelected) {
                                        onOptionChange(clothing.item, color);
                                    }
                                }}
                                disabled={!isSelected || isGeneratingPreview}
                                className={`px-3 py-1 text-xs font-medium rounded-full transition-all duration-200 border
                                    ${isOptionSelected
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                        : 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200 border-transparent hover:border-gray-400 dark:hover:border-gray-500'
                                    }
                                    ${(!isSelected || isGeneratingPreview) ? 'cursor-not-allowed opacity-60' : ''}
                                `}
                            >
                                {color}
                            </button>
                           )
                        })}
                      </div>
                    </div>
                  </div>
                ))}
                {(rec.accessories || []).map((accessory, aIndex) => (
                  <div key={`accessory-${aIndex}`} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{accessory.item}</p>
                    <div className="flex items-center mt-2 space-x-2">
                      <AccessoryIcon className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <div className="flex flex-wrap gap-2">
                        {accessory.options.map((option, optionIndex) => {
                           const isOptionSelected = isSelected && selectedOptions?.[accessory.item] === option;
                           return (
                            <button
                                key={optionIndex}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (isSelected) {
                                        onOptionChange(accessory.item, option);
                                    }
                                }}
                                disabled={!isSelected || isGeneratingPreview}
                                className={`px-3 py-1 text-xs font-medium rounded-full transition-all duration-200 border
                                    ${isOptionSelected
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                        : 'bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-gray-200 border-transparent hover:border-gray-400 dark:hover:border-gray-500'
                                    }
                                    ${(!isSelected || isGeneratingPreview) ? 'cursor-not-allowed opacity-60' : ''}
                                `}
                            >
                                {option}
                            </button>
                           )
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
          </button>
        )
      })}
    </div>
  );
};
