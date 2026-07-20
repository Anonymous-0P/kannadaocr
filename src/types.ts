export interface OCRBlock {
  id: string;
  type: 'heading' | 'subheading' | 'paragraph' | 'question' | 'table' | 'equation';
  content: string;
  language: 'english' | 'kannada' | 'mixed';
  confidence: number; // 0 to 100
  uncertainWords: string[];
  tableData?: string[][]; // 2D array if type === 'table'
  indentationLevel?: number; // nested indentation
  questionNumber?: string; // e.g., "1", "1(a)", "Part B"
  marks?: string; // e.g., "[10 Marks]", "[5]"
}

export interface OCRPageResult {
  id: string;
  pageNumber: number;
  fileName: string;
  fileSize: string;
  fileDataUrl: string; // For rendering original file on left side
  languageDetected: string; // "English", "Kannada", "Mixed"
  overallConfidence: number; // 0 to 100
  recognitionQuality: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  blocks: OCRBlock[];
}

export interface ModelTrainingInfo {
  cer: number;
  wer: number;
  bleu?: number;
}
